import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createConversation, handleCustomerMessage, triggerVoiceCall } from './src/agent.mjs';
import { BrandConfigStore } from './src/brand-config.mjs';
import { safeLog } from './src/privacy.mjs';
import { Store } from './src/store.mjs';
import { TmsClient } from './src/tms-client.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = resolve(ROOT, 'public');
const PORT = Number(process.env.PORT || 3000);
const EVAL_ENABLED = /^(1|true|yes)$/i.test(process.env.ENABLE_EVAL_ENDPOINTS || '');
const store = new Store();
const brandConfigs = new BrandConfigStore();
const reminders = new Map();

function clientFor(key = process.env.TMS_API_KEY) {
  return key ? new TmsClient({ apiKey: key }) : null;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...CORS_HEADERS,
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 64 * 1024) throw Object.assign(new Error('Request body too large'), { status: 413 });
  }
  try { return data ? JSON.parse(data) : {}; }
  catch { throw Object.assign(new Error('Request body must be valid JSON'), { status: 400 }); }
}

function scheduleReminder(conversation) {
  if (reminders.has(conversation.id)) clearTimeout(reminders.get(conversation.id));
  const delayMs = Number(process.env.REMINDER_DELAY_MS || 30 * 60 * 1000);
  const timer = setTimeout(async () => {
    reminders.delete(conversation.id);
    if (conversation.status !== 'active' || conversation.humanTakeover || conversation.messages.filter((m) => m.role === 'customer').length > 0) return;
    if (!conversation.reminderSent) {
      const text = reminderText(conversation.language);
      conversation.reminderSent = true;
      conversation.messages.push({ role: 'agent', text, at: new Date().toISOString() });
      conversation.updatedAt = new Date().toISOString();
      store.record({
        awb: conversation.awb,
        conversationId: conversation.id,
        type: 'reminder_sent',
        text,
      });
      scheduleReminder(conversation);
      return;
    }
    if (!conversation.voiceCallAttempted && conversation.brandConfig?.voiceFallbackEnabled !== false) {
      triggerVoiceCall(conversation, { onEvent: (event) => store.record(event) });
    }
  }, delayMs);
  timer.unref?.();
  reminders.set(conversation.id, timer);
}

function reminderText(language) {
  return {
    hi: 'क्या आपको अभी भी डिलीवरी में मदद चाहिए? संदेश बंद करने के लिए STOP लिखें।',
    ta: 'டெலிவரிக்கு இன்னும் உதவி வேண்டுமா? விலக STOP என அனுப்பவும்.',
    hinglish: 'Delivery mein abhi help chahiye? Messages band karne ke liye STOP likhein.',
  }[language] || 'Just checking in: would you still like help with this delivery? Reply STOP to opt out.';
}

async function startConversation(shipment, tmsClient) {
  if (store.isOptedOut(shipment.awb) || shipment.opted_out || shipment.customer_opted_out
    || shipment.opt_out || shipment.opted_out_at || shipment.status === 'opted_out') {
    throw Object.assign(new Error('This customer has opted out of delivery messages'), { status: 409 });
  }
  const brandConfig = brandConfigs.get(shipment.brand);
  const conversation = createConversation({
    id: randomUUID(),
    shipment,
    tmsClient,
    brandConfig,
    onEvent: (event) => store.record(event),
  });
  store.addConversation(conversation);
  scheduleReminder(conversation);
  safeLog('conversation_started', { reason: shipment.reason_code || shipment.reason, brand: shipment.brand });
  return conversation;
}

async function deliver(conversation, text) {
  const messages = await handleCustomerMessage(conversation, text, {
    onEvent: (event) => store.record(event),
  });
  if (conversation.status !== 'active') {
    const timer = reminders.get(conversation.id);
    if (timer) clearTimeout(timer);
    reminders.delete(conversation.id);
  }
  return messages;
}

async function handleApi(req, res, url) {
  const path = url.pathname;
  const method = req.method || 'GET';
  if (method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }
  const evalRoute = path.startsWith('/api/eval/');
  if (evalRoute && !EVAL_ENABLED) return send(res, 404, { error: 'Not found' });

  if (method === 'GET' && path === '/api/health') {
    return send(res, 200, {
      status: 'ok',
      evalEnabled: EVAL_ENABLED,
      tmsConnected: Boolean(process.env.TMS_API_KEY),
    });
  }

  if (method === 'GET' && path === '/api/brands') {
    return send(res, 200, { brands: brandConfigs.list() });
  }

  const brandMatch = path.match(/^\/api\/brands\/([^/]+)$/);
  if (method === 'PUT' && brandMatch) {
    const brandName = decodeURIComponent(brandMatch[1]);
    const body = await readJson(req);
    const updated = brandConfigs.update(brandName, body);
    return send(res, 200, { brand: updated });
  }

  const pincodeMatch = path.match(/^\/api\/pincodes\/(\d{4,6})$/);
  if (method === 'GET' && pincodeMatch) {
    const pincode = pincodeMatch[1];
    const tms = clientFor();
    const serviceable = tms
      ? await tms.checkPincode(pincode)
      : /^[1-8]\d{5}$/.test(pincode);
    return send(res, 200, { pincode, valid: /^\d{6}$/.test(pincode), serviceable });
  }

  if (method === 'POST' && path === '/api/webhooks/tms') {
    const body = await readJson(req);
    const payload = body?.data || body?.shipment || body?.event || body;
    if (!payload?.awb && !payload?.awb_number) return send(res, 400, { error: 'Webhook payload missing awb' });
    const shipment = store.upsertShipment(normalizeShipment(payload));
    return send(res, 202, { received: true, awb: shipment.awb });
  }

  if (method === 'GET' && path === '/api/ndr') {
    const live = url.searchParams.get('live') === 'true';
    if (live) {
      const tms = clientFor();
      if (!tms) return send(res, 400, { error: 'Set TMS_API_KEY to sync the live TMS' });
      const rows = await tms.listNdr({
        status: url.searchParams.get('status') || 'open',
        maxPages: Number(url.searchParams.get('max_pages') || 4),
        onPage: (pageRows) => {
          for (const row of pageRows) store.upsertShipment(normalizeShipment(row));
        },
      });
      safeLog('tms_live_fetch', { count: rows.length });
    }
    return send(res, 200, {
      shipments: store.listShipments({
        status: url.searchParams.get('status') || 'all',
        reason: url.searchParams.get('reason') || '',
        brand: url.searchParams.get('brand') || '',
      }),
    });
  }

  if (method === 'POST' && path === '/api/ndr/sync') {
    const tms = clientFor();
    if (!tms) return send(res, 400, { error: 'Set TMS_API_KEY to sync the live TMS' });
    const maxPages = url.searchParams.get('all') === 'true' ? 10000 : Number(url.searchParams.get('max_pages') || 4);
    const rows = await tms.listNdr({
      status: 'open',
      maxPages,
      onPage: (pageRows) => {
        for (const row of pageRows) store.upsertShipment(normalizeShipment(row));
      },
    });
    return send(res, 200, { synced: rows.length });
  }

  if (method === 'GET' && path === '/api/metrics') return send(res, 200, store.metrics());

  if (method === 'POST' && path === '/api/conversations') {
    const body = await readJson(req);
    const shipment = store.getShipment(body.awb);
    if (!shipment) return send(res, 404, { error: 'Shipment not found' });
    if (store.conversationForAwb(shipment.awb)) return send(res, 409, { error: 'A conversation already exists for this shipment' });
    const tms = clientFor();
    const latest = tms ? await tms.getShipment(shipment.awb).catch(() => null) : null;
    const details = latest?.shipment || latest?.data || latest;
    const merged = normalizeShipment({ ...shipment, ...(details || {}), ndr_status: shipment.status });
    store.upsertShipment(merged);
    const conversation = await startConversation(merged, tms);
    return send(res, 201, { conversation_id: conversation.id, messages: conversation.messages.map(({ text }) => ({ text })) });
  }

  const evalStart = path === '/api/eval/conversations' && method === 'POST';
  if (evalStart) {
    const body = await readJson(req);
    if (!body.awb || !body.tms_api_key) return send(res, 400, { error: 'awb and tms_api_key are required' });
    const tms = clientFor(body.tms_api_key);
    const events = await tms.listNdr({ awb: body.awb });
    if (!events.length) return send(res, 404, { error: 'No NDR event found for this AWB' });
    const latest = await tms.getShipment(body.awb).catch(() => null);
    const details = latest?.shipment || latest?.data || latest;
    const shipment = normalizeShipment({
      ...events[0],
      ...(details || {}),
      ndr_status: events[0].status || 'open',
      tms_status: details?.status,
    });
    store.upsertShipment(shipment);
    const conversation = await startConversation(shipment, tms);
    return send(res, 201, { conversation_id: conversation.id, messages: conversation.messages.map(({ text }) => ({ text })) });
  }

  const messageMatch = path.match(/^\/api\/(eval\/)?conversations\/([^/]+)\/messages$/);
  if (method === 'POST' && messageMatch) {
    const [, evalPrefix, id] = messageMatch;
    const conversation = store.getConversation(id);
    if (!conversation) return send(res, 404, { error: 'Conversation not found' });
    const body = await readJson(req);
    if (!evalPrefix && conversation.humanTakeover) {
      const text = String(body.text || '').trim();
      if (!text) return send(res, 400, { error: 'text is required' });
      const message = { role: 'ops', text, at: new Date().toISOString() };
      conversation.messages.push(message);
      conversation.updatedAt = message.at;
      store.record({
        awb: conversation.awb,
        conversationId: conversation.id,
        type: 'human_message',
        text,
      });
      return send(res, 200, { messages: [] });
    }
    const replies = await deliver(conversation, body.text);
    return send(res, 200, { messages: replies.map((text) => ({ text })) });
  }

  const voiceMatch = path.match(/^\/api\/conversations\/([^/]+)\/voice-call$/);
  if (method === 'POST' && voiceMatch) {
    const conversation = store.getConversation(voiceMatch[1]);
    if (!conversation) return send(res, 404, { error: 'Conversation not found' });
    const text = triggerVoiceCall(conversation, { onEvent: (event) => store.record(event) });
    return send(res, 200, { voice_call_initiated: true, human_takeover: conversation.humanTakeover, text });
  }

  const conversationMatch = path.match(/^\/api\/conversations\/([^/]+)$/);
  if (method === 'GET' && conversationMatch) {
    const conversation = store.getConversation(conversationMatch[1]);
    if (!conversation) return send(res, 404, { error: 'Conversation not found' });
    return send(res, 200, { ...conversation, tmsClient: undefined });
  }

  const takeoverMatch = path.match(/^\/api\/conversations\/([^/]+)\/(takeover|resume)$/);
  if (method === 'POST' && takeoverMatch) {
    const conversation = store.getConversation(takeoverMatch[1]);
    if (!conversation) return send(res, 404, { error: 'Conversation not found' });
    const [, , action] = takeoverMatch;
    conversation.humanTakeover = action === 'takeover';
    store.record({
      awb: conversation.awb,
      conversationId: conversation.id,
      type: conversation.humanTakeover ? 'human_takeover' : 'human_takeover_ended',
    });
    const messages = [];
    if (conversation.humanTakeover) {
      const text = ({ hi: 'Dellivery सहायता टीम का सदस्य अब इस बातचीत में शामिल है.', ta: 'Dellivery உதவிக் குழு உறுப்பினர் உரையாடலில் இணைந்துள்ளார்.', hinglish: 'Dellivery support team ka member ab chat mein hai.' })[conversation.language]
        || 'A Dellivery support teammate has joined this conversation.';
      conversation.messages.push({ role: 'agent', text, at: new Date().toISOString() });
      messages.push({ text });
    }
    return send(res, 200, { human_takeover: conversation.humanTakeover, messages });
  }
  return send(res, 404, { error: 'Not found' });
}

function normalizeShipment(input) {
  const shipment = input.shipment ? { ...input.shipment, ...input } : input;
  const customer = shipment.customer && typeof shipment.customer === 'object' ? shipment.customer : {};
  const address = shipment.address && typeof shipment.address === 'object' ? shipment.address : {};
  return {
    ...shipment,
    awb: shipment.awb || shipment.awb_number || shipment.tracking_number,
    reason_code: shipment.reason_code || '',
    reason: shipment.reason || shipment.failure_reason || shipment.ndr_reason || shipment.exception_reason || shipment.reason_code || 'Customer unreachable',
    status: shipment.ndr_status || (String(shipment.status).toUpperCase() === 'NDR' ? 'open' : shipment.status) || 'open',
    brand: shipment.brand || shipment.brand_name || 'Pilot brand',
    customer_name: shipment.customer_name || customer.name || 'Customer',
    language: shipment.language || shipment.preferred_language || customer.preferred_language || '',
    city: shipment.city || address.city || '',
    pincode: shipment.pincode || address.pincode || '',
  };
}

async function serveStatic(path, res) {
  const relative = path === '/' ? 'index.html' : decodeURIComponent(path.slice(1));
  const filename = resolve(PUBLIC, relative);
  if (!filename.startsWith(PUBLIC + sep) && filename !== PUBLIC) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  try {
    const data = await readFile(filename);
    const type = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.svg': 'image/svg+xml',
    }[extname(filename)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else await serveStatic(url.pathname, res);
  } catch (error) {
    const status = error.name === 'TmsError' ? 502 : error.status || 500;
    safeLog('request_failed', { route: url.pathname, status });
    if (!res.headersSent) send(res, status, {
      error: error.name === 'TmsError' ? 'TMS request failed; no outcome was recorded' : error.message,
    });
    else res.destroy();
  }
});

server.listen(PORT, () => console.info(`Dellivery NDR Rescue listening on ${PORT}`));

const pollInterval = Number(process.env.TMS_POLL_INTERVAL_MS || 5 * 60 * 1000);
if (process.env.TMS_API_KEY && pollInterval > 0) {
  let polling = false;
  const poll = async () => {
    if (polling) return;
    polling = true;
    try {
      const tms = clientFor();
      await tms.listNdr({
        status: 'open',
        maxPages: Number(process.env.TMS_POLL_MAX_PAGES || 4),
        onPage: (rows) => {
          for (const row of rows) store.upsertShipment(normalizeShipment(row));
        },
      });
    } catch (error) {
      safeLog('tms_poll_failed', { status: error.status || 'network' });
    } finally {
      polling = false;
    }
  };
  const timer = setInterval(poll, pollInterval);
  timer.unref?.();
  poll();
}
