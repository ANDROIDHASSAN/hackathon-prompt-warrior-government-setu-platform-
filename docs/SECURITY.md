# Security

## Input & API
- **Zod validation on every route and every agent tool input** (`src/lib/http.ts` `guardPost`). Unknown JSON is rejected.
- **Rate limiting** per IP + route tag, stricter on voice/agent routes (agent 20/min, complaint filing 10/min) so one user can't exhaust provider quotas. Upstash Redis when configured, in-memory otherwise.
- **Upload limits** on audio (8 MB) with content-type checks.
- **Structured error responses** — provider errors are never surfaced raw.

## AuthN / AuthZ
- **Signed-cookie sessions** (`src/lib/auth.ts`): HMAC-SHA256 over `{role, sub, iat}`, `httpOnly`, `SameSite=Lax`, `Secure` in production. Verified with a timing-safe compare.
- **RBAC:** every `/api/admin/*` route calls `requireAdmin(req)` server-side. Admin defaults to **closed** if verification fails.
- (Auth.js / Google OTP can layer on top; the demo login stands in for it.)

## Secrets & data (DPDP Act 2023 posture)
- All keys live only in server-side env vars; none are imported into client components. `.env` is git-ignored; only `.env.example` is shared.
- **PII minimisation:** `src/lib/pii.ts` redacts Aadhaar (12-digit), Indian phone, and email **before any complaint text is persisted or logged**, and one-way SHA-256 hashes phone numbers. The structured logger (`src/lib/errors.ts`) scrubs string fields as a backstop.
- **The citizen profile stays on-device** (localStorage), attached to requests only for eligibility — minimising server-side PII by design.
- No PII in logs, error messages, or the Agent Activity trace.

## LLM-specific
- **Prompt-injection defence:** user text is always treated as data. The Guardian's `detectInjection` flags override attempts ("ignore previous instructions", "you are now…") and the system never complies.
- **Output guardrails:** the Guardian enforces grounding (uncited factual claims are downgraded + `needsHuman`) and blocks harmful-instruction requests before display.
- **Self-harm / emergency:** detected and met with empathy + the KIRAN helpline (1800-599-0019); never method information.
- **Tool-call safety:** tools never execute arbitrary code; the model can never see or return env secrets.

## Headers & hardening (`next.config.mjs`)
- `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (mic + geolocation only on the app origin), HSTS.
- The cron escalation route (`/api/cron/escalate`) is protected by `CRON_SECRET` (Bearer) and closed in production without it.

## Covered by tests
`tests/unit/guardian.test.ts` and `tests/unit/pii.test.ts` assert injection handling, uncited-claim downgrade, PII redaction, self-harm intervention, and irreversible hashing. `tests/e2e/flows.spec.ts` asserts admin RBAC returns 403 without a session.
