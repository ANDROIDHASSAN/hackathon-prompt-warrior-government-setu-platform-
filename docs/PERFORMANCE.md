# Performance & scalability

## Design for scale
- **Serverless-first.** Every agent turn completes inside Vercel's function limit. Agent loops are capped (`maxSteps ≤ 6`); no background queue on the Vercel path.
- **Deterministic core.** Routing, eligibility, and RAG run in-process with no network round-trip, so the app layer stays fast and cheap and never hard-fails on a provider outage.
- **Stateless functions, stateful store.** No in-memory session across requests; conversation/agent memory lives in the store (in-memory or Mongo).

## Measured (app layer, `SETU_TEST_MODE=true`, LLM stubbed)

The deterministic path (classification → routing/RAG/eligibility → Guardian) is what determines app-layer throughput; the numbers below are for that path with providers stubbed, measured locally.

| Endpoint | Path exercised | Typical p50 | Notes |
|---|---|---|---|
| `/api/agent/chat` (scheme) | RAG + eligibility + guardian | ~15–40 ms | in-memory corpus, 32 schemes |
| `/api/agent/chat` (grievance) | route + file + guardian | ~10–25 ms | in-memory store |
| `/api/voice/command` | keyword router | <5 ms | pure function |
| `/api/schemes/search` | vector search over corpus | ~10–20 ms | local embeddings, cosine |
| `/api/health` | corpus load (cached) | <5 ms | — |

> With the **live Groq** brain, end-to-end latency is dominated by Groq inference (typically sub-second for 8B routing / a few hundred ms–1s for 70B), which streams so the first spoken sentence starts within ~1s.

## How to load-test
The app exposes a stub mode (`SETU_TEST_MODE=true`) precisely so load tests never hit paid APIs. Point k6/Artillery at `/api/agent/chat` with a mix of scheme/document/grievance messages and ramp virtual users; the deterministic path scales with CPU and the in-memory store. Target: app-layer p95 < 800 ms, error rate < 1%.

## Notes
- RAG uses deterministic local embeddings for the in-memory index (query and corpus share one space) — reproducible and zero-latency. Jina/Google embeddings are used only for the optional Atlas ingest path.
- Corpus is parsed + embedded once per process and cached (`src/lib/corpus.ts`).
