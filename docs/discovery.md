# Dellivery NDR Rescue — discovery note

## Users and current process

**Primary users:** COD customers across India whose first delivery attempt failed (~18% of COD orders across 2,000 D2C brands); Dellivery's 40-person NDR desk in Gurugram who currently call from a spreadsheet (reaching ~35% of customers, often after the courier has already marked RTO); and D2C brand ops teams losing ₹150–₹200 per RTO in two-way freight.

**Today:** Couriers record an NDR (`CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `COD_NOT_READY`, `CUSTOMER_REFUSED`, `FUTURE_DELIVERY_REQUESTED`). Manual calling starts late, misses customers who screen unknown numbers or prefer Hindi, Hinglish, or Tamil, and fragments status updates between spreadsheets and the TMS.

## Outcomes and measures

Pilot 4-week goals from the client brief:
- **RTO rate:** reduce on pilot brands from **31% to below 24%** (RTOs / COD shipments hitting NDR).
- **Re-attempt success:** exceed **70%** delivered re-attempts / scheduled re-attempts.
- **Time to resolve:** median NDR-to-recorded-outcome under **2 hours**; first outreach within **30 minutes** of NDR.
- **Unit economics:** keep automated resolution cost well below **₹10 per rescued shipment** (WhatsApp utility + deterministic orchestration ~₹0.83/chat, voice fallback ~₹2.50/call vs ₹150–₹200 RTO saved).
- **Guardrails:** opt-out (`STOP`) rate, human takeover rate, zero duplicate re-attempts, zero unapproved refund/discount promises.

Measure weekly against the prior 4-week baseline and a brand/reason-stratified holdout cohort so seasonal or courier-capacity shifts are not misattributed to the bot.

## Five-day pilot scope

1. **Reliable TMS ingestion:** Poll paginated `GET /v1/ndr` (50/page) within the 30 req/min key limit (since webhooks can drop events, `POST /api/webhooks/tms` acts only as an accelerator).
2. **Multilingual WhatsApp-style agent:** Start tailored conversations in English, Hindi (Devanagari), Hinglish (Roman), or Tamil script, mapped to the NDR `reason_code` and brand rules (tone, allowed actions, languages).
3. **Structured collection & confirmation:** Collect re-attempt date/slot (today to +3 days IST, no Sundays), corrected address (`line1`, `landmark`, `city`, validated 6-digit pincode via `GET /v1/pincodes/{pincode}`), COD-to-prepaid conversion (`payment_link`), or refusal/RTO confirmation—**always confirming back** before writing to TMS.
4. **Idempotent write-backs & timeline:** Retry 5xx/429/dropped responses with a deterministic `Idempotency-Key` header; merge TMS and chat events into a per-shipment timeline.
5. **Ops console & safety:** Live filterable inbox, conversation view, human takeover/resume, brand config, one reminder then outbound voice-call fallback / ops escalation, zero PII in third-party AI logs, and immediate `STOP` opt-out.

**Out of scope:** Autonomous refunds/discounts, free-form address guessing without pincode check, unapproved WhatsApp BSP production billing setup, and autonomous RTO reversal without customer/ops confirmation.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| TMS 500s, 429s, or lost write responses | Per-key 30 req/min pacing, exponential backoff honoring `Retry-After`, and deterministic `Idempotency-Key` so retries never double-book a courier run. |
| Wrong address, unserviceable pincode, or Sunday slot | Pre-check `GET /v1/pincodes/{pincode}`, require house/flat + landmark, reject Sundays and out-of-window dates before calling TMS. |
| Abusive, off-topic, or discount-seeking replies | Deterministic guards block refund/discount promises (`no_promise`), steer off-topic queries back (`redirect`), and close politely on abuse without TMS writes. |
| Legal / PII exposure & spam | Strip phones, emails, and street addresses in `privacy.mjs` before logs/LLM payloads; cap at one reminder; honor `STOP` via `POST /v1/shipments/{awb}/opt-out`. |
| Prototype in-memory state | Pilot store lives in memory; production rollout requires encrypted persistent storage, authenticated ops RBAC, and managed WhatsApp BSP webhooks. |
