-- AiDevRadar connects server-side as the postgres role via DATABASE_URL.
-- The browser never uses the Supabase Data API, so anon/authenticated must not
-- be able to read or write application tables (especially ops_users/ops_sessions).
--
-- Revoke Data API access, enable RLS as defence in depth, and make views honor
-- the RLS of their underlying tables.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
  loop
    execute format('alter table public.%I enable row level security', r.relname);
  end loop;
end
$$;

do $$
declare
  r record;
begin
  for r in
    select viewname
    from pg_views
    where schemaname = 'public'
  loop
    execute format('alter view public.%I set (security_invoker = true)', r.viewname);
  end loop;
end
$$;

-- Keep server-side tooling and tests working with the service role.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;
