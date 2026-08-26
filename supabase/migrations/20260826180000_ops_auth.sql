-- Private operator auth (local Postgres; no Supabase Auth)
create extension if not exists pgcrypto;

create table if not exists public.ops_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  role text not null check (role in ('owner', 'operator')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  password_changed_at timestamptz not null default now(),
  constraint ops_users_email_lower_chk check (email = lower(email))
);

create unique index if not exists ops_users_email_uidx on public.ops_users (email);

create table if not exists public.ops_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ops_users (id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  remember_me boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create unique index if not exists ops_sessions_token_hash_uidx on public.ops_sessions (token_hash);
create index if not exists ops_sessions_user_id_idx on public.ops_sessions (user_id);
create index if not exists ops_sessions_expires_at_idx on public.ops_sessions (expires_at);

create table if not exists public.ops_password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ops_users (id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists ops_password_resets_token_hash_uidx on public.ops_password_resets (token_hash);
create index if not exists ops_password_resets_user_id_idx on public.ops_password_resets (user_id);

comment on table public.ops_users is 'Private operator accounts for /ops (local auth)';
comment on table public.ops_sessions is 'HttpOnly cookie sessions; store token hash only';
comment on table public.ops_password_resets is 'Single-use password reset tokens (hashed)';
