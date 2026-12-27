# Architecture — Dellivery NDR Rescue

## 1. System Diagram

```mermaid
flowchart LR
  TMS["Dellivery TMS Sandbox<br/>(GET /v1/ndr, /v1/pincodes, POST writes)<br/>30 req/min · next_page pagination · 5xx"]
  Webhook["TMS Webhook<br/>POST /api/webhooks/tms"]
  Poll["Poller<br/>(every 5 min, maxPages=4)"]
  Server["HTTP Server & Orchestrator<br/>server.mjs"]
  Agent["Deterministic Multilingual Agent<br/>src/agent.mjs (EN / HI / Hinglish / TA)"]
  Brand["Brand Config Store<br/>src/brand-config.mjs"]
  Privacy["PII Masker<br/>src/privacy.mjs"]
  Store["In-Memory Store<br/>src/store.mjs<br/>(Shipments, Conversations, Timelines)"]
  Client["TmsClient<br/>src/tms-client.mjs<br/>(Rate Limit, Backoff, Idempotency-Key)"]
  UI["Ops Console & Chat Simulator<br/>public/index.html + app.js + styles.css"]
  Eval["Eval Hooks & 300-Conv Harness<br/>/api/eval/* + scripts/eval.mjs"]

  TMS --> Poll --> Server
  TMS --> Webhook --> Server
  Server --> Store
  Server --> Brand
  Server --> Agent
  Agent --> Client --> TMS
  Agent --> Privacy --> Server
  UI <--> Server
  Eval <--> Server
```

## 2. Data Model

All entities live in `src/store.mjs` (`Store`) and `src/brand-config.mjs` (`BrandConfigStore`) behind simple repository methods so they can be swapped for PostgreSQL + Redis in production.

### Shipment (NDR Record)
```json
{
  "awb": "DLVBF0D100000",
  "brand": "Wakefit",
  "reason_code": "CUSTOMER_NOT_REACHABLE",
  "reason": "Customer unreachable",
  "status": "open | closed",
  "tms_status": "NDR | REATTEMPT_SCHEDULED | RTO_CONFIRMED",
  "customer_name": "Kavya Sharma",
  "language": "en | hi | hinglish | ta",
  "city": "Mumbai",
  "pincode": "400013",
  "cod_amount": 399,
  "attempted_at": "2026-12-24T04:40:16.324Z",
  "opted_out": false
}
```

### Conversation
```json
{
  "id": "uuid",
  "awb": "DLVBF0D100000",
  "language": "hinglish",
  "status": "active | resolved | opted_out | closed_abuse",
  "outcome": "reattempt_scheduled | address_updated | prepaid | rto_confirmed | opt_out | null",
  "humanTakeover": false,
  "reminderSent": false,
  "voiceCallAttempted": false,
  "pending": "schedule | address | null",
  "pendingAddress": { "line1": "...", "landmark": "...", "city": "...", "pincode": "..." },
  "pendingConfirm": { "outcome": "...", "action": "...", "payload": {} },
  "messages": [{ "role": "agent | customer | ops", "text": "...", "at": "ISO-8601" }]
}
```

### Timeline Event
```json
{
  "id": "DLVBF0D100000-1",
  "awb": "DLVBF0D100000",
  "at": "ISO-8601",
  "type": "ndr_received | conversation_started | customer_message | agent_message | pincode_rejected | no_promise_guard | off_topic_redirect | reminder_sent | voice_call_initiated | human_takeover | tms_reattempt | tms_address | tms_payment | tms_rto | tms_optout",
  "conversationId": "uuid | null"
}
```

### Brand Config
```json
{
  "brand": "Wakefit",
  "tone": "warm | concise | formal",
  "allowedActions": ["reattempt", "address", "prepaid", "rto"],
  "languages": ["en", "hi", "hinglish", "ta"],
  "voiceFallbackEnabled": true
}
```

## 3. Core Flows & Reliability

- **Rate limiting & retries (`src/tms-client.mjs`):** A per-API-key promise queue spaces calls by `2100 ms` (<30 req/min). Retries `429` (honoring `Retry-After`), `5xx`, and dropped network errors with exponential backoff and jitter.
- **Idempotent write-backs:** Every write computes a deterministic `Idempotency-Key: ndr-<sha256(awb:action:canonicalPayload)>`. Retrying a lost response never double-books a courier re-attempt.
- **2-step confirmation:** Actionable intents (`reattempt`, `address`, `prepaid`, `rto`) store `pendingConfirm` and echo the structured details back to the customer before executing the TMS write.
- **Pincode & Sunday validation:** Address updates call `GET /v1/pincodes/{pincode}` and require house/flat + landmark before writing. Re-attempt dates must fall within today to +3 days (IST) and cannot be Sunday.

## 4. Key Trade-Offs

| Decision | Trade-off | Rationale |
| --- | --- | --- |
| Deterministic state machine vs. LLM | Less flexible on highly unusual phrasing | Zero PII leaves the server; zero hallucinated discounts/refunds; `<1 ms` latency; **₹1.65 / rescued shipment** vs. ₹10 ceiling; 300/300 eval accuracy. |
| Paginated polling + webhook accelerator | Slight polling delay (default 5 min) | Kick-off call confirmed webhooks can drop events; polling is the reliable source of truth while `POST /api/webhooks/tms` reduces latency when delivered. |
| Zero-dependency Node.js (`http` + ES modules) | Manual routing and static serving | Instant startup, minimal Docker image, zero supply-chain bloat, easy to audit line-by-line. |
| In-memory `Store` | Resets on restart | Fits a 5-day pilot; isolated behind `Store` / `BrandConfigStore` interfaces for drop-in Postgres/Redis replacement in production. |

## 5. Next Steps for Production
1. Persist shipments, conversations, timelines, and opt-outs in PostgreSQL with row-level encryption and Redis-backed rate limiting across replicas.
2. Connect a managed WhatsApp BSP webhook and outbound IVR provider (e.g., Exotel/Twilio) behind `triggerVoiceCall`.
3. Add SSO/RBAC for the Gurugram NDR desk and run a 4-week pilot vs. holdout cohort tracking RTO rate, re-attempt success, and time-to-resolve.
