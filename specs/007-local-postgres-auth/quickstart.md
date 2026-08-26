# Quickstart: Local Postgres Auth

Validate private login against the app Postgres without Supabase Auth.

## Prerequisites

- Postgres with migration `ops_users` / `ops_sessions` / `ops_password_resets` applied
- Next app `DATABASE_URL` pointing at that DB
- Mail: either Resend **or** SMTP vars (for reset story); optional for login-only smoke
- Do **not** rely on `NEXT_PUBLIC_SUPABASE_*` for this checklist

## 1. Bootstrap owner

```bash
cd ai-development-radar
# set OPS_BOOTSTRAP_OWNER_EMAIL / OPS_BOOTSTRAP_OWNER_PASSWORD in env
npx tsx --env-file=../.env scripts/bootstrap-ops-owner.ts
```

**Expect**: one `owner` row; second run refuses.

## 2. Sign in

1. Open `/auth/login`.
2. Sign in as owner (with and without remember me).
3. **Expect**: `/ops/tools` loads; cookie `radar_ops_session` set.

## 3. Deny anonymous

1. Sign out / clear cookie.
2. Open `/ops/tools`.
3. **Expect**: redirect to login; no mutation UI.

## 4. Password reset (mail configured)

1. `/auth/forgot-password` with owner email.
2. Open link from mailbox → set new password.
3. **Expect**: old password fails; new works; old reset link fails if reused.

## 5. Mail not configured

1. Unset mail env; request reset.
2. **Expect**: clear error that email cannot be sent (not a fake “check your inbox” success).

## 6. Owner creates operator

1. As owner, open `/ops/users` (or equivalent).
2. Create operator email + password.
3. Sign out; sign in as operator → `/ops/tools` OK.
4. As operator, open create-user UI → **Expect**: denied.

## 7. Public sign-up disabled

1. Open `/auth/sign-up`.
2. **Expect**: 404 or unavailable; no account created.

## 8. Cutover spot-check

1. Ensure Supabase Auth keys unused/removed from runtime path.
2. Public `/` and `/tools` still 200 without login.
3. Ops still requires local session.

## Automated

```bash
cd ai-development-radar
npm test
npm run typecheck
```

## References

- [private-auth.md](./contracts/private-auth.md)
- [supabase-cutover.md](./contracts/supabase-cutover.md)
- [data-model.md](./data-model.md)
- [spec.md](./spec.md)
