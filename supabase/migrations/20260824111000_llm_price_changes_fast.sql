-- Get Price Changes (Daily Builder) y llm_trending no deben escanear todo el historial.
-- LATERAL + foto anterior permite empujar metric_date al snapshot actual.

create index if not exists radar_metrics_metric_date_idx
  on public.radar_metrics (metric_date desc);

create or replace view public.llm_price_changes as
select
  today.item_id,
  today.metric_date,
  today.price_input_per_million,
  today.price_output_per_million,
  prev.price_input_per_million as previous_input_price,
  prev.price_output_per_million as previous_output_price,
  ri.name,
  ri.provider,
  ri.external_id,
  today.price_input_per_million - prev.price_input_per_million as input_price_change,
  today.price_output_per_million - prev.price_output_per_million as output_price_change,
  case
    when prev.price_input_per_million > 0 then
      round(
        ((today.price_input_per_million - prev.price_input_per_million)
          / prev.price_input_per_million) * 100,
        2
      )
    else null
  end as input_price_change_percentage,
  case
    when prev.price_output_per_million > 0 then
      round(
        ((today.price_output_per_million - prev.price_output_per_million)
          / prev.price_output_per_million) * 100,
        2
      )
    else null
  end as output_price_change_percentage
from public.radar_metrics as today
join public.radar_items as ri
  on ri.id = today.item_id
 and ri.type = 'llm'
left join lateral (
  select
    p.price_input_per_million,
    p.price_output_per_million
  from public.radar_metrics as p
  where p.item_id = today.item_id
    and p.metric_date < today.metric_date
  order by p.metric_date desc
  limit 1
) as prev on true;

comment on view public.llm_price_changes is
  'Cambio de precio vs la foto anterior del mismo modelo. metric_date filtra la foto actual (LATERAL), no el historial completo.';

create or replace view public.llm_trending as
with latest as (
  select
    rm.item_id,
    rm.metric_date,
    rm.price_input_per_million,
    rm.price_output_per_million,
    rm.context_length,
    rm.weekly_rank,
    ri.name,
    ri.provider,
    ri.external_id,
    ri.first_seen,
    ri.is_free,
    ri.supports_tools,
    ri.supports_reasoning,
    ri.supports_structured_outputs,
    extract(day from now() - ri.first_seen) as age_days,
    case
      when prev.price_input_per_million > 0 then
        round(
          ((rm.price_input_per_million - prev.price_input_per_million)
            / prev.price_input_per_million) * 100,
          2
        )
      else null
    end as input_price_change_percentage
  from public.radar_metrics as rm
  join public.radar_items as ri
    on ri.id = rm.item_id
  left join lateral (
    select p.price_input_per_million
    from public.radar_metrics as p
    where p.item_id = rm.item_id
      and p.metric_date < rm.metric_date
    order by p.metric_date desc
    limit 1
  ) as prev on true
  where ri.type = 'llm'
    and rm.metric_date = (timezone('Europe/Madrid', now()))::date
),
scored as (
  select
    *,
    case
      when weekly_rank is null then 0
      else greatest(1 - (weekly_rank - 1) / 99.0, 0) * 30
    end as popularity_score,
    greatest(1 - least(coalesce(age_days, 90), 90) / 90.0, 0) * 20 as recency_score,
    greatest(0, 20 - least(coalesce(price_input_per_million, 20), 20)) as value_score,
    case
      when coalesce(input_price_change_percentage, 0) < 0
        then least(abs(input_price_change_percentage) / 50.0, 1) * 10
      else 0
    end as drop_score,
    case when coalesce(supports_tools, false) then 5 else 0 end as tools_score,
    case when coalesce(supports_reasoning, false) then 5 else 0 end as reasoning_score,
    case when coalesce(supports_structured_outputs, false) then 5 else 0 end as structured_score,
    least(coalesce(context_length, 0) / 1000000.0, 1) * 5 as context_score
  from latest
)
select
  *,
  round(
    (
      popularity_score + recency_score + value_score + drop_score
      + tools_score + reasoning_score + structured_score + context_score
    )::numeric,
    2
  ) as trend_score,
  case
    when (
      popularity_score + recency_score + value_score + drop_score
      + tools_score + reasoning_score + structured_score + context_score
    ) >= 85 then 'Must Watch'
    when (
      popularity_score + recency_score + value_score + drop_score
      + tools_score + reasoning_score + structured_score + context_score
    ) >= 70 then 'Trending'
    when (
      popularity_score + recency_score + value_score + drop_score
      + tools_score + reasoning_score + structured_score + context_score
    ) >= 50 then 'Rising'
    else 'Stable'
  end as trend_status
from scored;

comment on view public.llm_trending is
  'LLM Radar Score v1. Precio anterior por LATERAL (sin unir llm_price_changes).';
