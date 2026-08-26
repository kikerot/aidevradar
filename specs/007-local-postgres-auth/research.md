# Research: Local Postgres Auth

**Feature**: `007-local-postgres-auth`  
**Date**: 2026-08-26

## R1 — Session model

**Decision**: Server-side sessions in Postgres (`ops_sessions`) + opaque httpOnly cookie (`radar_ops_session`). Store only a **hash** of the random token. Short TTL (~12h) without remember-me; long TTL (~30d) with remember-me. Sign-out and password reset delete/invalidate sessions (reset at least clears reset tokens; prefer also revoke all sessions for that user on password change).

**Rationale**: Matches FR-006/FR-008; allows revocation; fits existing cookie patterns without Supabase.

**Alternatives considered**:
- Signed JWT only — harder to revoke on reset; rejected for private ops.
- Keep Supabase Auth — contradicts FR-001/FR-011.

## R2 — Password hashing

**Decision**: `bcryptjs` (cost factor ≥ 12) for hash/verify in Node. No native addon (safer on Alpine `web` image).

**Rationale**: Small operator set; pure JS; adequate for v1.

**Alternatives considered**:
- `argon2` native — better KDF but build friction on Alpine.
- PBKDF2 via Web Crypto — fine but less familiar ops tooling.

## R3 — Authorization vs `OPS_OPERATOR_EMAILS`

**Decision**: After cutover, **active** rows in `ops_users` with `role IN ('owner','operator')` authorize `/ops` and mutations. Retire `OPS_OPERATOR_EMAILS` (document removal). Optional short transition: if env still set, require email ∈ env **and** local user (fail closed if either empty incorrectly)—prefer hard cut once owner bootstrapped.

**Rationale**: Spec allows replacing allowlist; owner UI creates operators without redeploy.

**Alternatives considered**: Keep env allowlist forever — duplicates source of truth.

## R4 — First owner bootstrap

**Decision**: One-shot script `ai-development-radar/scripts/bootstrap-ops-owner.ts` (or root `scripts/`) reading `OPS_BOOTSTRAP_OWNER_EMAIL` + `OPS_BOOTSTRAP_OWNER_PASSWORD` (server-only). Creates owner if no owner exists; refuses if an owner already exists. Documented in `docs/ops/local-auth.md`. Not a public endpoint.

**Rationale**: Spec: first owner via secure runbook; then owner UI for peers.

**Alternatives considered**: SQL insert of pre-hashed password — error-prone; invite email — out of scope as primary path.

## R5 — Outbound mail for reset

**Decision**: Abstraction `lib/auth/mail.ts`:
- If `RESEND_API_KEY` (+ `MAIL_FROM`) → Resend HTTP API.
- Else if `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` → `nodemailer`.
- Else → reset request returns explicit “mail not configured” (FR-007 scenario 4).

Reset token: 32+ bytes random, store SHA-256 hash, TTL 1 hour, single-use. Link: `{NEXT_PUBLIC_SITE_URL}/auth/reset-password?token=...` (token only in query once; prefer POST body after landing).

**Rationale**: Spec requires email when configured; no silent fake success.

**Alternatives considered**: Log-only links in prod — rejected.

## R6 — Cutover from Supabase Auth

**Decision**:
1. Rewrite login / forgot / update-password / logout / `requireOperator` to local auth.
2. `/auth/sign-up` → `notFound()` or static unavailable page (no form).
3. `/protected` demo either removed or gated the same way / redirected to `/ops/tools`.
4. `proxy.ts` stop calling Supabase `updateSession` for auth refresh (locale middleware remains if separate).
5. Remove unused `@supabase/*` deps when no imports remain.
6. Do not migrate cloud users; bootstrap owner with `ensilvestre@gmail.com` (or chosen email) via script.

**Rationale**: FR-011 / FR-014; avoid dual systems.

## R7 — Rate limiting

**Decision**: Lightweight in-DB or in-memory per-IP + per-email counters on sign-in and reset request (e.g. lock 15 minutes after N failures). Prefer Postgres table `ops_auth_attempts` or reuse session store with simple columns—keep minimal for VPS single instance (in-memory Map OK for v1 single `web` replica; document limitation if multiple replicas later).

**Rationale**: Edge cases in spec; single web container today.

## R8 — UI language

**Decision**: Reuse existing i18n messages where practical; Spanish-first copy acceptable for ops-facing strings if messages already bilingual.

**Rationale**: Consistency with ops panel.
