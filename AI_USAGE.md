# AI Usage & Engineering Judgment

This document outlines where AI accelerated development, where AI-generated assumptions broke and were manually fixed, and where we intentionally chose **not** to use an LLM at runtime.

## 1. Tools Used
- **Google Antigravity / Coding Agent**: Used for initial project scaffolding, ops console CSS/HTML layout, test harness generation, and iterative debugging against the live TMS sandbox and 300-conversation dataset.

## 2. Bugs & Assumptions Caught and Fixed Manually
1. **TMS Write Payload & Pagination Schema Mismatches**:
   - *Initial AI assumption*: Sent `{ payment_mode: 'prepaid' }` to `/payment-mode`, `{ address, pincode, landmark }` to `/address`, `{}` to `/rto`, and paginated using `total_pages`.
   - *Live probe fix*: Testing directly against `https://d2fx6o52qv8n2b.cloudfront.net` revealed `/payment-mode` returns HTTP `422 BAD_MODE` unless sent `{ mode: 'prepaid' }`, `/address` expects `{ line1, landmark, city, pincode }`, `/rto` takes `{ reason }`, and `GET /v1/ndr` uses `next_page: null` pagination with nested `customer` / `address` / `reason_code` fields.
2. **Missing Confirmation Step & `status` Overwrite**:
   - *Initial AI assumption*: Executed TMS write-backs immediately on Turn 1 and merged `GET /v1/shipments/{awb}` (`status: "NDR"`) over `GET /v1/ndr` (`status: "open"`).
   - *Fix*: Added an explicit 2-step confirmation state (`pendingConfirm`) so the agent confirms the structured outcome back to the customer before writing to the TMS, and separated `ndr_status` from `tms_status`.
3. **Edge-Case Regressions Caught by the 300-Conversation Eval (`93% -> 100%`)**:
   - `"You people are useless idiots, stop wasting my time"` (`CONV009`) had to trigger polite closure without write-back (`close_politely`), not `STOP` opt-out.
   - `"Sorry phone band tha. kal dopahar ko bhej do"` (`CONV061`) matched `"phone"` in `isOffTopic` when `isOffTopic` ran before `scheduleIntent`. Reordered and narrowed `isOffTopic`.
   - Tamil `"ஆன்லைனில்"` (`CONV038`) did not match `"ஆன்லைன்"` due to Tamil vowel-consonant ligature (`ன்` vs `னி`); fixed regex prefix to `ஆன்லைன`.
   - Short pincode correction turns (`"Sorry, 411021 hai"` after rejecting 5-digit `41102`) overwrote `pendingAddress.line1`; preserved `line1` and `landmark` across correction turns.

## 3. Where We Intentionally Chose NOT to Use AI
- **Runtime Customer Conversation Engine (`src/agent.mjs`)**: We intentionally implemented a deterministic multilingual state machine and rule-based parser across English, Devanagari Hindi, Roman Hinglish, and Tamil script instead of calling a third-party LLM at runtime:
  1. **Legal & PII Compliance**: Guarantees zero customer phone numbers, names, or addresses are ever transmitted to external AI model APIs (backed by `maskPii` and `sanitizeForLlm` in `src/privacy.mjs`).
  2. **Zero Hallucination on Guardrails**: Guarantees the agent can never hallucinate unauthorized refunds, discounts, or delivery promises (`no_promise`), and never skips `Idempotency-Key` or `GET /v1/pincodes/{pincode}` validation.
  3. **Unit Economics & Latency**: Runs in `<1 ms` per turn at **₹1.65 per rescued shipment**, well under the ₹10.00 operational ceiling.
