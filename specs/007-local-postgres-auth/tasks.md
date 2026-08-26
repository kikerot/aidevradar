---
description: "Task list for Local Postgres Auth implementation"
---

# Tasks: Local Postgres Auth (Private Access)

**Input**: Design documents from `/specs/007-local-postgres-auth/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Unit tests for password hash/verify, session token hash, reset token single-use/expiry helpers (per plan). Full UI/e2e via [quickstart.md](./quickstart.md).

**Organization**: Setup → Foundational (schema + auth libs + bootstrap) → US1–US5 → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]`…`[US5]` on story phases only
- Every task includes an exact file path

## Path Conventions

Next app `ai-development-radar/`, migrations `supabase/migrations/`, docs `docs/ops/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold auth module paths, deps, and env docs

- [X] T001 Create directories `ai-development-radar/lib/auth/` and `ai-development-radar/app/ops/users/`
- [X] T002 Add `bcryptjs` (+ `@types/bcryptjs`) and `nodemailer` (+ `@types/nodemailer`) to `ai-development-radar/package.json`
- [X] T003 [P] Document auth env vars (`OPS_BOOTSTRAP_OWNER_*`, `MAIL_*` / `SMTP_*` / `RESEND_API_KEY`, session cookie notes) in `ai-development-radar/.env.example` and root `.env.example`; mark `OPS_OPERATOR_EMAILS` as deprecated after cutover
- [X] T004 [P] Extend `npm test` glob to include `lib/auth/*.test.ts` in `ai-development-radar/package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, password/session/mail helpers, bootstrap owner, rewrite `requireOperator` off Supabase. **No story UI until this checkpoint.**

**⚠️ CRITICAL**: User story work must not start before this phase is complete

### Tests (write first; they MUST fail)

- [X] T005 [P] Add failing password hash/verify tests in `ai-development-radar/lib/auth/password.test.ts`
- [X] T006 [P] Add failing session token hash / expiry helper tests in `ai-development-radar/lib/auth/session.test.ts`
- [X] T007 [P] Add failing reset token single-use/expiry helper tests in `ai-development-radar/lib/auth/reset.test.ts`

### Implementation (make T005–T007 pass + schema)

- [X] T008 Create migration `supabase/migrations/20260826180000_ops_auth.sql` for `ops_users`, `ops_sessions`, `ops_password_resets` per [data-model.md](./data-model.md)
- [X] T009 [P] Implement password helpers in `ai-development-radar/lib/auth/password.ts`
- [X] T010 [P] Implement session create/lookup/revoke + cookie name constants in `ai-development-radar/lib/auth/session.ts`
- [X] T011 [P] Implement reset token create/consume helpers in `ai-development-radar/lib/auth/reset.ts`
- [X] T012 Implement mail abstraction (Resend HTTP and/or SMTP via nodemailer; explicit fail if unset) in `ai-development-radar/lib/auth/mail.ts`
- [X] T013 Implement `ai-development-radar/scripts/bootstrap-ops-owner.ts` (create first owner only; refuse if owner exists)
- [X] T014 Rewrite `requireOperator` / `requireOperatorOrRedirect` to use local session + active owner|operator in `ai-development-radar/lib/ops/require-operator.ts` (stop Supabase claims / `OPS_OPERATOR_EMAILS` gate)
- [X] T015 [P] Add `requireOwner()` in `ai-development-radar/lib/ops/require-operator.ts` (or `lib/auth/require-owner.ts`) for owner-only routes

**Checkpoint**: Migration applies; bootstrap creates owner; unit tests T005–T007 pass; ops layout still redirects without session

---

## Phase 3: User Story 1 - Sign in with local credentials (Priority: P1) 🎯 MVP

**Goal**: Email/password sign-in sets session cookie; sign-out clears it; ops opens only for active operators; generic errors.

**Independent Test**: Bootstrapped owner signs in → `/ops/tools` works; wrong password fails generically; signed-out `/ops/tools` redirects to login.

### Implementation for User Story 1

- [X] T016 [US1] Implement Server Actions `signIn` / `signOut` in `ai-development-radar/lib/auth/actions.ts` per [contracts/private-auth.md](./contracts/private-auth.md)
- [X] T017 [US1] Rewrite `ai-development-radar/components/login-form.tsx` to call local `signIn` (email, password; optional remember later) and redirect to `/ops/tools` or `next`
- [X] T018 [US1] Ensure `ai-development-radar/app/auth/login/page.tsx` uses local login form (no Supabase)
- [X] T019 [US1] Wire logout control used from ops/header to local `signOut` in `ai-development-radar/components/logout-button.tsx` (or ops-specific logout)
- [X] T020 [US1] Verify `ai-development-radar/app/ops/layout.tsx` gates via rewritten `requireOperatorOrRedirect`

**Checkpoint**: Local login MVP demoable without Supabase Auth

---

## Phase 4: User Story 2 - Remember me / lasting private session (Priority: P1)

**Goal**: Remember-me extends session TTL (~30d vs ~12h); expiry/sign-out clears access.

**Independent Test**: Sign in with remember checked → cookie/session lasts longer; without it, short TTL; expired session treated as signed out.

### Implementation for User Story 2

- [X] T021 [US2] Extend `signIn` + session create in `ai-development-radar/lib/auth/session.ts` / `actions.ts` for `rememberMe` TTL constants
- [X] T022 [US2] Add remember-me checkbox to `ai-development-radar/components/login-form.tsx`
- [X] T023 [US2] Set cookie Max-Age/Expires to match session `expires_at` in `ai-development-radar/lib/auth/session.ts` (Secure in production)

**Checkpoint**: Remember-me behavior matches quickstart §2

---

## Phase 5: User Story 3 - Forgot password with email reset (Priority: P1)

**Goal**: Request reset → email with time-limited link → set new password; unknown emails generic; mail unset → explicit error; revoke sessions on success.

**Independent Test**: Reset with mail configured end-to-end; reused/expired token fails; missing mail config fails clearly.

### Implementation for User Story 3

- [X] T024 [US3] Implement `requestPasswordReset` / `completePasswordReset` in `ai-development-radar/lib/auth/actions.ts`
- [X] T025 [US3] Rewrite `ai-development-radar/components/forgot-password-form.tsx` for local reset request
- [X] T026 [P] [US3] Add reset completion UI in `ai-development-radar/components/update-password-form.tsx` (or new `reset-password-form.tsx`) and page `ai-development-radar/app/auth/reset-password/page.tsx`
- [X] T027 [US3] On successful reset: mark token used, revoke user sessions in `ai-development-radar/lib/auth/reset.ts` / `session.ts`
- [X] T028 [US3] Ensure forgot-password page does not call Supabase in `ai-development-radar/app/auth/forgot-password/page.tsx`

**Checkpoint**: Reset flow works per quickstart §4–5

---

## Phase 6: User Story 4 - Owner creates additional operators (Priority: P2)

**Goal**: Owner-only minimal UI to create operators; non-owners denied; first owner only via bootstrap.

**Independent Test**: Owner creates operator → that account signs into `/ops/tools`; operator cannot open create-user UI.

### Implementation for User Story 4

- [X] T029 [US4] Implement `createOperator` Server Action (owner-only) in `ai-development-radar/lib/auth/actions.ts`
- [X] T030 [P] [US4] Build minimal users manager UI in `ai-development-radar/components/radar/ops/users-manager.tsx`
- [X] T031 [US4] Add owner-gated page `ai-development-radar/app/ops/users/page.tsx` using `requireOwner()`
- [X] T032 [US4] Link to `/ops/users` from ops shell for owners only in `ai-development-radar/app/ops/layout.tsx` (or tools list header)

**Checkpoint**: Peer operators creatable without redeploy

---

## Phase 7: User Story 5 - Cut over off external auth (Priority: P2)

**Goal**: Disable public sign-up; remove Supabase from auth/ops path; public catalog stays anonymous; document cutover.

**Independent Test**: `/auth/sign-up` unavailable; ops works with Supabase env unused; `/` and `/tools` 200 without login.

### Implementation for User Story 5

- [X] T033 [US5] Disable public registration in `ai-development-radar/app/auth/sign-up/page.tsx` (404 or unavailable; no form / no Supabase)
- [X] T034 [US5] Stop Supabase session refresh for auth in `ai-development-radar/lib/supabase/proxy.ts` and/or `ai-development-radar/proxy.ts` while keeping locale behavior
- [X] T035 [US5] Retarget or simplify `ai-development-radar/app/protected/page.tsx` and `ai-development-radar/components/auth-button.tsx` so they do not depend on Supabase Auth (redirect to `/ops/tools` or remove demo)
- [X] T036 [US5] Remove dead Supabase auth imports from auth components; delete `@supabase/ssr` / `@supabase/supabase-js` from `ai-development-radar/package.json` if unused
- [X] T037 [US5] Remove `OPS_OPERATOR_EMAILS` usage from runtime docs/code paths; update `docs/ops/tools-panel.md` to point at local auth
- [X] T038 [P] [US5] Write runbook `docs/ops/local-auth.md` (bootstrap, mail, cutover checklist per [contracts/supabase-cutover.md](./contracts/supabase-cutover.md))

**Checkpoint**: Cutover criteria in contract satisfied

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Docs, validation, graph freshness

- [X] T039 [P] Add light rate-limit / attempt throttle for sign-in and reset in `ai-development-radar/lib/auth/rate-limit.ts` (in-memory OK for single web replica)
- [X] T040 [P] i18n strings for login/forgot/reset/ops users in `ai-development-radar/lib/i18n/messages.ts` if forms still hardcode English
- [X] T041 Run manual checklist in `specs/007-local-postgres-auth/quickstart.md` (local or staging)
- [X] T042 Confirm `npm test` and `npm run typecheck` pass in `ai-development-radar/`
- [X] T043 [P] After code changes, run `graphify update .` from repo root

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup** → no deps
- **Phase 2 Foundational** → after Setup; **blocks all stories**
- **US1 (Phase 3)** → after Foundational — **MVP**
- **US2 (Phase 4)** → after US1 sign-in action exists
- **US3 (Phase 5)** → after Foundational (mail + reset helpers); can follow US1
- **US4 (Phase 6)** → after US1 (owner can sign in)
- **US5 (Phase 7)** → after US1–US3 ideally; finalize cutover
- **Polish** → after desired stories

### User Story Dependencies

| Story | Depends on | Independently testable? |
|-------|------------|-------------------------|
| US1 Sign-in | Foundation + bootstrap | Yes |
| US2 Remember me | US1 sign-in | Yes (TTL difference) |
| US3 Reset | Foundation + mail | Yes |
| US4 Owner create | US1 | Yes |
| US5 Cutover | US1 (+ preferably US3/US4) | Yes (spot-checks) |

### Parallel Opportunities

- T003/T004; T005–T007; T009–T011
- T026 parallel with T025 once actions exist
- T030 parallel with T029 wiring
- T038/T039/T040/T043 in polish

---

## Parallel Example: Foundational helpers

```text
T005 password.test.ts
T006 session.test.ts
T007 reset.test.ts
# then
T009 password.ts
T010 session.ts
T011 reset.ts
```

## Parallel Example: User Story 3

```text
T025 forgot-password-form.tsx
T026 reset-password page + form
# after T024 actions
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Phase 1 + Phase 2 (migration, bootstrap, requireOperator)
2. Phase 3 (US1) — local login + ops gate
3. **STOP** — validate with bootstrapped owner
4. Demo private access without Supabase

### Incremental Delivery

1. US1 → login
2. US2 → remember me
3. US3 → email reset
4. US4 → owner creates operators
5. US5 → cutover + disable sign-up
6. Polish + quickstart

### Suggested MVP scope

**Phases 1–3 (T001–T020)** — enough to enter `/ops` with local Postgres credentials.

---

## Notes

- Fail closed if no active operators / no session
- Never log plaintext passwords or raw reset tokens
- Generic auth error copy (no email enumeration)
- Do not keep dual Supabase + local auth after US5
