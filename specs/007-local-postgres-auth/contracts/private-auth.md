# Contract: Private auth (Server Actions / pages)

**Feature**: `007-local-postgres-auth`  
**Surface**: Next.js App Router — Server Actions + cookie session. Not a public REST API.

## Cookie

| Name | Flags | Value |
|------|--------|--------|
| `radar_ops_session` | `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/` | Opaque random token (unhashed) |

Max-Age / Expires aligned with session `expires_at`.

## Actions (names indicative)

### `signIn({ email, password, rememberMe })`

- **AuthZ**: public
- **Success**: set cookie; redirect to `next` or `/ops/tools`
- **Failure**: generic error (no email enumeration)

### `signOut()`

- **AuthZ**: any session (or no-op)
- Delete session row; clear cookie

### `requestPasswordReset({ email })`

- **AuthZ**: public
- Always generic success copy if mail configured and lookup done; if mail **not** configured → explicit failure
- Creates `ops_password_resets` only when user exists + active

### `completePasswordReset({ token, password })`

- **AuthZ**: public with valid unused token
- Updates hash; marks reset used; revokes sessions

### `createOperator({ email, password })` (owner UI)

- **AuthZ**: signed-in **owner** only
- Inserts `role=operator`, `active=true`
- Duplicate email → hard error

## Gate

### `requireOperator()` / layout

- Resolve cookie → session → active user with role owner|operator
- Else redirect `/auth/login?next=...`
- Inactive or missing → deny

### `requireOwner()`

- Same as operator plus `role === 'owner'`
- Else 403 / redirect

## Pages

| Path | Behavior |
|------|----------|
| `/auth/login` | Local login form |
| `/auth/forgot-password` | Request reset |
| `/auth/reset-password` | Set new password from token |
| `/auth/sign-up` | Disabled (404 or unavailable; no registration) |
| `/ops/users` | Owner-only create list (minimal) |
| `/ops/*` | Operator session required |

## Env (server-only)

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres |
| `OPS_SESSION_SECRET` | Optional pepper for token hashing (or rely on raw entropy + SHA-256 alone; prefer secret in HMAC if implemented) |
| `OPS_BOOTSTRAP_OWNER_EMAIL` / `OPS_BOOTSTRAP_OWNER_PASSWORD` | Bootstrap script only |
| `MAIL_FROM` | From address |
| `RESEND_API_KEY` | Resend path |
| `SMTP_*` | SMTP path |
| `NEXT_PUBLIC_SITE_URL` | Absolute links in reset email only |

Remove from ops auth path: `NEXT_PUBLIC_SUPABASE_*` (may remain unused until package cleanup).
