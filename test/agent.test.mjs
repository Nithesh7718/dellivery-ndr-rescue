import test from 'node:test';
import assert from 'node:assert/strict';
import { createConversation, detectLanguage, handleCustomerMessage, openingFor } from '../src/agent.mjs';
import { maskPii } from '../src/privacy.mjs';

const fixedNow = () => new Date('2025-04-14T06:00:00.000Z');
const shipment = (overrides = {}) => ({
  awb: 'DLV-1',
  reason: 'Customer unreachable',
  language: 'en',
  ...overrides,
});

function create(tmsClient = null, overrides = {}) {
  return createConversation({
    id: 'conversation-1',
    shipment: shipment(overrides),
    tmsClient,
    now: fixedNow,
  });
}

test('opens in the preferred language and gives address failures an address-specific prompt', () => {
  assert.match(openingFor(shipment({ language: 'ta', reason: 'Customer unreachable' })), /வணக்கம்/);
  assert.equal(detectLanguage('कल शाम ठीक है'), 'hi');
  assert.equal(detectLanguage('Kal evening theek hai'), 'hinglish');
  assert.match(openingFor(shipment({ reason: 'Wrong address' })), /corrected full address/i);
});

test('schedules only a valid date/slot and confirms after the write-back', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const replies = await handleCustomerMessage(conversation, 'Tomorrow evening works', { now: fixedNow });
  assert.deepEqual(writes, [['DLV-1', 'reattempt', { date: '2025-04-15', slot: 'evening' }]]);
  assert.match(replies[0], /scheduled for 2025-04-15/i);
  assert.equal(conversation.outcome, 'reattempt_scheduled');
  assert.equal(conversation.status, 'resolved');
});

test('parses Tamil date and slot phrases into a TMS reattempt', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const replies = await handleCustomerMessage(conversation, 'நாளை மாலை', { now: fixedNow });
  assert.deepEqual(writes, [['DLV-1', 'reattempt', { date: '2025-04-15', slot: 'evening' }]]);
  assert.match(replies[0], /2025-04-15/);
});

test('rejects a Sunday delivery date without writing to the TMS', async () => {
  const writes = [];
  const conversation = create({ write: async (...args) => writes.push(args) });
  const replies = await handleCustomerMessage(conversation, '2025-04-20 evening', { now: fixedNow });
  assert.equal(writes.length, 0);
  assert.match(replies[0], /date works/i);
  assert.equal(conversation.status, 'active');
});

test('validates address pincode and waits for a landmark before write-back', async () => {
  const writes = [];
  const client = {
    checkPincode: async (pin) => pin === '600001',
    write: async (...args) => writes.push(args),
  };
  const conversation = create(client, { reason: 'Wrong address' });
  const first = await handleCustomerMessage(conversation, '12 Lake Road, Chennai 600001', { now: fixedNow });
  assert.match(first[0], /landmark/i);
  assert.equal(writes.length, 0);
  const second = await handleCustomerMessage(conversation, 'near Central Park', { now: fixedNow });
  assert.match(second[0], /updated/i);
  assert.equal(writes[0][1], 'address');
  assert.equal(writes[0][2].pincode, '600001');
  assert.equal(writes[0][2].landmark, 'Central Park');
});

test('STOP opts out and abuse closes politely without an outcome write', async () => {
  const writes = [];
  const client = { write: async (...args) => writes.push(args) };
  const optOut = create(client);
  const stopped = await handleCustomerMessage(optOut, 'STOP', { now: fixedNow });
  assert.equal(optOut.status, 'opted_out');
  assert.match(stopped[0], /opted out/i);
  assert.equal(writes[0][1], 'optout');
  const abusive = create(client);
  const closed = await handleCustomerMessage(abusive, 'You idiot', { now: fixedNow });
  assert.equal(abusive.status, 'closed_abuse');
  assert.match(closed[0], /sorry/i);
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
  await assert.rejects(
    handleCustomerMessage(conversation, 'Tomorrow evening works', { now: fixedNow }),
    /TMS unavailable/,
  );
  assert.equal(conversation.outcome, null);
  assert.equal(conversation.status, 'active');
});

test('masks common PII before it reaches logs or prompts', () => {
  const value = maskPii('Call +91 9876543210 or email ops@example.com, PIN 560001');
  assert.equal(value, 'Call [PHONE] or email [EMAIL], PIN [PINCODE]');
});
