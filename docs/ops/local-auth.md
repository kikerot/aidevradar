# Local Postgres Auth (Ops)

Private operator access for `/ops/*` uses credentials and sessions in the app Postgres — not Supabase Auth.

## Schema

Migration: `supabase/migrations/20260826180000_ops_auth.sql`

- `ops_users` — owner | operator
- `ops_sessions` — hashed cookie tokens
- `ops_password_resets` — single-use reset tokens

## Env (Next `web`)

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres (required) |
| `OPS_SESSION_SECRET` | Optional pepper for token hashes |
| `OPS_BOOTSTRAP_OWNER_EMAIL` / `OPS_BOOTSTRAP_OWNER_PASSWORD` | One-shot first owner (script only) |
| `MAIL_FROM` + `RESEND_API_KEY` **or** `SMTP_HOST`/`SMTP_PORT` (+ optional `SMTP_USER`/`SMTP_PASS`) | Password reset email |
| `NEXT_PUBLIC_SITE_URL` | Absolute links in reset emails |

Cookie: `radar_ops_session` (httpOnly, Secure in production). TTL ~12h default, ~30d with “Recordarme”.

Deprecated: `OPS_OPERATOR_EMAILS` and Supabase Auth keys are **not** used for ops.

## Bootstrap first owner

```bash
cd ai-development-radar
# set OPS_BOOTSTRAP_OWNER_EMAIL / OPS_BOOTSTRAP_OWNER_PASSWORD in env
npx tsx --env-file=../.env scripts/bootstrap-ops-owner.ts
```

Refuses if an owner already exists. Additional operators: signed-in owner → `/ops/users`.

## Cutover checklist

1. Apply migration to Postgres.
2. Configure mail (or accept that reset will error clearly until set).
3. Bootstrap owner; sign in at `/auth/login` → `/ops/tools`.
4. Remove `OPS_OPERATOR_EMAILS` / unused Supabase Auth env from the host.
5. Confirm `/auth/sign-up` is 404; public `/` and `/tools` work without login.

See also [tools-panel.md](./tools-panel.md) and `specs/007-local-postgres-auth/contracts/supabase-cutover.md`.
