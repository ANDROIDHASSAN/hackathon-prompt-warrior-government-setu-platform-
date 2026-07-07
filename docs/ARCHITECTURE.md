# Architecture

## Request lifecycle (voice path)

1. User triggers the mic (wake word / tap / Spacebar). The browser captures audio.
2. **STT** — Web Speech API in-browser, or MediaRecorder → `POST /api/voice/transcribe` → Groq Whisper → `{ text, language }`.
3. The transcript enters the **Supervisor** (`POST /api/agent/chat`).
4. The Supervisor classifies **language + intent** (Groq `llama-3.1-8b` when live, deterministic keyword classifier otherwise) and routes to **exactly one** specialist.
5. The specialist runs its **tools** (RAG / deterministic rules / store / vision) and returns a structured `AgentResult` with citations.
6. The **Guardian** validates: grounding → PII redaction → safety → injection defence → confidence gate. It may rewrite the result or set `needsHuman`.
7. The answer streams to the UI **and** to `POST /api/voice/speak` → ElevenLabs audio (or browser SpeechSynthesis fallback), spoken sentence-by-sentence.
8. The full turn is logged to the Agent Activity panel via the `trace` + `AgentLog`.

## The shared agent contract

Every agent returns `AgentResult` (`src/agents/types.ts`):

```ts
{ agent, answer, citations[], actions[], language, confidence, needsHuman, trace[] }
```

Zod-validated by the Guardian before display. This uniform shape powers the transparency panel and every unit test.

## Agents (`src/agents/`)

| Agent | Role | Key rule |
|---|---|---|
| **Supervisor** | detect language+intent, route to one specialist, assemble | never answers domain questions itself |
| **Yojana** | scheme discovery via RAG + eligibility | only mentions retrieved schemes; **eligibility is deterministic code** |
| **Document** | requirement checklists + DigiLocker (sandbox) | never invents a requirement |
| **Grievance** | file/track complaints, auto-route, vision severity | never asks the citizen to pick a category |
| **Language** | translate/transliterate | never adds content |
| **Guardian** | final gate | grounding · PII · safety · injection · confidence |

## Determinism where it matters

- **`src/lib/eligibility.ts`** — pure function over machine-readable scheme rules → `{ eligible, reasons, unknowns }`. The LLM explains; the rules decide.
- **`src/lib/routing.ts`** — keyword-first multilingual mapping of free speech → one of ~15 departments with a confidence score. Below 0.6 the agent asks one clarifying question.
- **`src/lib/vectorSearch.ts`** — RAG over the corpus using deterministic local embeddings (query and corpus share one embedding space), so search is reproducible and offline-capable.

## Data layer

- **Default:** in-memory store (`src/lib/store.ts`) seeded from `/data` — zero infra, deterministic for tests, resets on restart.
- **Optional:** MongoDB Atlas (`src/models/`, `src/lib/db.ts`) + Atlas Vector Search. `scripts/ingest.ts` embeds and upserts the corpus; `scripts/seed.ts` seeds demo complaints.
- **Rate limiting:** in-memory sliding window (`src/lib/ratelimit.ts`), Upstash Redis when configured.

## Graceful degradation

Every provider has a fallback so a missing/failed key never crashes the app: ElevenLabs → SpeechSynthesis; Groq absent → deterministic classifier + templated grounded answers; Mongo absent → in-memory; DigiLocker absent → labelled sandbox mock.
