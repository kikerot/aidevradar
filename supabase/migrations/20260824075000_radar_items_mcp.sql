alter table public.radar_items
  drop constraint if exists radar_items_url_unique;

alter table public.radar_items
  alter column url drop not null;

comment on column public.radar_items.url is
  'URL canónica cuando existe. Ya no es única: varios MCP pueden compartir repo.';

create unique index if not exists radar_items_source_external_id_unique
  on public.radar_items (source, external_id)
  where external_id is not null;

update public.radar_items
set external_id = substring(url from 'github\.com/([^/#?]+/[^/#?]+)')
where source = 'github'
  and external_id is null
  and url ~ 'github\.com/';

alter table public.radar_items
  add column if not exists version text,
  add column if not exists repository_url text,
  add column if not exists website_url text,
  add column if not exists package_registry text,
  add column if not exists transport_type text,
  add column if not exists published_at timestamptz,
  add column if not exists source_updated_at timestamptz,
  add column if not exists registry_status text,
  add column if not exists is_remote boolean,
  add column if not exists raw_data jsonb,
  add column if not exists requires_credentials boolean,
  add column if not exists installation_difficulty integer;

comment on column public.radar_items.external_id is
  'ID estable por fuente. GitHub: owner/repo. Skills: source/slug. MCP: server.name.';
comment on column public.radar_items.version is
  'Versión latest del MCP Registry.';
comment on column public.radar_items.repository_url is
  'Repo de origen del MCP, si el Registry lo declara.';
comment on column public.radar_items.raw_data is
  'JSON crudo del Registry. El estándar MCP sigue cambiando.';
comment on column public.radar_items.requires_credentials is
  'Si el servidor declara headers secretos o requeridos.';
comment on column public.radar_items.installation_difficulty is
  '1 fácil … 5 compleja. Lo rellena el LLM más adelante.';

create or replace view public.mcp_growth as
select
  rm.item_id,
  rm.metric_date,
  rm.stars,
  rm.forks,
  ri.name,
  ri.url,
  ri.external_id,
  ri.repository_url,
  ri.first_seen,
  lag(rm.stars) over (
    partition by rm.item_id
    order by rm.metric_date
  ) as previous_stars,
  rm.stars - lag(rm.stars) over (
    partition by rm.item_id
    order by rm.metric_date
  ) as stars_gained,
  round(
    (
      (
        rm.stars - lag(rm.stars) over (
          partition by rm.item_id
          order by rm.metric_date
        )
      )::numeric
      / nullif(
        lag(rm.stars) over (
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
where ri.type = 'mcp';

comment on view public.mcp_growth is
  'Crecimiento diario de MCP por stars de GitHub (lag). Varios MCP pueden compartir repo.';

create or replace view public.mcp_trending as
with latest as (
  select
    g.item_id,
    g.metric_date,
    g.stars,
    g.stars_gained,
    g.growth_percentage,
    ri.name,
    ri.url,
    ri.external_id,
    ri.repository_url,
    ri.published_at,
    ri.source_updated_at,
    ri.package_registry,
    ri.is_remote,
    extract(day from now() - ri.published_at) as age_days,
    extract(day from now() - ri.source_updated_at) as update_age_days
  from public.mcp_growth as g
  join public.radar_items as ri
    on ri.id = g.item_id
  where g.metric_date = (timezone('Europe/Madrid', now()))::date
),
scored as (
  select
    *,
    least(greatest(coalesce(growth_percentage, 0), 0) / 20.0, 1) * 30 as growth_score,
    least(greatest(coalesce(stars_gained, 0), 0) / 1000.0, 1) * 20 as velocity_score,
    greatest(1 - least(coalesce(age_days, 365), 365) / 365.0, 0) * 20 as publish_score,
    greatest(1 - least(coalesce(update_age_days, 365), 365) / 365.0, 0) * 15 as update_score,
    case when package_registry is not null then 10 else 0 end as install_score,
    case when coalesce(is_remote, false) then 5 else 0 end as remote_score
  from latest
)
select
  *,
  round(
    (growth_score + velocity_score + publish_score + update_score + install_score + remote_score)::numeric,
    2
  ) as trend_score,
  case
    when (growth_score + velocity_score + publish_score + update_score + install_score + remote_score) >= 85 then 'Exploding'
    when (growth_score + velocity_score + publish_score + update_score + install_score + remote_score) >= 70 then 'Trending'
    when (growth_score + velocity_score + publish_score + update_score + install_score + remote_score) >= 50 then 'Rising'
    else 'Stable'
  end as trend_status
from scored;

comment on view public.mcp_trending is
  'MCP Trend Score v1: 30% growth GitHub, 20% +stars, 20% publicación, 15% updates, 10% paquete, 5% remoto. Sin LLM.';

grant select on table public.mcp_growth to service_role;
grant select on table public.mcp_trending to service_role;
