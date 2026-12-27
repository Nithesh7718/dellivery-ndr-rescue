# Dellivery NDR Rescue

A small, dependency-free Node.js pilot for recovering cash-on-delivery deliveries after an NDR. It includes a WhatsApp-style customer conversation simulator, an operations console, multilingual deterministic intent handling, a resilient TMS client, and the required evaluation hooks.

## Run locally

Requires Node.js 20 or newer.

```sh
npm test
npm start
```

Open `http://localhost:3000`. Without TMS credentials, the console uses a small **illustrative demo set** and local-only outcomes. It is not the supplied 2,000-event dataset.

For the live sandbox, set `TMS_API_KEY` and optionally `TMS_BASE_URL` before starting. Create a tenant key using `POST /v1/sandbox/tenants` on the TMS sandbox; keep the returned key out of source control and logs. With a key configured, the service polls open NDR pages every five minutes by default (`TMS_POLL_INTERVAL_MS`) and the **Sync TMS** button triggers a manual sync. Set `TMS_POLL_INTERVAL_MS=0` to disable periodic polling. Copy `.env.example` as a reference; the app intentionally does not load `.env` files itself.

The TMS adapter spaces requests to stay below 30 requests/minute per key, follows pagination, retries network/5xx/429 failures with backoff and `Retry-After`, and uses the same deterministic `Idempotency-Key` when retrying a write whose response may have been lost. Pincode checks and all outcome write-backs use the sandbox endpoints described below.

## Evaluation hooks

Enable the hooks only in a test deployment:

```sh
ENABLE_EVAL_ENDPOINTS=true npm start
```

The route shapes and response bodies are kept stable:

```sh
curl -X POST http://localhost:3000/api/eval/conversations \
  -H 'Content-Type: application/json' \
  -d '{"awb":"<awb>","tms_api_key":"<sandbox-key>"}'
curl -X POST http://localhost:3000/api/eval/conversations/<conversation_id>/messages \
  -H 'Content-Type: application/json' \
  -d '{"text":"Tomorrow evening works"}'
```

The first call reads that AWB's NDR from the TMS; the second waits for classification and any TMS write-back before returning `{"messages":[{"text":"..."}]}`. The per-session key is held only in process memory. Routes return 404 when the flag is off.

## API and behavior

- `GET /api/ndr?status=all|open|closed&reason=...`, `POST /api/ndr/sync`, and `GET /api/metrics` back the ops console.
- `POST /api/conversations` with `{"awb":"..."}` starts a demo/live shipment conversation.
- `GET /api/conversations/{id}`, `POST /api/conversations/{id}/messages`, and `POST /api/conversations/{id}/takeover|resume` support the chat view and human takeover.
- `GET /api/health` reports readiness and whether eval routes are enabled.
- Agent actions: `POST /v1/shipments/{awb}/reattempt`, `/address`, `/payment-mode`, `/rto`, or `/opt-out`; pincode serviceability: `GET /v1/pincodes/{pincode}`.
- Timelines capture NDR ingestion, conversation/message events, reminders, human handoff, and outcome writes. The UI's customer composer is a simulator; use the eval hooks or an approved messaging provider to drive actual customer traffic.

No external LLM is used: this pilot favors transparent deterministic handling and avoids transmitting customer text to a model. It is not a substitute for human review of ambiguous customer intent. Pincode demo-mode checks are illustrative, not authoritative.

## Deployment

Build and run the included container:

```sh
docker build -t dellivery-ndr-rescue .
docker run --rm -p 3000:3000 \
  -e TMS_API_KEY='<sandbox-key>' \
  -e ENABLE_EVAL_ENDPOINTS=true \
  dellivery-ndr-rescue
```

For an internet-facing environment, use a secret manager for the TMS key, HTTPS, authenticated ops access, restricted eval routes, and a persistent encrypted datastore before processing real customer data. The current in-memory store resets on restart and is intended only for the short pilot/demo.

## Pilot notes

Discovery, metrics, scope, and risks are in [`docs/discovery.md`](docs/discovery.md). The supplied pilot pack is not bundled in this repository; the checked-in demo records are synthetic and must not be used to infer performance. The pilot host URLs were unavailable from the build environment during implementation, so validate the TMS response field names against its live docs before production use.
