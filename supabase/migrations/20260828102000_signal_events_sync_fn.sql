-- Phase 2: idempotent signal_events sync from existing event sources.

create or replace function public.sync_signal_events_since(p_since timestamptz)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer := 0;
  v_n integer;
begin
  -- tool_events → signal_events
  insert into public.signal_events as se (
    source_table,
    source_id,
    signal_type,
    entity_type,
    entity_id,
    entity_slug,
    title,
    summary,
    magnitude,
    detected_at,
    verified,
    locale_payload,
    updated_at
  )
  select
    'tool_events'::text,
    te.id::text,
    case te.event_type
      when 'PRICE_DECREASE' then 'price_drop'
      when 'PRICE_INCREASE' then 'price_increase'
      when 'FREE_LIMIT_DECREASE' then 'free_tier_reduced'
      when 'FREE_LIMIT_INCREASE' then 'free_tier_improved'
      when 'NEW_FREE_PLAN' then 'free_tier_improved'
      when 'FREE_PLAN_REMOVED' then 'free_tier_reduced'
      when 'MAJOR_RELEASE' then 'new_release'
      when 'FEATURE_RELEASE' then 'new_release'
      when 'NEW_PAID_PLAN' then 'new_release'
      when 'DEPRECATION' then 'losing_momentum'
      else 'new_release'
    end,
    'tool'::text,
    ri.id,
    ri.slug,
    coalesce(nullif(trim(te.title), ''), ri.name),
    te.summary,
    te.percentage_change,
    coalesce(te.effective_at, te.detected_at),
    coalesce(te.verified, false),
    jsonb_build_object('event_type', te.event_type),
    now()
  from public.tool_events as te
  join public.radar_items as ri on ri.id = te.tool_id
  where coalesce(te.effective_at, te.detected_at) >= p_since
  on conflict (source_table, source_id) do update set
    signal_type = excluded.signal_type,
    entity_type = excluded.entity_type,
    entity_id = excluded.entity_id,
    entity_slug = excluded.entity_slug,
    title = excluded.title,
    summary = excluded.summary,
    magnitude = excluded.magnitude,
    detected_at = excluded.detected_at,
    verified = excluded.verified,
    locale_payload = excluded.locale_payload,
    updated_at = now();

  get diagnostics v_n = row_count;
  v_total := v_total + v_n;

  -- llm_price_changes → signal_events (input or output move, pick larger abs %)
  insert into public.signal_events as se (
    source_table,
    source_id,
    signal_type,
    entity_type,
    entity_id,
    entity_slug,
    title,
    summary,
    magnitude,
    detected_at,
    verified,
    locale_payload,
    updated_at
  )
  select
    'llm_price_changes'::text,
    pc.item_id::text || ':' || pc.metric_date::text,
    case
      when coalesce(abs(pc.input_price_change_percentage), 0) >= coalesce(abs(pc.output_price_change_percentage), 0)
        then case
          when pc.input_price_change_percentage < -0.5 then 'price_drop'
          when pc.input_price_change_percentage > 0.5 then 'price_increase'
          else null
        end
      else case
        when pc.output_price_change_percentage < -0.5 then 'price_drop'
        when pc.output_price_change_percentage > 0.5 then 'price_increase'
        else null
      end
    end,
    'llm'::text,
    ri.id,
    ri.slug,
    ri.name,
    case
      when coalesce(abs(pc.input_price_change_percentage), 0) >= coalesce(abs(pc.output_price_change_percentage), 0)
        then 'Input tokens: ' || coalesce(pc.input_price_change_percentage::text, '?') || '%'
      else 'Output tokens: ' || coalesce(pc.output_price_change_percentage::text, '?') || '%'
    end,
    case
      when coalesce(abs(pc.input_price_change_percentage), 0) >= coalesce(abs(pc.output_price_change_percentage), 0)
        then pc.input_price_change_percentage
      else pc.output_price_change_percentage
    end,
    (pc.metric_date::timestamptz at time zone 'Europe/Madrid'),
    true,
    jsonb_build_object(
      'input_pct', pc.input_price_change_percentage,
      'output_pct', pc.output_price_change_percentage
    ),
    now()
  from public.llm_price_changes as pc
  join public.radar_items as ri on ri.id = pc.item_id
  where pc.metric_date >= (p_since at time zone 'Europe/Madrid')::date
    and (
      (pc.input_price_change_percentage is not null and abs(pc.input_price_change_percentage) >= 0.5)
      or (pc.output_price_change_percentage is not null and abs(pc.output_price_change_percentage) >= 0.5)
    )
    and (
      case
        when coalesce(abs(pc.input_price_change_percentage), 0) >= coalesce(abs(pc.output_price_change_percentage), 0)
          then pc.input_price_change_percentage
        else pc.output_price_change_percentage
      end is not null
      and abs(
        case
          when coalesce(abs(pc.input_price_change_percentage), 0) >= coalesce(abs(pc.output_price_change_percentage), 0)
            then pc.input_price_change_percentage
          else pc.output_price_change_percentage
        end
      ) >= 0.5
    )
  on conflict (source_table, source_id) do update set
    signal_type = excluded.signal_type,
    entity_type = excluded.entity_type,
    entity_id = excluded.entity_id,
    entity_slug = excluded.entity_slug,
    title = excluded.title,
    summary = excluded.summary,
    magnitude = excluded.magnitude,
    detected_at = excluded.detected_at,
    verified = excluded.verified,
    locale_payload = excluded.locale_payload,
    updated_at = now();

  get diagnostics v_n = row_count;
  v_total := v_total + v_n;

  -- radar_growth → adoption_spike / accelerating / cooling / losing_momentum
  insert into public.signal_events as se (
    source_table,
    source_id,
    signal_type,
    entity_type,
    entity_id,
    entity_slug,
    title,
    summary,
    magnitude,
    detected_at,
    verified,
    locale_payload,
    updated_at
  )
  select
    'radar_growth'::text,
    rg.item_id::text || ':' || rg.metric_date::text,
    case
      when rg.growth_percentage >= 25 then 'adoption_spike'
      when rg.growth_percentage >= 12 then 'accelerating'
      when rg.growth_percentage <= -15 then 'cooling'
      when coalesce(rg.stars_gained, 0) <= -30 then 'losing_momentum'
      else null
    end,
    ri.type::text,
    ri.id,
    ri.slug,
    ri.name,
    case
      when rg.growth_percentage is not null then rg.growth_percentage::text || '% growth'
      when rg.stars_gained is not null then '+' || rg.stars_gained::text || ' stars'
      else null
    end,
    coalesce(rg.growth_percentage, rg.stars_gained),
    (rg.metric_date::timestamptz at time zone 'Europe/Madrid'),
    false,
    jsonb_build_object('stars_gained', rg.stars_gained, 'growth_pct', rg.growth_percentage),
    now()
  from public.radar_growth as rg
  join public.radar_items as ri on ri.id = rg.item_id
  where rg.metric_date >= (p_since at time zone 'Europe/Madrid')::date
    and ri.type in ('repo', 'skill', 'mcp', 'llm')
    and (
      rg.growth_percentage >= 25
      or (rg.growth_percentage >= 12 and rg.growth_percentage < 25)
      or rg.growth_percentage <= -15
      or coalesce(rg.stars_gained, 0) <= -30
    )
  on conflict (source_table, source_id) do update set
    signal_type = excluded.signal_type,
    entity_type = excluded.entity_type,
    entity_id = excluded.entity_id,
    entity_slug = excluded.entity_slug,
    title = excluded.title,
    summary = excluded.summary,
    magnitude = excluded.magnitude,
    detected_at = excluded.detected_at,
    verified = excluded.verified,
    locale_payload = excluded.locale_payload,
    updated_at = now();

  get diagnostics v_n = row_count;
  v_total := v_total + v_n;

  -- news_stories → breakout / new_release (impact floor 60)
  insert into public.signal_events as se (
    source_table,
    source_id,
    signal_type,
    entity_type,
    entity_id,
    entity_slug,
    title,
    summary,
    magnitude,
    detected_at,
    verified,
    locale_payload,
    updated_at
  )
  select
    'news_stories'::text,
    ns.id::text,
    case when coalesce(ns.is_breakout, false) then 'breakout' else 'new_release' end,
    'news'::text,
    null,
    ns.slug,
    coalesce(nullif(trim(ns.display_title), ''), ns.original_title, ns.slug),
    coalesce(ns.summary_es, ns.summary_en),
    ns.news_impact_score,
    coalesce(ns.published_at, ns.discovered_at),
    true,
    jsonb_build_object(
      'impact', ns.news_impact_score,
      'category', ns.category
    ),
    now()
  from public.news_stories as ns
  where coalesce(ns.published_at, ns.discovered_at) >= p_since
    and ns.news_impact_score >= 60
    and coalesce(nullif(trim(ns.display_title), ''), ns.original_title) is not null
  on conflict (source_table, source_id) do update set
    signal_type = excluded.signal_type,
    entity_type = excluded.entity_type,
    entity_id = excluded.entity_id,
    entity_slug = excluded.entity_slug,
    title = excluded.title,
    summary = excluded.summary,
    magnitude = excluded.magnitude,
    detected_at = excluded.detected_at,
    verified = excluded.verified,
    locale_payload = excluded.locale_payload,
    updated_at = now();

  get diagnostics v_n = row_count;
  v_total := v_total + v_n;

  return v_total;
end;
$$;

comment on function public.sync_signal_events_since(timestamptz) is
  'Idempotent upsert into signal_events from tool_events, llm_price_changes, radar_growth, news_stories since timestamp.';

grant execute on function public.sync_signal_events_since(timestamptz) to service_role;
