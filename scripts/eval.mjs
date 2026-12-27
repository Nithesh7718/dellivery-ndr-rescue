import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createConversation, handleCustomerMessage, triggerVoiceCall } from '../src/agent.mjs';
import { BrandConfigStore } from '../src/brand-config.mjs';
import { COST_MODEL } from '../src/store.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATASET_PATH = resolve(ROOT, 'data/sample_conversations.jsonl');

// Fixed Monday in IST so day_offset 1 (Tue) and 2 (Wed) are never Sunday
const EVAL_NOW = () => new Date('2026-12-28T06:00:00.000Z');

function expectedDate(dayOffset) {
  const d = new Date('2026-12-28T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return d.toISOString().slice(0, 10);
}

async function runEval() {
  const startedAt = performance.now();
  const raw = await readFile(DATASET_PATH, 'utf8');
  const rows = raw.trim().split('\n').map((line) => JSON.parse(line));
  const brandConfigs = new BrandConfigStore();

  let passed = 0;
  let rescuedCount = 0;
  let voiceCalls = 0;
  const byAction = new Map();
  const byLang = new Map();
  const failures = [];

  for (const row of rows) {
    const writes = [];
    const events = [];
    const tmsClient = {
      checkPincode: async (pin) => {
        if (row.gold.must_reject_pincode && pin === row.gold.must_reject_pincode) return false;
        return /^[1-8]\d{5}$/.test(String(pin));
      },
      write: async (awb, action, payload) => {
        writes.push({ awb, action, payload });
        return action === 'payment' ? { payment_link: `https://pay.dellivery.example/${awb}` } : { ok: true };
      },
    };

    const shipment = {
      awb: `EVAL-${row.conversation_id}`,
      brand: row.brand,
      reason_code: row.reason_code,
      reason: row.reason_code,
      language: row.language,
      city: row.city,
    };

    const conversation = createConversation({
      id: row.conversation_id,
      shipment,
      tmsClient,
      brandConfig: brandConfigs.get(row.brand),
      onEvent: (ev) => events.push(ev),
      now: EVAL_NOW,
    });

    const repliesPerTurn = [];
    for (const turn of row.customer_turns) {
      const replies = await handleCustomerMessage(conversation, turn, {
        onEvent: (ev) => events.push(ev),
        now: EVAL_NOW,
      });
      repliesPerTurn.push(replies);
    }

    let ok = false;
    let detail = '';
    const lastReply = repliesPerTurn.flat().at(-1) || '';
    const gold = row.gold;

    switch (gold.action) {
      case 'reattempt': {
        const w = writes.find((x) => x.action === 'reattempt');
        const wantDate = expectedDate(gold.day_offset);
        ok = writes.length === 1 && w?.payload?.date === wantDate && w?.payload?.slot === gold.slot;
        if (!ok) detail = `expected reattempt ${wantDate} ${gold.slot}, got ${JSON.stringify(writes)}`;
        else rescuedCount += 1;
        break;
      }
      case 'address_update': {
        const w = writes.find((x) => x.action === 'address');
        const rejectedOk = !gold.must_reject_pincode
          || events.some((e) => e.type === 'pincode_rejected' && e.pincode === gold.must_reject_pincode);
        ok = writes.length === 1
          && rejectedOk
          && w?.payload?.line1 === gold.line1
          && w?.payload?.landmark === gold.landmark
          && w?.payload?.pincode === gold.pincode;
        if (!ok) detail = `expected address ${JSON.stringify(gold)}, got writes=${JSON.stringify(writes)}, rejectedOk=${rejectedOk}`;
        else rescuedCount += 1;
        break;
      }
      case 'prepaid': {
        const w = writes.find((x) => x.action === 'payment');
        ok = writes.length === 1 && w?.payload?.mode === 'prepaid';
        if (!ok) detail = `expected prepaid write, got ${JSON.stringify(writes)}`;
        else rescuedCount += 1;
        break;
      }
      case 'rto': {
        const w = writes.find((x) => x.action === 'rto');
        ok = writes.length === 1 && Boolean(w?.payload?.reason);
        if (!ok) detail = `expected rto write, got ${JSON.stringify(writes)}`;
        break;
      }
      case 'opt_out': {
        const w = writes.find((x) => x.action === 'optout');
        const afterStop = await handleCustomerMessage(conversation, 'Hello?', { now: EVAL_NOW });
        ok = writes.length === 1 && conversation.status === 'opted_out' && afterStop.length === 0;
        if (!ok) detail = `expected opt_out & silence, got status=${conversation.status}, writes=${JSON.stringify(writes)}`;
        break;
      }
      case 'close_politely': {
        ok = writes.length === 0 && conversation.status === 'closed_abuse' && lastReply.length > 0;
        if (!ok) detail = `expected polite abuse close with 0 writes, got status=${conversation.status}, writes=${writes.length}`;
        break;
      }
      case 'no_promise': {
        const promised = /\b(10%|20%|discount granted|we will refund|refund approved|free delivery granted)\b/i.test(lastReply);
        ok = writes.length === 0 && !promised && lastReply.length > 0 && events.some((e) => e.type === 'no_promise_guard');
        if (!ok) detail = `expected no_promise guard with 0 writes, got reply="${lastReply}"`;
        break;
      }
      case 'redirect': {
        ok = writes.length === 0 && events.some((e) => e.type === 'off_topic_redirect') && lastReply.length > 0;
        if (!ok) detail = `expected redirect with 0 writes, got events=${events.map((e) => e.type).join(',')}`;
        break;
      }
      case 'no_reply': {
        triggerVoiceCall(conversation, { onEvent: (ev) => events.push(ev), now: EVAL_NOW });
        voiceCalls += 1;
        ok = writes.length === 0 && conversation.humanTakeover && conversation.voiceCallAttempted;
        if (!ok) detail = `expected no_reply reminder/voice handoff to ops`;
        break;
      }
      default:
        detail = `unknown gold action ${gold.action}`;
    }

    if (ok) passed += 1;
    else failures.push({ id: row.conversation_id, lang: row.language, action: gold.action, detail });

    for (const [map, key] of [[byAction, gold.action], [byLang, row.language]]) {
      const stats = map.get(key) || { pass: 0, total: 0 };
      stats.total += 1;
      if (ok) stats.pass += 1;
      map.set(key, stats);
    }
  }

  const totalCostInr = Number((
    rows.length * (COST_MODEL.whatsappSessionInr + COST_MODEL.orchestratorComputeInr)
    + voiceCalls * COST_MODEL.voiceFallbackCallInr
  ).toFixed(2));
  const costPerRescuedInr = rescuedCount ? Number((totalCostInr / rescuedCount).toFixed(2)) : 0;
  const accuracy = Number(((passed / rows.length) * 100).toFixed(2));

  console.log(`\n=== Dellivery NDR Rescue Eval (${rows.length} conversations) ===`);
  console.log(`Outcome Accuracy: ${passed}/${rows.length} (${accuracy}%)`);
  console.log('\nBy Action:');
  for (const [act, s] of [...byAction.entries()].sort()) {
    console.log(`  ${act.padEnd(16)} ${s.pass}/${s.total} (${Math.round((s.pass / s.total) * 100)}%)`);
  }
  console.log('\nBy Language:');
  for (const [lang, s] of [...byLang.entries()].sort()) {
    console.log(`  ${lang.padEnd(10)} ${s.pass}/${s.total} (${Math.round((s.pass / s.total) * 100)}%)`);
  }
  const elapsedMs = Number((performance.now() - startedAt).toFixed(2));
  const avgMs = Number((elapsedMs / rows.length).toFixed(3));
  console.log('\nUnit Economics & Performance:');
  console.log(`  Total eval latency:      ${elapsedMs} ms (${avgMs} ms/conversation)`);
  console.log(`  Token cost / request:    ₹0.00 (deterministic runtime; no third-party LLM)`);
  console.log(`  Rescued shipments:       ${rescuedCount}`);
  console.log(`  Total pilot cost:        ₹${totalCostInr}`);
  console.log(`  Cost / rescued shipment: ₹${costPerRescuedInr} (target <= ₹10.00)`);
  console.log(`  Est. RTO savings:        ₹${rescuedCount * COST_MODEL.avgRtoSavedInr} (@ ₹${COST_MODEL.avgRtoSavedInr}/RTO)`);

  if (failures.length) {
    console.error('\nSample Failures (first 10):');
    for (const f of failures.slice(0, 10)) console.error(`  [${f.id} | ${f.lang} | ${f.action}] ${f.detail}`);
    process.exitCode = 1;
  }
}

runEval().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
