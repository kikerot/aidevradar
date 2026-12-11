-- Votación anónima de recursos "Siempre a mano".
-- Un voto por recurso y por IP (hash de la IP, no se guarda la IP en claro).

alter table public.design_resources
  add column if not exists votes integer not null default 0;

comment on column public.design_resources.votes is
  'Contador de votos. Se incrementa atómicamente desde /api/resources/vote (uno por IP y recurso).';

create table if not exists public.design_resource_votes (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.design_resources (id) on delete cascade,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  constraint design_resource_votes_resource_ip_unique unique (resource_id, ip_hash)
);

comment on table public.design_resource_votes is
  'Dedup de votos: (resource_id, ip_hash) único. ip_hash = sha256(salt + ip).';

create index if not exists design_resource_votes_resource_idx
  on public.design_resource_votes (resource_id);

alter table public.design_resource_votes enable row level security;

revoke all on table public.design_resource_votes from anon, authenticated;
grant select, insert, update, delete on table public.design_resource_votes to service_role;
