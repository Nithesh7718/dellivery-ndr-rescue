import test from 'node:test';
import assert from 'node:assert/strict';
import { TmsClient } from '../src/tms-client.mjs';

const jsonResponse = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });

test('retries a lost write response with the same idempotency key and payload', async () => {
  const seen = [];
  let calls = 0;
  const client = new TmsClient({
    apiKey: 'test-idempotency-key',
    minIntervalMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (_url, options) => {
      calls += 1;
      seen.push({ key: options.headers['Idempotency-Key'], body: options.body });
      if (calls === 1) throw new TypeError('response dropped after server accepted the write');
      return jsonResponse({ ok: true });
    },
  });
  await client.write('AWB-1', 'reattempt', { date: '2025-04-15', slot: 'evening' });
  assert.equal(calls, 2);
  assert.equal(seen[0].key, seen[1].key);
  assert.equal(seen[0].body, seen[1].body);
  assert.match(seen[0].key, /^ndr-[a-f0-9]{64}$/);
});

test('walks all NDR pages until total_pages or next_page=null is reached', async () => {
  const urls = [];
  const client = new TmsClient({
    apiKey: 'test-pagination-key',
    minIntervalMs: 0,
    fetchImpl: async (url) => {
      urls.push(String(url));
      const page = new URL(url).searchParams.get('page');
      return page === '1'
        ? jsonResponse({ data: [{ awb: '1' }, { awb: '2' }], next_page: 2 })
        : jsonResponse({ data: [{ awb: '3' }], next_page: null });
    },
  });
  const rows = await client.listNdr({ perPage: 2 });
  assert.deepEqual(rows.map((row) => row.awb), ['1', '2', '3']);
  assert.equal(urls.length, 2);
});

test('honors Retry-After on a rate-limited request', async () => {
  const waits = [];
  let calls = 0;
  const client = new TmsClient({
    apiKey: 'test-retry-after-key',
    minIntervalMs: 0,
    sleepImpl: async (ms) => waits.push(ms),
    fetchImpl: async () => {
      calls += 1;
      return calls === 1
        ? new Response('slow down', { status: 429, headers: { 'Retry-After': '2' } })
        : jsonResponse({ ok: true });
    },
  });
  await client.request('/v1/test');
  assert.equal(calls, 2);
  assert.ok(waits.includes(2000));
});
