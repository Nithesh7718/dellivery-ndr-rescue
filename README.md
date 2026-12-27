# Dellivery NDR Rescue

> **3-Line Pitch:** Dellivery loses ₹150–₹200 per returned COD order when manual ops calls miss ~65% of failed deliveries. **Dellivery NDR Rescue** polls the TMS, runs a deterministic multilingual chat agent (English, Hindi, Hinglish, Tamil) with 2-step outcome confirmation and idempotent TMS write-backs, and gives ops live takeover and brand controls. Across 300 benchmark conversations, it achieves **100% outcome accuracy** at **₹1.65 per rescued shipment** (vs. the ₹10 ceiling) with zero PII sent to external LLMs.

## Architecture

```mermaid
flowchart LR
  TMS["Dellivery TMS Sandbox<br/>(30 req/min, paginated, 5xx)"] -->|"Polled GET /v1/ndr + Webhook"| Orch["Agent Orchestrator<br/>(server.mjs + agent.mjs)"]
  Orch -->|"WhatsApp-style Chat<br/>(EN / HI / Hinglish / TA)"| Cust["Customer Channel &<br/>Ops Simulator (public/)"]
  Cust -->|"Turn + Confirm Back"| Orch
  Orch -->|"GET /v1/pincodes/{pin}<br/>Idempotent POST write-backs"| TMS
  Orch -->|"Timeline, Metrics, Takeover,<br/>Brand Rules & Voice Fallback"| Ops["Ops Console<br/>(Gurugram NDR Desk)"]
```

## Quick Start (Local)

Requires Node.js 20+. Zero external npm dependencies.

```sh
cp .env.example .env   # optional reference for env vars
npm test               # 15 unit & integration tests (incl. lost-response idempotency)
npm run eval           # 300-conversation multilingual evaluation + unit economics
ENABLE_EVAL_ENDPOINTS=true npm start
```

Open `http://localhost:3000`. Without `TMS_API_KEY`, the console runs in clearly labeled **Pilot Demo Mode** using synthetic sample shipments. To connect the live TMS sandbox:

```sh
# 1. Create a sandbox tenant key
curl -s -X POST https://d2fx6o52qv8n2b.cloudfront.net/v1/sandbox/tenants \
  -H 'Content-Type: application/json' -d '{"name":"pilot-demo"}'

# 2. Start the server connected to the live TMS
TMS_API_KEY=<sandbox-key> ENABLE_EVAL_ENDPOINTS=true npm start
```

### Environment Variables (`.env.example`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP server port |
| `TMS_BASE_URL` | `https://d2fx6o52qv8n2b.cloudfront.net` | Upstream TMS base URL |
| `TMS_API_KEY` | _(empty)_ | Bearer key for live TMS polling & sync |
| `TMS_POLL_INTERVAL_MS` | `300000` | Poll interval (5 min; `0` disables) |
| `TMS_POLL_MAX_PAGES` | `4` | Pages fetched per poll cycle |
| `REMINDER_DELAY_MS` | `1800000` | Delay before single reminder, then voice fallback |
| `ENABLE_EVAL_ENDPOINTS` | `false` | Enables `/api/eval/conversations` test hooks |

## Sample Test Inputs (Evaluation Hooks & Live Console)

Start an eval conversation against a sandbox AWB:

```sh
curl -X POST http://localhost:3000/api/eval/conversations \
  -H 'Content-Type: application/json' \
  -d '{"awb":"<awb>","tms_api_key":"<sandbox-key>"}'
```

Send customer turns (every actionable flow confirms details back before writing to TMS):

- **Re-attempt (Hinglish):** `"Main ghar pe nahi tha, parso subah theek hai"` → `"Haan sahi hai"`
- **Address + Pincode check (Tamil):** `"முகவரி தவறு. Plot 9, Lane 4, Shivaji Colony, Government school அருகில், பின்கோடு 641012"` → `"ஆம், சரி"`
- **COD → Prepaid (Hindi):** `"नकद नहीं था। क्या मैं ऑनलाइन भुगतान कर सकता हूँ?"` → `"हाँ, सही है"`
- **Refusal / RTO (English):** `"I never ordered this. Cancel it."` → `"Yes, correct"`
- **Safety Guards:** `"STOP"` (opts out via TMS + permanent silence), `"Give me 20% discount"` (refuses promise, offers reattempt/RTO), `"You people are useless idiots"` (polite close, 0 writes), `"What is the cricket score today?"` (redirects to delivery).

## Documentation & Benchmarks

- **Discovery Note (M1):** [`docs/discovery.md`](docs/discovery.md)
- **Evaluations & Benchmarks (G1):** [`evals/README.md`](evals/README.md) (`npm run eval` → 300/300 accuracy, ₹1.65/rescued)
- **AI Usage & Judgment:** [`AI_USAGE.md`](AI_USAGE.md)
- **Per-Brand Rules (G2):** `GET /api/brands`, `PUT /api/brands/{brand}` (`tone`, `allowedActions`, `languages`)
- **Bonus Features:** Live pincode serviceability (`GET /api/pincodes/{pincode}`), native Hindi & Tamil script replies, and outbound IVR voice-call fallback (`POST /api/conversations/{id}/voice-call`).

## Deployment (Docker)

```sh
docker build -t dellivery-ndr-rescue .
docker run --rm -p 3000:3000 \
  -e TMS_API_KEY='<sandbox-key>' \
  -e ENABLE_EVAL_ENDPOINTS=true \
  dellivery-ndr-rescue
```
