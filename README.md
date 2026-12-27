# Dellivery NDR Rescue

A dependency-free Node.js pilot for recovering cash-on-delivery (COD) deliveries after a Non-Delivery Report (NDR). Built for the Dellivery FDE pilot with a WhatsApp-style customer conversation simulator, operations console, deterministic multilingual agent (English, Hindi, Hinglish, Tamil), resilient TMS adapter, per-brand configuration, outbound voice fallback, and a 300-conversation evaluation harness.

## Run locally

Requires Node.js 20 or newer.

```sh
npm test
npm run eval
npm start
```

Open `http://localhost:3000`. Without `TMS_API_KEY`, the console starts with a clearly labeled **Pilot Demo Mode** sample dataset.

For the live TMS sandbox (`https://d2fx6o52qv8n2b.cloudfront.net`):

```sh
TMS_API_KEY=<sandbox-key> ENABLE_EVAL_ENDPOINTS=true npm start
```

Create a tenant key via `POST /v1/sandbox/tenants {"name":"..."}`; keep keys out of source control and logs. With a key configured, the service polls open NDR pages every five minutes by default (`TMS_POLL_INTERVAL_MS`, `TMS_POLL_MAX_PAGES`) and the **Sync TMS** button triggers a manual sync. It also exposes `POST /api/webhooks/tms` to accept `ndr.created` webhook events.

## Evaluation hooks & 300-conversation harness

Enable the test hooks with `ENABLE_EVAL_ENDPOINTS=true`:

```sh
curl -X POST http://localhost:3000/api/eval/conversations \
  -H 'Content-Type: application/json' \
  -d '{"awb":"<awb>","tms_api_key":"<sandbox-key>"}'
curl -X POST http://localhost:3000/api/eval/conversations/<conversation_id>/messages \
  -H 'Content-Type: application/json' \
  -d '{"text":"Tomorrow evening works"}'
```

- Every actionable flow (re-attempt, address update, prepaid switch, RTO) **confirms the structured outcome back** to the customer before writing to the TMS.
- Run `npm run eval` to score all 300 conversations in [`data/sample_conversations.jsonl`](data/sample_conversations.jsonl) across English, Hindi, Hinglish, and Tamil and compute unit economics (**₹1.65 / rescued shipment** vs the ₹10 ceiling).

## API & features

- **Ops Console & Metrics:** `GET /api/ndr?status=all|open|closed&reason=...&brand=...`, `POST /api/ndr/sync`, `GET /api/metrics` (contacted, resolved, rescued %, median resolve time, RTO rate, ₹ cost/rescued, estimated savings).
- **Conversations & Takeover:** `POST /api/conversations`, `GET /api/conversations/{id}`, `POST /api/conversations/{id}/messages`, `POST /api/conversations/{id}/takeover|resume`.
- **Per-Brand Rules (G2):** `GET /api/brands`, `PUT /api/brands/{brand}` to customize tone (`warm`, `concise`, `formal`), allowed actions (`reattempt`, `address`, `prepaid`, `rto`), and supported languages.
- **Bonus Features:**
  - **Pincode serviceability check:** `GET /api/pincodes/{pincode}` and pre-write validation via `GET /v1/pincodes/{pincode}`.
  - **Native Hindi & Tamil scripts:** Devanagari (`hi`) and Tamil (`ta`) alongside English (`en`) and Roman Hinglish.
  - **Outbound voice call fallback:** Automatic after unanswered reminder (or manual via `POST /api/conversations/{id}/voice-call`), recorded in the shipment timeline before ops handoff.
- **Safety (M6):** Zero external LLM calls; `maskPii` and `sanitizeForLlm` in [`src/privacy.mjs`](src/privacy.mjs) redact phones, emails, pincodes, IDs, and street addresses; refund/discount promises are blocked (`no_promise`); `STOP` triggers `POST /v1/shipments/{awb}/opt-out` and permanent silence.

## Deployment

```sh
docker build -t dellivery-ndr-rescue .
docker run --rm -p 3000:3000 \
  -e TMS_API_KEY='<sandbox-key>' \
  -e ENABLE_EVAL_ENDPOINTS=true \
  dellivery-ndr-rescue
```

## Pilot notes

Discovery, metrics, scope, and risks are in [`docs/discovery.md`](docs/discovery.md).
