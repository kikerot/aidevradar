-- Expose radar_items.language on youtube_video_signals so youtube_video_radar
-- (s.*) can satisfy PUBLIC_VIDEO_WHERE: language IN ('en','es').
-- youtube_video_radar must be dropped: CREATE OR REPLACE cannot insert a column
-- in the middle of an existing view that expands s.*.

drop view if exists public.youtube_video_radar;

create or replace view public.youtube_video_signals as
with ranked as (
  select
    s.item_id,
    s.captured_at,
    s.views,
    s.likes,
    s.comments,
    lag(s.views) over (partition by s.item_id order by s.captured_at) as prev_views,
    lag(s.captured_at) over (partition by s.item_id order by s.captured_at) as prev_captured_at,
    lag(s.views, 2) over (partition by s.item_id order by s.captured_at) as prev2_views,
    lag(s.captured_at, 2) over (partition by s.item_id order by s.captured_at) as prev2_captured_at,
    row_number() over (partition by s.item_id order by s.captured_at desc) as rn
  from public.radar_video_snapshots s
)
select
  ri.id,
  ri.id as item_id,
  ri.external_id as video_id,
  ri.name as title,
  ri.url,
  ri.slug,
  ri.channel_id,
  ri.channel_name,
  ri.thumbnail_url,
  ri.duration_seconds,
  ri.video_format,
  ri.published_at,
  ri.description,
  ri.ai_summary as summary,
  ri.why_it_matters,
  ri.video_content_type,
  ri.video_recommendation,
  coalesce(r.views, ri.views) as views,
  coalesce(r.likes, ri.likes) as likes,
  coalesce(r.comments, ri.comments) as comments,
  public.youtube_hours_since(coalesce(ri.published_at, ri.first_seen)) as hours_since_publish,
  case
    when public.youtube_hours_since(coalesce(ri.published_at, ri.first_seen)) > 0
      then round(
        (coalesce(r.views, ri.views, 0)::numeric
          / public.youtube_hours_since(coalesce(ri.published_at, ri.first_seen))),
        2
      )
    else null
  end as views_per_hour,
  case
    when r.prev_views is not null then coalesce(r.views, 0) - r.prev_views
    else ri.views_gained
  end as views_gained,
  case
    when r.prev_captured_at is not null
      and extract(epoch from (r.captured_at - r.prev_captured_at)) > 0
      then round(
        ((coalesce(r.views, 0) - coalesce(r.prev_views, 0))::numeric
          / (extract(epoch from (r.captured_at - r.prev_captured_at)) / 3600.0)),
        2
      )
    else ri.growth_velocity
  end as growth_velocity,
  case
    when r.prev_captured_at is not null
      and r.prev2_captured_at is not null
      and extract(epoch from (r.captured_at - r.prev_captured_at)) > 0
      and extract(epoch from (r.prev_captured_at - r.prev2_captured_at)) > 0
      then round(
        (
          ((coalesce(r.views, 0) - coalesce(r.prev_views, 0))::numeric
            / (extract(epoch from (r.captured_at - r.prev_captured_at)) / 3600.0))
          -
          ((coalesce(r.prev_views, 0) - coalesce(r.prev2_views, 0))::numeric
            / (extract(epoch from (r.prev_captured_at - r.prev2_captured_at)) / 3600.0))
        ),
        2
      )
    else ri.acceleration
  end as acceleration,
  public.youtube_engagement_rate(
    coalesce(r.likes, ri.likes),
    coalesce(r.comments, ri.comments),
    coalesce(r.views, ri.views)
  ) as engagement_rate,
  ri.channel_subscribers,
  coalesce(ri.channel_baseline_views, b.baseline_views) as channel_baseline_views,
  case
    when coalesce(ri.channel_baseline_views, b.baseline_views) > 0
      then round(
        (coalesce(r.views, ri.views, 0)::numeric
          / coalesce(ri.channel_baseline_views, b.baseline_views)),
        2
      )
    else ri.channel_relative_performance
  end as channel_relative_performance,
  ri.youtube_impact_score,
  ri.developer_relevance_score,
  ri.developer_value_score,
  ri.is_breakout,
  ri.best_explanation,
  ri.first_seen,
  ri.last_seen,
  r.captured_at as last_captured_at,
  ri.language
from public.radar_items ri
left join ranked r
  on r.item_id = ri.id
 and r.rn = 1
left join public.youtube_channel_baselines b
  on b.channel_id = ri.channel_id
where ri.type = 'video';

comment on view public.youtube_video_signals is
  'Métricas derivadas de vídeos: hours, vph, gained, velocity, acceleration, engagement, ×canal. language = contenido en/es (no programming language).';

create or replace view public.youtube_video_radar as
select
  s.*,
  rs.radar_score,
  rs.radar_priority,
  rs.trend_score as impact_as_trend
from public.youtube_video_signals s
join public.radar_scores rs
  on rs.id = s.id
where coalesce(s.video_format, 'video') = 'video'
  and coalesce(s.duration_seconds, 9999) >= 90;

comment on view public.youtube_video_radar is
  'Ranking público de vídeos (sin Shorts). Lee de Postgres, no de YouTube. Listados públicos: language IN (en, es).';

grant select on table public.youtube_video_signals to anon, authenticated, service_role;
grant select on table public.youtube_video_radar to anon, authenticated, service_role;
