# Contract: Cutover from Supabase Auth

**Feature**: `007-local-postgres-auth`

## Before

- Login/forgot/sign-up via `@supabase/ssr`
- `requireOperator()` uses `supabase.auth.getClaims()` + `OPS_OPERATOR_EMAILS`

## After (done when)

1. Sign-in works with only Postgres + local cookie (Supabase Auth env unset/unused).
2. Ops layout does not import Supabase clients.
3. `/auth/sign-up` does not create accounts.
4. Password reset does not call Supabase recovery APIs.
5. Docs instruct bootstrap owner + mail config; `OPS_OPERATOR_EMAILS` removed from required ops setup.

## Explicit non-goals

- Migrating rows from Supabase `auth.users`
- Running local GoTrue / Supabase Auth container
