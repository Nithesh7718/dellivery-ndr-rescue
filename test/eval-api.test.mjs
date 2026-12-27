import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('evaluation hooks read the TMS and return replies after confirmation and idempotent write retries', async (t) => {
  const writes = [];
  const tms = createServer(async (req, res) => {
    if (req.url.startsWith('/v1/ndr?awb=')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ data: [{ awb: 'EVAL-1', reason_code: 'CUSTOMER_NOT_REACHABLE', customer: { name: 'Test', preferred_language: 'en' } }] }));
    }
    if (req.url === '/v1/shipments/EVAL-1' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ awb: 'EVAL-1', status: 'NDR' }));
    }
    if (req.url === '/v1/shipments/EVAL-1/reattempt' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      writes.push({ key: req.headers['idempotency-key'], body });
      if (writes.length === 1) return res.destroy();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ awb: 'EVAL-1', status: 'REATTEMPT_SCHEDULED' }));
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => tms.listen(0, '127.0.0.1', resolve));
  const tmsAddress = tms.address();
  const appPort = await freePort();
  const app = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      PORT: String(appPort),
      ENABLE_EVAL_ENDPOINTS: 'true',
      TMS_API_KEY: '',
      TMS_BASE_URL: `http://127.0.0.1:${tmsAddress.port}`,
      REMINDER_DELAY_MS: '60000',
    },
    stdio: 'ignore',
  });
  t.after(async () => {
    app.kill('SIGTERM');
    await new Promise((resolve) => tms.close(resolve));
  });

  const base = `http://127.0.0.1:${appPort}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (app.exitCode !== null) throw new Error(`App exited during startup: ${app.exitCode}`);
    try {
      if ((await fetch(`${base}/api/health`)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await sleep(50);
  }
  assert.equal(ready, true, 'app starts and responds');

  const startResponse = await fetch(`${base}/api/eval/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ awb: 'EVAL-1', tms_api_key: 'fixture-key' }),
  });
  assert.equal(startResponse.status, 201);
  const started = await startResponse.json();
  assert.deepEqual(Object.keys(started).sort(), ['conversation_id', 'messages']);
  assert.deepEqual(Object.keys(started.messages[0]), ['text']);

  const firstTurn = await fetch(`${base}/api/eval/conversations/${started.conversation_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Tomorrow evening works' }),
  });
  assert.equal(firstTurn.status, 200);
  const firstResult = await firstTurn.json();
  assert.match(firstResult.messages[0].text, /confirm/i);
  assert.equal(writes.length, 0);

  const confirmTurn = await fetch(`${base}/api/eval/conversations/${started.conversation_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Yes, correct' }),
  });
  assert.equal(confirmTurn.status, 200);
  const result = await confirmTurn.json();
  assert.deepEqual(Object.keys(result), ['messages']);
  assert.match(result.messages[0].text, /scheduled for \d{4}-\d{2}-\d{2} \(evening\)/);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].key, writes[1].key);
  assert.equal(writes[0].body, writes[1].body);
});

async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}
