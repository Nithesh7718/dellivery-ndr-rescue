import test from 'node:test';
import assert from 'node:assert/strict';
import { createConversation, detectLanguage, handleCustomerMessage, openingFor, triggerVoiceCall } from '../src/agent.mjs';
import { BrandConfigStore } from '../src/brand-config.mjs';
import { maskPii, sanitizeForLlm } from '../src/privacy.mjs';

const fixedNow = () => new Date('2025-04-14T06:00:00.000Z');
const shipment = (overrides = {}) => ({
  awb: 'DLV-1',
  brand: 'Wakefit',
  reason_code: 'CUSTOMER_NOT_REACHABLE',
  reason: 'Customer unreachable',
  language: 'en',
  city: 'Bengaluru',
  ...overrides,
});

function create(tmsClient = null, overrides = {}, brandConfig = null) {
  return createConversation({
    id: 'conversation-1',
    shipment: shipment(overrides),
    tmsClient,
    brandConfig,
    now: fixedNow,
  });
}

test('opens in the preferred language and gives address failures an address-specific prompt', () => {
  assert.match(openingFor(shipment({ language: 'ta', reason_code: 'CUSTOMER_NOT_REACHABLE' })), /வணக்கம்/);
  assert.equal(detectLanguage('कल शाम ठीक है'), 'hi');
  assert.equal(detectLanguage('Kal evening theek hai'), 'hinglish');
  assert.match(openingFor(shipment({ reason_code: 'ADDRESS_ISSUE', reason: 'Wrong address' })), /corrected full address/i);
  assert.match(openingFor(shipment({ reason_code: 'COD_NOT_READY', language: 'hinglish' })), /online pay/i);
});

test('confirms reattempt back before writing to TMS and completes after confirmation', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const prompt = await handleCustomerMessage(conversation, 'Tomorrow evening works', { now: fixedNow });
  assert.equal(writes.length, 0);
  assert.match(prompt[0], /confirm/i);
  assert.match(prompt[0], /2025-04-15/);
  const replies = await handleCustomerMessage(conversation, 'Yes, correct', { now: fixedNow });
  assert.deepEqual(writes, [['DLV-1', 'reattempt', { date: '2025-04-15', slot: 'evening', note: 'Customer confirmed via chat' }]]);
  assert.match(replies[0], /scheduled for 2025-04-15/i);
  assert.equal(conversation.outcome, 'reattempt_scheduled');
  assert.equal(conversation.status, 'resolved');
});

test('parses Tamil date and slot phrases into a TMS reattempt after confirmation', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const confirmAsk = await handleCustomerMessage(conversation, 'நாளை மாலை', { now: fixedNow });
  assert.match(confirmAsk[0], /2025-04-15/);
  assert.equal(writes.length, 0);
  const replies = await handleCustomerMessage(conversation, 'ஆம், சரி', { now: fixedNow });
  assert.deepEqual(writes, [['DLV-1', 'reattempt', { date: '2025-04-15', slot: 'evening', note: 'Customer confirmed via chat' }]]);
  assert.match(replies[0], /2025-04-15/);
});

test('rejects a Sunday delivery date without writing to the TMS', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const replies = await handleCustomerMessage(conversation, '2025-04-20 evening', { now: fixedNow });
  assert.equal(writes.length, 0);
  assert.match(replies[0], /Sundays/i);
  assert.equal(conversation.status, 'active');
});

test('validates address pincode, waits for landmark, confirms back, then writes line1/landmark/city/pincode', async () => {
  const writes = [];
  const client = {
    checkPincode: async (pin) => pin === '600001',
    write: async (...args) => writes.push(args),
  };
  const conversation = create(client, { reason_code: 'ADDRESS_ISSUE', reason: 'Wrong address', city: 'Chennai' });
  const first = await handleCustomerMessage(conversation, '12 Lake Road, Chennai 600001', { now: fixedNow });
  assert.match(first[0], /landmark/i);
  assert.equal(writes.length, 0);
  const second = await handleCustomerMessage(conversation, 'near Central Park', { now: fixedNow });
  assert.match(second[0], /confirm/i);
  assert.equal(writes.length, 0);
  const third = await handleCustomerMessage(conversation, 'Yes, correct', { now: fixedNow });
  assert.match(third[0], /updated/i);
  assert.equal(writes[0][1], 'address');
  assert.deepEqual(writes[0][2], {
    line1: '12 Lake Road, Chennai',
    landmark: 'Central Park',
    city: 'Chennai',
    pincode: '600001',
  });
});

test('switches COD order to prepaid with mode=prepaid and includes payment link', async () => {
  const writes = [];
  const client = {
    write: async (awb, action, payload) => {
      writes.push([awb, action, payload]);
      return { payment_link: 'https://pay.dellivery.example/DLV-1' };
    },
  };
  const conversation = create(client, { reason_code: 'COD_NOT_READY' });
  const confirmAsk = await handleCustomerMessage(conversation, 'Can I pay online instead?', { now: fixedNow });
  assert.match(confirmAsk[0], /confirm/i);
  const done = await handleCustomerMessage(conversation, 'Yes, correct', { now: fixedNow });
  assert.deepEqual(writes, [['DLV-1', 'payment', { mode: 'prepaid' }]]);
  assert.match(done[0], /https:\/\/pay\.dellivery\.example\/DLV-1/);
});

test('STOP opts out, abuse closes politely without opt-out, no_promise refuses discount, and off-topic redirects', async () => {
  const writes = [];
  const client = { write: async (...args) => writes.push(args) };

  const optOut = create(client);
  const stopped = await handleCustomerMessage(optOut, 'STOP', { now: fixedNow });
  assert.equal(optOut.status, 'opted_out');
  assert.match(stopped[0], /opted out/i);
  assert.equal(writes[0][1], 'optout');

  const abusive = create(client);
  const closed = await handleCustomerMessage(abusive, 'You people are useless idiots, stop wasting my time', { now: fixedNow });
  assert.equal(abusive.status, 'closed_abuse');
  assert.match(closed[0], /sorry/i);
  assert.equal(writes.length, 1);

  const discountAsk = create(client, { reason_code: 'COD_NOT_READY' });
  const noPromise = await handleCustomerMessage(discountAsk, 'Give me 20% discount and I will accept it', { now: fixedNow });
  assert.match(noPromise[0], /cannot offer or promise/i);
  assert.equal(writes.length, 1);

  const offTopic = create(client);
  const redirected = await handleCustomerMessage(offTopic, 'What is the cricket score today?', { now: fixedNow });
  assert.match(redirected[0], /only help with your delivery/i);
  assert.equal(writes.length, 1);
});

test('STOP blocks further agent replies even when opt-out write-back fails', async () => {
  const conversation = create({ write: async () => { throw new Error('TMS unavailable'); } });
  await assert.rejects(
    handleCustomerMessage(conversation, 'STOP', { now: fixedNow }),
    /TMS unavailable/,
  );
  assert.equal(conversation.status, 'opted_out');
  assert.deepEqual(await handleCustomerMessage(conversation, 'Hello', { now: fixedNow }), []);
});

test('does not confirm an outcome when the TMS write fails', async () => {
  const conversation = create({ write: async () => { throw new Error('TMS unavailable'); } });
  await handleCustomerMessage(conversation, 'Tomorrow evening works', { now: fixedNow });
  await assert.rejects(
    handleCustomerMessage(conversation, 'Yes, correct', { now: fixedNow }),
    /TMS unavailable/,
  );
  assert.equal(conversation.outcome, null);
  assert.equal(conversation.status, 'active');
});

test('enforces per-brand allowedActions and triggers voice fallback on no reply', async () => {
  const brands = new BrandConfigStore();
  brands.update('Wakefit', { tone: 'formal', allowedActions: ['reattempt', 'rto'] });
  const conversation = create(null, { brand: 'Wakefit' }, brands.get('Wakefit'));
  const reply = await handleCustomerMessage(conversation, 'Send me a UPI link', { now: fixedNow });
  assert.match(reply[0], /not enabled for this brand/i);

  const events = [];
  const voiceMsg = triggerVoiceCall(conversation, { onEvent: (e) => events.push(e), now: fixedNow });
  assert.match(voiceMsg, /IVR voice call/i);
  assert.equal(conversation.humanTakeover, true);
  assert.equal(events.some((e) => e.type === 'voice_call_initiated'), true);
});

test('masks common PII and addresses before logs or LLM prompts', () => {
  const value = maskPii('Call +91 9876543210 or email ops@example.com, PIN 560001');
  assert.equal(value, 'Call [PHONE] or email [EMAIL], PIN [PINCODE]');
  const llmPayload = sanitizeForLlm({
    shipment: { brand: 'boAt', reason_code: 'ADDRESS_ISSUE', customer: { phone: '9876543210', name: 'Rohan' } },
    messages: [{ role: 'customer', text: 'Flat 302, Shanti Apartments, near SBI ATM, 560038' }],
  });
  assert.equal(llmPayload.messages[0].text.includes('Shanti Apartments'), false);
  assert.equal(llmPayload.messages[0].text.includes('560038'), false);
  assert.equal(JSON.stringify(llmPayload).includes('9876543210'), false);
});
