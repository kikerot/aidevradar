-- Tools intelligence: type=tool, plans, snapshots, sources, events.
-- Recreate radar_scores / radar_catalog like 20260824160000_youtube_videos.sql.

alter table public.radar_items
  drop constraint if exists radar_items_type_check;

alter table public.radar_items
  add constraint radar_items_type_check
  check (type in ('repo', 'skill', 'mcp', 'llm', 'video', 'tool'));

comment on table public.radar_items is
  'Estado actual de cada ítem del radar (repo, skill, mcp, llm, video, tool).';

alter table public.radar_items
  add column if not exists short_description text,
  add column if not exists pricing_url text,
  add column if not exists docs_url text,
  add column if not exists changelog_url text,
  add column if not exists github_url text,
  add column if not exists status_url text,
  add column if not exists logo_url text,
  add column if not exists official_domain text,
  add column if not exists categories text[],
  add column if not exists free_available boolean,
  add column if not exists free_type text,
  add column if not exists pricing_labels text[],
  add column if not exists free_plan_name text,
  add column if not exists free_limit_value numeric,
  add column if not exists free_limit_unit text,
  add column if not exists free_limit_period text,
  add column if not exists free_limit_text text,
  add column if not exists free_limit_notes text,
  add column if not exists requires_payment_method boolean,
  add column if not exists trial_days integer,
  add column if not exists cheapest_paid_price numeric,
  add column if not exists cheapest_paid_currency text,
  add column if not exists cheapest_paid_period text,
  add column if not exists self_hosted boolean,
  add column if not exists byok boolean,
  add column if not exists pricing_verified_at timestamptz,
  add column if not exists changelog_checked_at timestamptz,
  add column if not exists latest_release_at timestamptz,
  add column if not exists pricing_source_url text,
  add column if not exists last_changed_at timestamptz,
  add column if not exists linked_repo_id uuid,
  add column if not exists publish_status text not null default 'published',
  add column if not exists needs_review boolean not null default false,
  add column if not exists price_value_score numeric,
  add column if not exists community_score numeric,
  add column if not exists documentation_score numeric,
  add column if not exists updates_score numeric,
  add column if not exists adoption_score numeric;

alter table public.radar_items
  drop constraint if exists radar_items_publish_status_check;

alter table public.radar_items
  add constraint radar_items_publish_status_check
  check (publish_status in ('candidate', 'published', 'rejected'));

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'radar_items_linked_repo_id_fkey'
  ) then
    alter table public.radar_items
      add constraint radar_items_linked_repo_id_fkey
      foreign key (linked_repo_id) references public.radar_items (id)
      on delete set null;
  end if;
end $$;

comment on column public.radar_items.pricing_labels is
  'Etiquetas simultáneas (FREE, FREE_WITH_LIMITS, …). is_free no es la fuente de verdad para Tools.';
comment on column public.radar_items.free_limit_value is
  'Solo si el texto oficial contiene un número parseable. Null si el límite es cualitativo.';
comment on column public.radar_items.publish_status is
  'candidate | published | rejected. El sitio público solo muestra published.';
comment on column public.radar_items.linked_repo_id is
  'Repo canónico ya existente en radar_items. Stars/forks viven ahí, no se duplican.';

create index if not exists radar_items_tool_publish_idx
  on public.radar_items (type, publish_status)
  where type = 'tool';

create index if not exists radar_items_official_domain_idx
  on public.radar_items (official_domain)
  where type = 'tool' and official_domain is not null;

alter table public.radar_daily
  add column if not exists tools jsonb;

comment on column public.radar_daily.tools is
  'Hasta 5 señales de Tools de la edición diaria. No rellenar huecos.';

-- Keep in sync with ai-development-radar/lib/tools/constants.ts TOOL_SCORE_WEIGHTS.
create or replace function public.tool_radar_score(
  usefulness numeric,
  adoption numeric,
  updates numeric,
  price_value numeric,
  maturity numeric,
  community numeric,
  documentation numeric
) returns numeric
language sql
immutable
as $$
  select round(
    (
      coalesce(usefulness, 0) * 0.30
      + coalesce(adoption, 0) * 0.20
      + coalesce(updates, 0) * 0.15
      + coalesce(price_value, 0) * 0.15
      + coalesce(maturity, 0) * 0.10
      + coalesce(community, 0) * 0.05
      + coalesce(documentation, 0) * 0.05
    )::numeric,
    2
  );
$$;

comment on function public.tool_radar_score is
  'Radar Score de Tools: usefulness 30, adoption 20, updates 15, price/value 15, maturity 10, community 5, docs 5. No lo calcula un LLM.';

create or replace function public.tool_verification_status(
  verified_at timestamptz,
  last_check_failed boolean default false,
  as_of timestamptz default now()
) returns text
language sql
stable
as $$
  select case
    when last_check_failed then 'SOURCE_UNAVAILABLE'
    when verified_at is null then 'UNVERIFIED'
    when extract(epoch from (as_of - verified_at)) / 86400.0 <= 7 then 'VERIFIED'
    when extract(epoch from (as_of - verified_at)) / 86400.0 <= 21 then 'RECENTLY_VERIFIED'
    else 'STALE'
  end;
$$;

comment on function public.tool_verification_status is
  'Ventanas 7 / 21 días. Alineado con lib/tools/constants.ts.';

create table if not exists public.tool_categories (
  slug text primary key,
  label_en text not null,
  label_es text not null,
  sort_order integer not null default 100,
  active boolean not null default true
);

create table if not exists public.tool_aliases (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  alias_type text not null,
  alias_value text not null,
  constraint tool_aliases_type_check
    check (alias_type in ('domain', 'github', 'name', 'url')),
  constraint tool_aliases_unique unique (alias_type, alias_value)
);

create index if not exists tool_aliases_value_idx
  on public.tool_aliases (alias_value);

create index if not exists tool_aliases_tool_idx
  on public.tool_aliases (tool_id);

create table if not exists public.tool_plans (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  plan_name text not null,
  plan_slug text not null,
  description text,
  price numeric,
  currency text,
  billing_period text not null default 'unknown',
  annual_price numeric,
  monthly_equivalent numeric,
  is_free boolean not null default false,
  is_trial boolean not null default false,
  is_enterprise boolean not null default false,
  is_custom_pricing boolean not null default false,
  trial_days integer,
  free_limit_value numeric,
  free_limit_unit text,
  free_limit_period text,
  free_limit_text text,
  features jsonb,
  source_url text,
  last_verified_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tool_plans_billing_check
    check (billing_period in ('monthly', 'annual', 'usage', 'custom', 'free', 'unknown')),
  constraint tool_plans_tool_slug_unique unique (tool_id, plan_slug)
);

create index if not exists tool_plans_tool_active_idx
  on public.tool_plans (tool_id, active);

create table if not exists public.tool_plan_snapshots (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.tool_plans (id) on delete set null,
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  plan_name text,
  plan_slug text not null,
  captured_at timestamptz not null default now(),
  price numeric,
  currency text,
  billing_period text,
  annual_price numeric,
  monthly_equivalent numeric,
  is_free boolean,
  is_trial boolean,
  is_enterprise boolean,
  is_custom_pricing boolean,
  trial_days integer,
  free_limit_value numeric,
  free_limit_unit text,
  free_limit_period text,
  free_limit_text text,
  content_hash text,
  source_url text
);

create unique index if not exists tool_plan_snapshots_hash_idx
  on public.tool_plan_snapshots (tool_id, plan_slug, content_hash)
  where content_hash is not null;

create index if not exists tool_plan_snapshots_tool_captured_idx
  on public.tool_plan_snapshots (tool_id, plan_slug, captured_at desc);

create or replace function public.deny_tool_plan_snapshot_update()
returns trigger
language plpgsql
as $$
begin
  raise exception 'tool_plan_snapshots are insert-only; payload updates are forbidden';
end;
$$;

drop trigger if exists tool_plan_snapshots_immutable on public.tool_plan_snapshots;
create trigger tool_plan_snapshots_immutable
before update on public.tool_plan_snapshots
for each row
execute function public.deny_tool_plan_snapshot_update();

create table if not exists public.tool_sources (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  source_type text not null,
  url text not null,
  authoritative boolean not null default true,
  active boolean not null default true,
  content_hash text,
  previous_content_hash text,
  region_hash text,
  previous_region_hash text,
  last_checked_at timestamptz,
  last_changed_at timestamptz,
  status text not null default 'ok',
  parse_status text,
  error_message text,
  http_status integer,
  constraint tool_sources_type_check
    check (source_type in ('homepage', 'pricing', 'docs', 'changelog', 'release_notes', 'github', 'status')),
  constraint tool_sources_status_check
    check (status in ('ok', 'unchanged', 'changed', 'error', 'source_unavailable')),
  constraint tool_sources_parse_check
    check (
      parse_status is null
      or parse_status in ('ok', 'partial', 'failed', 'skipped_unchanged', 'needs_browser')
    ),
  constraint tool_sources_tool_type_unique unique (tool_id, source_type)
);

create index if not exists tool_sources_checked_idx
  on public.tool_sources (last_checked_at);

create table if not exists public.tool_source_revisions (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.tool_sources (id) on delete cascade,
  captured_at timestamptz not null default now(),
  region_hash text,
  content_hash text,
  normalized_text text,
  constraint tool_source_revisions_text_len
    check (normalized_text is null or char_length(normalized_text) <= 200000)
);

create index if not exists tool_source_revisions_source_idx
  on public.tool_source_revisions (source_id, captured_at desc);

create table if not exists public.tool_events (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  event_type text not null,
  title text,
  summary text,
  previous_value text,
  new_value text,
  percentage_change numeric,
  source_url text,
  detected_at timestamptz not null default now(),
  effective_at timestamptz,
  importance_score numeric,
  developer_impact_score numeric,
  verified boolean not null default false,
  raw_diff text,
  ai_analysis jsonb,
  published_to_daily boolean not null default false,
  constraint tool_events_type_check
    check (event_type in (
      'PRICE_INCREASE', 'PRICE_DECREASE',
      'FREE_LIMIT_INCREASE', 'FREE_LIMIT_DECREASE',
      'NEW_FREE_PLAN', 'FREE_PLAN_REMOVED',
      'NEW_PAID_PLAN', 'PLAN_REMOVED',
      'FEATURE_RELEASE', 'MAJOR_RELEASE',
      'LICENSING_CHANGE', 'OPEN_SOURCE_CHANGE',
      'SELF_HOSTING_CHANGE', 'BYOK_CHANGE',
      'PRODUCT_RENAME', 'ACQUISITION', 'DEPRECATION', 'OTHER'
    ))
);

create index if not exists tool_events_tool_detected_idx
  on public.tool_events (tool_id, detected_at desc);

create index if not exists tool_events_type_detected_idx
  on public.tool_events (event_type, detected_at desc);

create table if not exists public.tool_relations (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.radar_items (id) on delete cascade,
  related_tool_id uuid references public.radar_items (id) on delete cascade,
  related_item_id uuid references public.radar_items (id) on delete cascade,
  relation_type text not null,
  constraint tool_relations_type_check
    check (relation_type in (
      'alternative', 'related_repo', 'related_model',
      'related_mcp', 'related_skill', 'related_video'
    )),
  constraint tool_relations_target_present
    check (related_tool_id is not null or related_item_id is not null)
);

create unique index if not exists tool_relations_tool_pair_idx
  on public.tool_relations (tool_id, relation_type, related_tool_id)
  where related_tool_id is not null;

create unique index if not exists tool_relations_item_pair_idx
  on public.tool_relations (tool_id, relation_type, related_item_id)
  where related_item_id is not null;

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
      when 'tool' then coalesce(ri.updates_score, ri.adoption_score, 0)
    end,
    ri.trend_score,
    0
  ) as trend_score,
  round(
    (
      case
        when ri.type = 'tool' then
          public.tool_radar_score(
            ri.developer_value_score::numeric,
            ri.adoption_score,
            ri.updates_score,
            ri.price_value_score,
            ri.maturity_score::numeric,
            ri.community_score,
            ri.documentation_score
          )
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
    when ri.type = 'tool' then
      case
        when coalesce(ri.is_breakout, false) then 'breakout'
        when public.tool_radar_score(
          ri.developer_value_score::numeric,
          ri.adoption_score,
          ri.updates_score,
          ri.price_value_score,
          ri.maturity_score::numeric,
          ri.community_score,
          ri.documentation_score
        ) >= 90 then 'must_try'
        when public.tool_radar_score(
          ri.developer_value_score::numeric,
          ri.adoption_score,
          ri.updates_score,
          ri.price_value_score,
          ri.maturity_score::numeric,
          ri.community_score,
          ri.documentation_score
        ) >= 75 then 'try'
        when public.tool_radar_score(
          ri.developer_value_score::numeric,
          ri.adoption_score,
          ri.updates_score,
          ri.price_value_score,
          ri.maturity_score::numeric,
          ri.community_score,
          ri.documentation_score
        ) >= 60 then 'watch'
        when public.tool_radar_score(
          ri.developer_value_score::numeric,
          ri.adoption_score,
          ri.updates_score,
          ri.price_value_score,
          ri.maturity_score::numeric,
          ri.community_score,
          ri.documentation_score
        ) >= 40 then 'low_priority'
        else 'ignore'
      end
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
  'Repos/skills/mcp/llm: trend×0.40 + value×0.45 + (100−hype)×0.15. Videos: impact×0.60 + relevance×0.40. Tools: formula tool_radar_score; BREAKOUT solo si is_breakout.';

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
  ri.acceleration,
  ri.short_description,
  ri.pricing_url,
  ri.docs_url,
  ri.changelog_url,
  ri.github_url,
  ri.official_domain,
  ri.pricing_labels,
  ri.free_available,
  ri.free_type,
  ri.free_plan_name,
  ri.free_limit_value,
  ri.free_limit_unit,
  ri.free_limit_period,
  ri.free_limit_text,
  ri.cheapest_paid_price,
  ri.cheapest_paid_currency,
  ri.cheapest_paid_period,
  ri.self_hosted,
  ri.byok,
  ri.is_open_source,
  ri.pricing_verified_at,
  ri.publish_status,
  ri.needs_review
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

create or replace view public.tool_verification as
select
  ri.id as tool_id,
  public.tool_verification_status(
    ri.pricing_verified_at,
    exists (
      select 1
      from public.tool_sources as s
      where s.tool_id = ri.id
        and s.authoritative
        and s.status in ('error', 'source_unavailable')
    ),
    now()
  ) as verification_status,
  ri.pricing_verified_at,
  ri.pricing_source_url
from public.radar_items as ri
where ri.type = 'tool';

comment on view public.tool_verification is
  'Estado de frescura derivado. SOURCE_UNAVAILABLE si un source autoritativo falló.';

create or replace view public.tool_plan_changes as
select
  curr.tool_id,
  curr.plan_slug,
  curr.captured_at,
  curr.price,
  prev.price as previous_price,
  curr.currency,
  curr.free_limit_value,
  prev.free_limit_value as previous_free_limit_value,
  case
    when prev.price is not null and prev.price > 0 and curr.price is not null then
      round(((curr.price - prev.price) / prev.price) * 100, 2)
    else null
  end as price_change_percentage,
  case
    when prev.free_limit_value is not null and prev.free_limit_value > 0
      and curr.free_limit_value is not null then
      round(
        ((curr.free_limit_value - prev.free_limit_value) / prev.free_limit_value) * 100,
        2
      )
    else null
  end as free_limit_change_percentage,
  curr.source_url
from public.tool_plan_snapshots as curr
left join lateral (
  select
    p.price,
    p.free_limit_value
  from public.tool_plan_snapshots as p
  where p.tool_id = curr.tool_id
    and p.plan_slug = curr.plan_slug
    and p.captured_at < curr.captured_at
  order by p.captured_at desc
  limit 1
) as prev on true;

comment on view public.tool_plan_changes is
  'Último snapshot vs el anterior del mismo plan_slug. % null si el previo es 0 o falta.';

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
          when 'tool' then coalesce(
            public.radar_slugify(coalesce(official_domain, name)),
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
        and ri.type <> 'tool'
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
    where ri.type <> 'tool'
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
  'Slugs faltantes. Vídeos: seo_indexable false. Tools: no pisa seo_indexable (usar refresh_tool_seo).';

create or replace function public.refresh_tool_seo()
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
      coalesce(
        public.radar_slugify(coalesce(official_domain, name)),
        public.radar_slugify(name),
        'tool-' || substr(id::text, 1, 8)
      ) as base_slug
    from public.radar_items
    where type = 'tool'
      and slug is null
  ),
  ranked as (
    select
      id,
      base_slug,
      row_number() over (partition by base_slug order by id) as rn
    from base
  )
  update public.radar_items as ri
  set
    slug = case when ranked.rn = 1 then ranked.base_slug else ranked.base_slug || '-' || ranked.rn::text end,
    content_updated_at = coalesce(ri.content_updated_at, now())
  from ranked
  where ri.id = ranked.id;

  update public.radar_items as ri
  set
    seo_indexable = (
      ri.publish_status = 'published'
      and coalesce(ri.needs_review, false) = false
      and ri.slug is not null
      and char_length(trim(coalesce(ri.short_description, ri.description, ''))) >= 20
      and coalesce(nullif(ri.pricing_url, ''), nullif(ri.url, '')) is not null
      and (
        ri.pricing_verified_at is not null
        or cardinality(coalesce(ri.pricing_labels, '{}'::text[])) > 0
      )
    ),
    content_updated_at = coalesce(ri.content_updated_at, now())
  where ri.type = 'tool';

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

comment on function public.refresh_tool_seo() is
  'Indexa Tools solo con contenido verificado suficiente. No usa el umbral genérico de trend/value.';

alter table public.tool_categories enable row level security;
alter table public.tool_aliases enable row level security;
alter table public.tool_plans enable row level security;
alter table public.tool_plan_snapshots enable row level security;
alter table public.tool_sources enable row level security;
alter table public.tool_source_revisions enable row level security;
alter table public.tool_events enable row level security;
alter table public.tool_relations enable row level security;

grant select on table public.tool_categories to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_categories to service_role;
grant select on table public.tool_aliases to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_aliases to service_role;
grant select on table public.tool_plans to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_plans to service_role;
grant select on table public.tool_plan_snapshots to anon, authenticated, service_role;
grant select, insert, delete on table public.tool_plan_snapshots to service_role;
grant select on table public.tool_sources to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_sources to service_role;
grant select on table public.tool_source_revisions to anon, authenticated, service_role;
grant select, insert, delete on table public.tool_source_revisions to service_role;
grant select on table public.tool_events to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_events to service_role;
grant select on table public.tool_relations to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tool_relations to service_role;

grant select on table public.radar_catalog to anon, authenticated, service_role;
grant select on table public.radar_scores to anon, authenticated, service_role;
grant select on table public.youtube_video_radar to anon, authenticated, service_role;
grant select on table public.tool_verification to anon, authenticated, service_role;
grant select on table public.tool_plan_changes to anon, authenticated, service_role;

grant execute on function public.tool_radar_score(numeric, numeric, numeric, numeric, numeric, numeric, numeric)
  to anon, authenticated, service_role;
grant execute on function public.tool_verification_status(timestamptz, boolean, timestamptz)
  to anon, authenticated, service_role;
grant execute on function public.refresh_radar_seo() to service_role;
grant execute on function public.refresh_tool_seo() to service_role;
