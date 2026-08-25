-- YouTube Impact Radar: type=video, snapshots horarios, baseline de canal y scores.

alter table public.radar_items
  drop constraint if exists radar_items_type_check;

alter table public.radar_items
  add constraint radar_items_type_check
  check (type in ('repo', 'skill', 'mcp', 'llm', 'video'));

comment on table public.radar_items is
  'Estado actual de cada ítem del radar (repo, skill, mcp, llm, video).';

alter table public.radar_items
  add column if not exists video_id text,
  add column if not exists channel_id text,
  add column if not exists channel_name text,
  add column if not exists thumbnail_url text,
  add column if not exists duration_seconds integer,
  add column if not exists views bigint,
  add column if not exists likes bigint,
  add column if not exists comments bigint,
  add column if not exists views_per_hour numeric,
  add column if not exists views_gained bigint,
  add column if not exists growth_velocity numeric,
  add column if not exists acceleration numeric,
  add column if not exists engagement_rate numeric,
  add column if not exists channel_subscribers bigint,
  add column if not exists channel_baseline_views numeric,
  add column if not exists channel_relative_performance numeric,
  add column if not exists youtube_impact_score numeric,
  add column if not exists developer_relevance_score numeric,
  add column if not exists video_format text not null default 'video',
  add column if not exists published_at timestamptz,
  add column if not exists is_breakout boolean not null default false,
  add column if not exists best_explanation boolean not null default false,
  add column if not exists video_content_type text,
  add column if not exists video_recommendation text;

alter table public.radar_items
  drop constraint if exists radar_items_video_format_check;

alter table public.radar_items
  add constraint radar_items_video_format_check
  check (video_format in ('video', 'short'));

comment on column public.radar_items.video_id is
  'YouTube video ID. Coincide con external_id cuando source=youtube.';
comment on column public.radar_items.views_per_hour is
  'views / hours_since_publish. Señal de velocidad, no popularidad bruta.';
comment on column public.radar_items.channel_baseline_views is
  'Mediana de views de vídeos recientes del canal (caché).';
comment on column public.radar_items.youtube_impact_score is
  'YouTube Impact Score 0–100. Independiente del Radar Score de repos.';
comment on column public.radar_items.developer_relevance_score is
  'Relevancia técnica para developers 0–100 (LLM).';
comment on column public.radar_items.video_format is
  'video | short. El ranking principal solo incluye video.';
comment on column public.radar_items.is_breakout is
  'Radar Score ≥95 y al menos una señal cuantitativa excepcional.';
comment on column public.radar_items.best_explanation is
  'Editorial: alta utilidad técnica, no viralidad. Distinto de breakout.';

alter table public.radar_metrics
  add column if not exists captured_at timestamptz not null default now(),
  add column if not exists views bigint,
  add column if not exists likes bigint,
  add column if not exists comments bigint;

comment on column public.radar_metrics.captured_at is
  'Momento real del snapshot. Los collectors diarios siguen usando metric_date.';

create table if not exists public.radar_video_snapshots (
  id bigint generated always as identity primary key,
  item_id uuid not null references public.radar_items (id) on delete cascade,
  captured_at timestamptz not null default now(),
  -- date_trunc on timestamptz is STABLE (timezone-dependent); pin UTC for IMMUTABLE generated cols.
  snapshot_hour timestamptz generated always as (
    ((date_trunc('hour', (captured_at AT TIME ZONE 'UTC'))) AT TIME ZONE 'UTC')
  ) stored,
  views bigint,
  likes bigint,
  comments bigint,
  created_at timestamptz not null default now(),
  constraint radar_video_snapshots_item_hour_unique unique (item_id, snapshot_hour)
);

comment on table public.radar_video_snapshots is
  'Snapshots intra-día de vídeos (cada ~3h las primeras 48h). No usa metric_date.';

create index if not exists radar_video_snapshots_item_captured_idx
  on public.radar_video_snapshots (item_id, captured_at desc);

create table if not exists public.youtube_channel_baselines (
  channel_id text primary key,
  channel_name text,
  subscriber_count bigint,
  video_count bigint,
  channel_views bigint,
  baseline_views numeric,
  sample_size integer,
  baseline_method text not null default 'median_recent',
  computed_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

comment on table public.youtube_channel_baselines is
  'Caché de baseline de canal (mediana de views). Evita gastar quota en cada corrida.';
comment on column public.youtube_channel_baselines.baseline_method is
  'median_recent | catalog_median | channel_average';

create index if not exists radar_items_video_published_idx
  on public.radar_items (published_at desc)
  where type = 'video';

create index if not exists radar_items_video_channel_idx
  on public.radar_items (channel_id)
  where type = 'video' and channel_id is not null;

create index if not exists radar_items_video_impact_idx
  on public.radar_items (youtube_impact_score desc nulls last)
  where type = 'video';

alter table public.radar_daily
  add column if not exists videos jsonb;

comment on column public.radar_daily.videos is
  'Hasta 3 vídeos de la edición diaria (Breakout / Best Explanation / extra).';

-- Constantes de engagement alineadas con lib/youtube/scores.ts (COMMENT_WEIGHT = 4).
create or replace function public.youtube_hours_since(ts timestamptz)
returns numeric
language sql
stable
as $$
  select greatest(extract(epoch from (now() - ts)) / 3600.0, 0.25);
$$;

create or replace function public.youtube_engagement_rate(
  likes bigint,
  comments bigint,
  views bigint,
  comment_weight numeric default 4
)
returns numeric
language sql
immutable
as $$
  select case
    when views is null or views <= 0 then null
    else round(
      ((coalesce(likes, 0) + coalesce(comments, 0) * comment_weight) / views)::numeric,
      6
    )
  end;
$$;

create or replace function public.youtube_clamp_score(value numeric)
returns numeric
language sql
immutable
as $$
  select round(least(greatest(coalesce(value, 0), 0), 100)::numeric, 2);
$$;

create or replace function public.youtube_log_score(value numeric, cap numeric)
returns numeric
language sql
immutable
as $$
  select public.youtube_clamp_score(
    case
      when value is null or value <= 0 or cap is null or cap <= 0 then 0
      else (ln(1 + value) / ln(1 + cap)) * 100
    end
  );
$$;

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
  r.captured_at as last_captured_at
from public.radar_items ri
left join ranked r
  on r.item_id = ri.id
 and r.rn = 1
left join public.youtube_channel_baselines b
  on b.channel_id = ri.channel_id
where ri.type = 'video';

comment on view public.youtube_video_signals is
  'Métricas derivadas de vídeos: hours, vph, gained, velocity, acceleration, engagement, ×canal.';

-- CREATE OR REPLACE cannot change column types (e.g. int → numeric). Drop dependents first.
drop view if exists public.youtube_video_radar cascade;
drop view if exists public.radar_catalog cascade;
drop view if exists public.radar_scores cascade;

create or replace view public.radar_scores as
select
  ri.id,
  ri.name,
  ri.type,
  ri.source,
  ri.url,
  ri.external_id,
  ri.provider,
  case
    when ri.type = 'video' then coalesce(ri.developer_relevance_score, ri.developer_value_score)
    else ri.developer_value_score
  end as developer_value_score,
  ri.hype_risk,
  ri.recommendation,
  coalesce(
    case ri.type
      when 'repo' then rt.trend_score
      when 'mcp' then mt.trend_score
      when 'llm' then lt.trend_score
      when 'skill' then least(greatest(coalesce(sg.growth_percentage, 0), 0), 100)
      when 'video' then coalesce(ri.youtube_impact_score, ri.trend_score, 0)
    end,
    ri.trend_score,
    0
  ) as trend_score,
  round(
    (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
    )::numeric,
    2
  ) as radar_score,
  case
    when ri.type = 'video' and coalesce(ri.is_breakout, false) then 'breakout'
    when ri.type <> 'video' and (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
    ) >= 95 then 'breakout'
    when (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
    ) >= 90 then 'must_try'
    when (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
    ) >= 75 then 'try'
    when (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
    ) >= 60 then 'watch'
    when (
      case
        when ri.type = 'video' then
          coalesce(ri.youtube_impact_score, 0) * 0.60
          + coalesce(ri.developer_relevance_score, ri.developer_value_score, 0) * 0.40
        else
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
      end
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
  'Repos/skills/mcp/llm: trend×0.40 + value×0.45 + (100−hype)×0.15. Videos: impact×0.60 + relevance×0.40.';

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
  'Ranking público de vídeos (sin Shorts). Lee de Supabase, no de YouTube.';

create or replace view public.radar_catalog as
select
  ri.id,
  ri.name,
  ri.type,
  ri.source,
  ri.url,
  ri.slug,
  ri.seo_title,
  ri.seo_description,
  ri.seo_indexable,
  ri.content_updated_at,
  ri.description,
  ri.ai_summary,
  ri.why_it_matters,
  ri.main_use_cases,
  ri.stars,
  ri.forks,
  ri.installs,
  ri.language,
  ri.provider,
  ri.context_length,
  ri.price_input,
  ri.price_output,
  ri.is_free,
  ri.supports_tools,
  ri.supports_reasoning,
  ri.supports_structured_outputs,
  ri.recommendation,
  ri.category,
  ri.first_seen,
  ri.external_id,
  ri.canonical_slug,
  ri.install_url,
  ri.version,
  ri.is_remote,
  rs.trend_score,
  rs.developer_value_score,
  rs.hype_risk,
  rs.radar_score,
  rs.radar_priority,
  rt.stars_gained,
  rt.growth_percentage as stars_growth_percentage,
  sg.installs_gained,
  sg.growth_percentage as installs_growth_percentage,
  lt.weekly_rank,
  lt.price_input_per_million,
  lt.price_output_per_million,
  ri.video_id,
  ri.channel_id,
  ri.channel_name,
  ri.thumbnail_url,
  ri.duration_seconds,
  ri.views,
  ri.likes,
  ri.comments,
  ri.views_per_hour,
  ri.channel_baseline_views,
  ri.channel_relative_performance,
  ri.youtube_impact_score,
  ri.developer_relevance_score,
  ri.video_format,
  ri.published_at,
  ri.is_breakout,
  ri.best_explanation,
  ri.video_recommendation,
  ri.engagement_rate,
  ri.views_gained,
  ri.growth_velocity,
  ri.acceleration
from public.radar_items as ri
join public.radar_scores as rs
  on rs.id = ri.id
left join public.radar_trending as rt
  on rt.item_id = ri.id
 and ri.type = 'repo'
left join public.skill_growth as sg
  on sg.item_id = ri.id
 and sg.metric_date = (timezone('Europe/Madrid', now()))::date
 and ri.type = 'skill'
left join public.llm_trending as lt
  on lt.item_id = ri.id
 and ri.type = 'llm';

create or replace function public.refresh_radar_seo()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer := 0;
begin
  with base as (
    select
      id,
      type,
      coalesce(
        case type
          when 'repo' then coalesce(
            public.radar_slugify(split_part(name, '/', 2)),
            public.radar_slugify(replace(name, '/', '-'))
          )
          when 'skill' then coalesce(
            public.radar_slugify(split_part(external_id, '/', 3)),
            public.radar_slugify(split_part(external_id, '/', 2)),
            public.radar_slugify(name)
          )
          when 'mcp' then coalesce(
            public.radar_slugify(replace(coalesce(external_id, name), '.', '-')),
            public.radar_slugify(name)
          )
          when 'video' then coalesce(
            public.radar_slugify(coalesce(video_id, external_id)),
            public.radar_slugify(name)
          )
          else coalesce(
            public.radar_slugify(replace(coalesce(canonical_slug, external_id, name), '/', '-')),
            public.radar_slugify(name)
          )
        end,
        'item-' || substr(id::text, 1, 8)
      ) as base_slug
    from public.radar_items
    where slug is null
  ),
  ranked as (
    select
      id,
      type,
      base_slug,
      row_number() over (partition by type, base_slug order by id) as rn
    from base
  )
  update public.radar_items as ri
  set
    slug = case when ranked.rn = 1 then ranked.base_slug else ranked.base_slug || '-' || ranked.rn::text end,
    content_updated_at = coalesce(ri.content_updated_at, now())
  from ranked
  where ri.id = ranked.id;

  with next as (
    select
      ri.id,
      (
        ri.type <> 'video'
        and ri.slug is not null
        and coalesce(ri.is_duplicate, false) = false
        and coalesce(ri.is_deprecated, false) = false
        and coalesce(ri.url, '') <> ''
        and case ri.type
          when 'mcp' then
            coalesce(rs.trend_score, 0) >= 45
            and char_length(trim(coalesce(
              nullif(ri.ai_summary, ''),
              nullif(ri.description, ''),
              nullif(ri.why_it_matters, ''),
              ''
            ))) >= 80
          when 'skill' then
            coalesce(ri.installs, 0) >= 1000
            and char_length(trim(coalesce(
              nullif(ri.ai_summary, ''),
              nullif(ri.description, ''),
              nullif(ri.why_it_matters, ''),
              ''
            ))) >= 80
          else
            coalesce(rs.trend_score, 0) >= 60
            or coalesce(rs.developer_value_score, 0) >= 60
            or coalesce(ri.recommendation, '') = 'try'
        end
      ) as indexable
    from public.radar_items as ri
    join public.radar_scores as rs on rs.id = ri.id
  )
  update public.radar_items as ri
  set
    seo_indexable = next.indexable,
    seo_title = coalesce(
      ri.seo_title,
      ri.name || ': tendencias, crecimiento y análisis para developers'
    ),
    seo_description = coalesce(
      ri.seo_description,
      left(
        coalesce(
          nullif(ri.ai_summary, ''),
          nullif(ri.description, ''),
          'Sigue el crecimiento, el valor para developers y el Radar Score de ' || ri.name || ' en AI Dev Radar.'
        ),
        160
      )
    ),
    content_updated_at = case
      when ri.content_updated_at is null then now()
      when next.indexable is distinct from coalesce(ri.seo_indexable, false) then now()
      else ri.content_updated_at
    end
  from next
  where next.id = ri.id;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

comment on function public.refresh_radar_seo() is
  'Slugs faltantes. Vídeos: slug preparado, seo_indexable siempre false (sin ficha indexable).';

create or replace function public.refresh_youtube_channel_baselines()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer := 0;
begin
  insert into public.youtube_channel_baselines as b (
    channel_id,
    channel_name,
    subscriber_count,
    baseline_views,
    sample_size,
    baseline_method,
    computed_at,
    expires_at
  )
  select
    ri.channel_id,
    max(ri.channel_name) as channel_name,
    max(ri.channel_subscribers) as subscriber_count,
    percentile_cont(0.5) within group (order by ri.views) as baseline_views,
    count(*)::integer as sample_size,
    'catalog_median' as baseline_method,
    now(),
    now() + interval '7 days'
  from public.radar_items ri
  where ri.type = 'video'
    and ri.channel_id is not null
    and coalesce(ri.video_format, 'video') = 'video'
    and coalesce(ri.views, 0) > 0
  group by ri.channel_id
  having count(*) >= 2
  on conflict (channel_id) do update
  set
    channel_name = excluded.channel_name,
    subscriber_count = coalesce(excluded.subscriber_count, b.subscriber_count),
    baseline_views = excluded.baseline_views,
    sample_size = excluded.sample_size,
    baseline_method = excluded.baseline_method,
    computed_at = excluded.computed_at,
    expires_at = excluded.expires_at
  where b.expires_at <= now()
     or b.baseline_method = 'channel_average';

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

comment on function public.refresh_youtube_channel_baselines() is
  'Mediana de views de vídeos ya guardados por canal. No llama a YouTube.';

alter table public.radar_video_snapshots enable row level security;
alter table public.youtube_channel_baselines enable row level security;

grant select on table public.radar_video_snapshots to anon, authenticated, service_role;
grant select, insert, update, delete on table public.radar_video_snapshots to service_role;
grant usage, select on sequence public.radar_video_snapshots_id_seq to service_role;

grant select on table public.youtube_channel_baselines to anon, authenticated, service_role;
grant select, insert, update, delete on table public.youtube_channel_baselines to service_role;

grant select on table public.youtube_video_signals to anon, authenticated, service_role;
grant select on table public.youtube_video_radar to anon, authenticated, service_role;
grant execute on function public.refresh_youtube_channel_baselines() to service_role;

drop policy if exists radar_video_snapshots_public_read on public.radar_video_snapshots;
create policy radar_video_snapshots_public_read
  on public.radar_video_snapshots
  for select
  to anon, authenticated
  using (true);

drop policy if exists youtube_channel_baselines_public_read on public.youtube_channel_baselines;
create policy youtube_channel_baselines_public_read
  on public.youtube_channel_baselines
  for select
  to anon, authenticated
  using (true);
