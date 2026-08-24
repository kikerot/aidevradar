-- Daily Builder: ediciones, radar_score y candidatos más útiles para el editor.
-- CREATE OR REPLACE no puede reordenar columnas: los campos nuevos van al final.

create or replace view public.radar_trending as
with latest_metrics as (
  select
    rg.item_id,
    rg.metric_date,
    rg.stars,
    rg.previous_stars,
    rg.stars_gained,
    rg.growth_percentage,
    ri.name,
    ri.url,
    ri.description,
    ri.source,
    ri.first_seen,
    extract(day from now() - ri.first_seen) as age_days
  from public.radar_growth as rg
  join public.radar_items as ri
    on ri.id = rg.item_id
  where rg.metric_date = (timezone('Europe/Madrid', now()))::date
    and ri.type = 'repo'
),
scored as (
  select
    *,
    least(greatest(coalesce(growth_percentage, 0), 0) / 20.0, 1) * 40 as growth_score,
    least(greatest(coalesce(stars_gained, 0), 0) / 1000.0, 1) * 30 as velocity_score,
    least(greatest(coalesce(stars, 0), 0) / 10000.0, 1) * 15 as popularity_score,
    greatest(1 - least(coalesce(age_days, 365), 365) / 365.0, 0) * 15 as freshness_score
  from latest_metrics
)
select
  s.*,
  round(
    (s.growth_score + s.velocity_score + s.popularity_score + s.freshness_score)::numeric,
    2
  ) as trend_score,
  case
    when (s.growth_score + s.velocity_score + s.popularity_score + s.freshness_score) >= 85 then 'Exploding'
    when (s.growth_score + s.velocity_score + s.popularity_score + s.freshness_score) >= 70 then 'Trending'
    when (s.growth_score + s.velocity_score + s.popularity_score + s.freshness_score) >= 50 then 'Rising'
    else 'Stable'
  end as trend_status,
  ri.analyzed_at,
  ri.type,
  ri.developer_value_score,
  ri.hype_risk,
  ri.recommendation,
  ri.ai_summary,
  ri.category
from scored as s
join public.radar_items as ri
  on ri.id = s.item_id;

comment on view public.radar_trending is
  'Trend Score solo de repositorios (type=repo). Incluye value/hype del analista para el Daily Builder.';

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
  ) as growth_percentage,
  ri.description,
  ri.install_url,
  ri.is_duplicate,
  ri.developer_value_score,
  ri.hype_risk
from public.radar_metrics as rm
join public.radar_items as ri
  on ri.id = rm.item_id
where ri.type = 'skill';

comment on view public.skill_growth is
  'Crecimiento diario de skills por installs (lag). El Daily Builder filtra metric_date = hoy.';

create or replace view public.radar_scores as
select
  ri.id,
  ri.name,
  ri.type,
  ri.source,
  ri.url,
  ri.external_id,
  ri.provider,
  ri.developer_value_score,
  ri.hype_risk,
  ri.recommendation,
  coalesce(
    case ri.type
      when 'repo' then rt.trend_score
      when 'mcp' then mt.trend_score
      when 'llm' then lt.trend_score
      when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
    end,
    ri.trend_score,
    0
  ) as trend_score,
  round(
    (
      coalesce(
        case ri.type
          when 'repo' then rt.trend_score
          when 'mcp' then mt.trend_score
          when 'llm' then lt.trend_score
          when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
        end,
        ri.trend_score,
        0
      ) * 0.40
      + coalesce(ri.developer_value_score, 0) * 0.45
      + (100 - coalesce(ri.hype_risk, 50)) * 0.15
    )::numeric,
    2
  ) as radar_score,
  case
    when (
      coalesce(
        case ri.type
          when 'repo' then rt.trend_score
          when 'mcp' then mt.trend_score
          when 'llm' then lt.trend_score
          when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
        end,
        ri.trend_score,
        0
      ) * 0.40
      + coalesce(ri.developer_value_score, 0) * 0.45
      + (100 - coalesce(ri.hype_risk, 50)) * 0.15
    ) >= 90 then 'must_try'
    when (
      coalesce(
        case ri.type
          when 'repo' then rt.trend_score
          when 'mcp' then mt.trend_score
          when 'llm' then lt.trend_score
          when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
        end,
        ri.trend_score,
        0
      ) * 0.40
      + coalesce(ri.developer_value_score, 0) * 0.45
      + (100 - coalesce(ri.hype_risk, 50)) * 0.15
    ) >= 75 then 'try'
    when (
      coalesce(
        case ri.type
          when 'repo' then rt.trend_score
          when 'mcp' then mt.trend_score
          when 'llm' then lt.trend_score
          when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
        end,
        ri.trend_score,
        0
      ) * 0.40
      + coalesce(ri.developer_value_score, 0) * 0.45
      + (100 - coalesce(ri.hype_risk, 50)) * 0.15
    ) >= 60 then 'watch'
    when (
      coalesce(
        case ri.type
          when 'repo' then rt.trend_score
          when 'mcp' then mt.trend_score
          when 'llm' then lt.trend_score
          when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
        end,
        ri.trend_score,
        0
      ) * 0.40
      + coalesce(ri.developer_value_score, 0) * 0.45
      + (100 - coalesce(ri.hype_risk, 50)) * 0.15
    ) >= 40 then 'low_priority'
    else 'ignore'
  end as radar_priority
from public.radar_items as ri
left join public.radar_trending as rt
  on rt.item_id = ri.id
 and ri.type = 'repo'
left join public.mcp_trending as mt
  on mt.item_id = ri.id
 and ri.type = 'mcp'
left join public.llm_trending as lt
  on lt.item_id = ri.id
 and ri.type = 'llm'
left join public.skill_growth as sg
  on sg.item_id = ri.id
 and sg.metric_date = (timezone('Europe/Madrid', now()))::date
 and ri.type = 'skill';

comment on view public.radar_scores is
  'Radar Score = trend×0.40 + developer_value×0.45 + (100-hype)×0.15. Trend sale de las vistas por tipo.';

create table if not exists public.radar_daily (
  id bigint generated always as identity primary key,
  radar_date date not null unique,
  title text,
  daily_summary text,
  repos jsonb,
  skills jsonb,
  mcps jsonb,
  llms jsonb,
  price_changes jsonb,
  try_this_week jsonb,
  raw_output jsonb,
  status text not null default 'generated',
  created_at timestamptz not null default now(),
  published_at timestamptz
);

comment on table public.radar_daily is
  'Edición diaria del AI Development Radar. Una fila por fecha (Europe/Madrid).';
comment on column public.radar_daily.radar_date is
  'Fecha de la edición. UNIQUE para upsert desde n8n (on_conflict=radar_date).';
comment on column public.radar_daily.raw_output is
  'JSON completo del editor, incluyendo radar_score y selection_reason.';
comment on column public.radar_daily.status is
  'generated | published. WordPress actualizará published más adelante.';

alter table public.radar_daily enable row level security;

grant select on table public.radar_trending to service_role;
grant select on table public.skill_growth to service_role;
grant select on table public.radar_scores to service_role;
grant select, insert, update, delete on table public.radar_daily to service_role;
grant usage, select on sequence public.radar_daily_id_seq to service_role;
