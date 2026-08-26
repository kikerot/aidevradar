# Data Model: Local Postgres Auth

**Feature**: `007-local-postgres-auth`  
**Date**: 2026-08-26

## Entities

### `ops_users`

| Field | Type | Notes |
|-------|------|--------|
| `id` | uuid PK | |
| `email` | citext or text unique | Lowercased on write; stable identifier |
| `password_hash` | text | bcrypt; never select to client |
| `role` | text | `owner` \| `operator` |
| `active` | boolean | default true; inactive cannot sign in or use ops |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |
| `password_changed_at` | timestamptz | |

**Rules**:
- At most one bootstrap creates the first `owner`; script refuses if any `owner` exists.
- Only `owner` may insert new users via app UI.
- Ops access: `active = true` AND `role IN ('owner','operator')`.

### `ops_sessions`

| Field | Type | Notes |
|-------|------|--------|
| `id` | uuid PK | |
| `user_id` | uuid FK → ops_users | ON DELETE CASCADE |
| `token_hash` | text unique | SHA-256 of cookie secret |
| `expires_at` | timestamptz | |
| `remember_me` | boolean | |
| `created_at` | timestamptz | |
| `last_seen_at` | timestamptz | optional |

**Rules**:
- Cookie carries raw token; DB stores hash only.
- Expired rows ignored; cleanup job optional (delete on read miss / periodic).

### `ops_password_resets`

| Field | Type | Notes |
|-------|------|--------|
| `id` | uuid PK | |
| `user_id` | uuid FK → ops_users | |
| `token_hash` | text unique | |
| `expires_at` | timestamptz | ~1h |
| `used_at` | timestamptz null | set on successful reset |
| `created_at` | timestamptz | |

**Rules**:
- Single-use; reject if `used_at` set or expired.
- On successful password change: mark used; invalidate outstanding resets for user; revoke sessions for user.

## Relationships

```text
ops_users 1──* ops_sessions
ops_users 1──* ops_password_resets
```

## State transitions

### User

```text
bootstrap → owner (active)
owner creates → operator (active)
owner/operator → active=false (disabled; cannot sign in)
```

### Session

```text
sign-in → active until expires_at or sign-out or password change
```

### Reset

```text
request → pending → used | expired
```

## Validation

- Email: valid format, unique, max length ~320.
- Password: min length ≥ 10 (document in UI); reject empty.
- Role: only `owner` | `operator`.

## Migration notes

- New migration file under `supabase/migrations/`.
- No dependency on Supabase Auth schema (`auth.users`).
- Grant usage to app DB role `radar` (same as existing tables).
