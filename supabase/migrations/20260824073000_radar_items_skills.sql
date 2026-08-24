alter table public.radar_items
  add column if not exists external_id text,
  add column if not exists installs bigint,
  add column if not exists install_url text,
  add column if not exists source_type text,
  add column if not exists is_duplicate boolean default false;

alter table public.radar_metrics
  add column if not exists installs bigint;

comment on column public.radar_items.external_id is
  'ID estable de la fuente. En skills.sh: {source}/{slug}, p.ej. vercel-labs/skills/find-skills.';
comment on column public.radar_items.installs is
  'Instalaciones totales actuales (skills.sh).';
comment on column public.radar_items.install_url is
  'URL para instalar la skill (npx skills add ...).';
comment on column public.radar_items.source_type is
  'Tipo de origen en skills.sh: github | well-known.';
comment on column public.radar_items.is_duplicate is
  'true si skills.sh marca la skill como fork/copia.';
comment on column public.radar_metrics.installs is
  'Instalaciones en esa fecha. Null en fotos de repos.';

-- UNIQUE completo (no parcial): PostgREST on_conflict=source,external_id lo exige.
-- En PostgreSQL NULL es distinto de NULL, así que los repos GitHub sin external_id no chocan.
create unique index if not exists radar_items_source_external_id_unique
  on public.radar_items (source, external_id)
  where external_id is not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'radar_items_source_external_id_key'
      and conrelid = 'public.radar_items'::regclass
  ) then
    alter table public.radar_items
      add constraint radar_items_source_external_id_key unique (source, external_id);
  end if;
end $$;

create or replace view public.skill_growth as
select
  rm.item_id,
  rm.metric_date,
  rm.installs,
  ri.name,
  ri.url,
  ri.external_id,
  ri.first_seen,
  lag(rm.installs) over (
    partition by rm.item_id
    order by rm.metric_date
  ) as previous_installs,
  rm.installs - lag(rm.installs) over (
    partition by rm.item_id
    order by rm.metric_date
  ) as installs_gained,
  round(
    (
      (
        rm.installs - lag(rm.installs) over (
          partition by rm.item_id
          order by rm.metric_date
        )
      )::numeric
      / nullif(
        lag(rm.installs) over (
          partition by rm.item_id
          order by rm.metric_date
        ),
        0
      )
    ) * 100,
    2
  ) as growth_percentage
from public.radar_metrics as rm
join public.radar_items as ri
  on ri.id = rm.item_id
where ri.type = 'skill';

comment on view public.skill_growth is
  'Crecimiento diario de skills por installs (lag). Sin LLM.';

grant select on table public.skill_growth to service_role;
