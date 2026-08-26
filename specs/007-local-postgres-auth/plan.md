# Implementation Plan: Local Postgres Auth (Private Access)

**Branch**: `007-local-postgres-auth` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-local-postgres-auth/spec.md`

**Note**: Git branch may remain `main` locally; Spec Kit feature id is `007-local-postgres-auth`.

## Summary

Replace Supabase Auth for private operator access with **credentials + sessions in the app’s Postgres**. Operators sign in / out, use **remember me**, and reset passwords via **email**. The first **owner** is bootstrapped by runbook; additional operators are created in a small private UI. Public catalog stays anonymous; public sign-up is disabled/hidden. `requireOperator()` reads the local session instead of Supabase claims; `OPS_OPERATOR_EMAILS` is retired after cutover in favor of active `ops_users` rows.

## Technical Context

**Language/Version**: TypeScript 5 / Next.js App Router (`ai-development-radar`); PostgreSQL on VPS/local stack.

**Primary Dependencies**: Existing `postgres` + Server Actions. **New**: password hasher (`bcryptjs` — pure JS, Alpine-friendly), outbound mail (`nodemailer` for SMTP and/or Resend HTTP). Remove auth usage of `@supabase/ssr` / `@supabase/supabase-js` from login, ops gate, and protected demo routes (packages may be deleted once unused).

**Storage**: New tables `ops_users`, `ops_sessions`, `ops_password_resets` in the same DB as radar data (`DATABASE_URL`). No cloud Auth user store.

**Testing**: `npm test` — hash/verify helpers, session cookie parse, reset token single-use/expiry, role gates (owner vs operator). Manual quickstart for login / remember / reset / owner create.

**Target Platform**: Same VPS (`web` + Postgres). Site `https://aidevradar.com`.

**Project Type**: Private auth for existing ops UI over shared Postgres.

**Performance Goals**: Sign-in and session check add negligible latency vs ops DB queries (sub-100ms hash verify on warm instance for single operator login).

**Constraints**: Fail closed with empty user store. No plaintext passwords. Generic auth errors. Secrets never `NEXT_PUBLIC_*`. Public `/auth/sign-up` disabled (404 or unavailable). No dual auth long-term.

**Scale/Scope**: Handful of operators; not a consumer identity platform.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates (spec + Radar conventions):

| Gate | Status |
|------|--------|
| Private ops only; public catalog anonymous | Pass |
| No third-party auth for private sessions after cutover | Pass |
| Passwords not stored/logged in recoverable form | Pass |
| Secrets server-only | Pass |
| Reuse existing Next + Postgres; no new admin SaaS | Pass |
| Spec clarifications (owner UI create; sign-up disabled) honored | Pass |

**Post-design re-check**: Data model + contracts stay private-operator scoped; mail is optional with explicit failure; bootstrap is runbook-only for first owner.

## Project Structure

### Documentation (this feature)

```text
specs/007-local-postgres-auth/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── checklists/requirements.md
```

### Source Code (repository root)

```text
ai-development-radar/
  app/auth/login/                 # local login (remember me)
  app/auth/forgot-password/       # request reset
  app/auth/reset-password/        # complete reset (token)
  app/auth/sign-up/               # disabled / unavailable (FR-014)
  app/ops/layout.tsx              # requireOperator via local session
  app/ops/users/page.tsx          # owner-only create operators (minimal)
  components/radar/ops/           # optional users-manager UI
  components/login-form.tsx       # rewrite off Supabase
  lib/auth/                       # passwords, sessions, mail, bootstrap helpers
  lib/ops/require-operator.ts     # session → active operator/owner
  scripts/bootstrap-ops-owner.ts  # one-shot first owner
  .env.example                    # session secret, mail, bootstrap vars

supabase/migrations/YYYYMMDDHHMMSS_ops_auth.sql

docs/ops/local-auth.md            # runbook: bootstrap, mail, cutover
```

**Structure Decision**: Keep auth inside the Next monolith; store identity in shared Postgres; do not run GoTrue/Supabase Auth locally.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| Dedicated session + reset tables | Spec requires remember-me, logout, reset, revocation | JWT-only without server store cannot invalidate on password reset cleanly |
| Owner role + users UI | Spec Q1=C | Env-only allowlist cannot create peers without redeploy |
| Mail abstraction (SMTP/Resend) | Spec requires email reset | “Display reset link in logs only” fails production SC-003 |
