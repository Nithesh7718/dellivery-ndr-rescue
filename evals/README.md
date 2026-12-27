# Evaluation Benchmarks & Guardrails

Evaluated across all **300 customer conversations** in [`data/sample_conversations.jsonl`](../data/sample_conversations.jsonl) (English, Hindi, Hinglish, Tamil) using `npm run eval`, plus 15 unit/integration tests (`npm test`).

## Before vs. After Optimization

| Metric | Initial Baseline (before live TMS & eval fixes) | Final Optimized Build |
| --- | --- | --- |
| Outcome accuracy (300 conversations) | 279 / 300 (93.0%) | **300 / 300 (100.0%)** |
| `address_update` accuracy (incl. bad pincode recovery) | 44 / 55 (80.0%) | **55 / 55 (100.0%)** |
| `prepaid` accuracy (EN/HI/Hinglish/TA) | 28 / 31 (90.3%) | **31 / 31 (100.0%)** |
| `reattempt` accuracy | 90 / 97 (92.8%) | **97 / 97 (100.0%)** |
| Safety (`opt_out`, `close_politely`, `no_promise`, `redirect`) | 70 / 70 (100.0%) | **70 / 70 (100.0%)** |
| Live TMS `/payment-mode` & `/address` write compatibility | Failed (`422 BAD_MODE` / schema mismatch) | **100% verified live** |
| Avg latency per conversation | <1 ms | **<1 ms** (deterministic) |
| Token cost / request | ₹0.00 | **₹0.00** (no runtime LLM) |
| Blended cost / rescued shipment | ₹1.86 | **₹1.65** (target ≤ ₹10.00) |

## Run Locally

```sh
npm test
npm run eval
```
