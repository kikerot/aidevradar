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
  ri.analyzed_at
from scored as s
join public.radar_items as ri
  on ri.id = s.item_id;

comment on view public.radar_trending is
  'Trend Score v1 (0-100): 40% growth, 30% +stars, 15% totales, 15% frescura. Sin LLM. Incluye analyzed_at para no reanalizar.';

grant select on table public.radar_trending to service_role;
