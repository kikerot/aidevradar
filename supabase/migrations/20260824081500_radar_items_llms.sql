alter table public.radar_items
  alter column first_seen set default now();

alter table public.radar_items
  alter column last_seen set default now();

alter table public.radar_items
  add column if not exists provider text,
  add column if not exists canonical_slug text,
  add column if not exists context_length bigint,
  add column if not exists model_created_at timestamptz,
  add column if not exists input_modalities jsonb,
  add column if not exists output_modalities jsonb,
  add column if not exists supported_parameters jsonb,
  add column if not exists is_deprecated boolean default false,
  add column if not exists knowledge_cutoff text,
  add column if not exists supports_tools boolean default false,
  add column if not exists supports_reasoning boolean default false,
  add column if not exists supports_structured_outputs boolean default false;

alter table public.radar_items
  alter column is_free set default false;

comment on column public.radar_items.first_seen is
  'Primera vez que el radar vio el ítem. Default now(); n8n no lo envía.';
comment on column public.radar_items.last_seen is
  'Última ejecución que tocó el ítem. El trigger lo refresca en UPDATE.';
comment on column public.radar_items.provider is
  'Proveedor del modelo (openai, anthropic, google, qwen...).';
comment on column public.radar_items.canonical_slug is
  'Slug estable de OpenRouter.';
comment on column public.radar_items.price_input is
  'Precio actual de input por 1M tokens (snapshot del ítem).';
comment on column public.radar_items.price_output is
  'Precio actual de output por 1M tokens (snapshot del ítem).';

alter table public.radar_metrics
  add column if not exists price_input_per_million numeric,
  add column if not exists price_output_per_million numeric,
  add column if not exists context_length bigint,
  add column if not exists weekly_rank integer,
  add column if not exists available boolean default true;

comment on column public.radar_metrics.price_input_per_million is
  'Precio input USD / 1M tokens ese día.';
comment on column public.radar_metrics.price_output_per_million is
  'Precio output USD / 1M tokens ese día.';
comment on column public.radar_metrics.weekly_rank is
  'Posición en OpenRouter sort=top-weekly ese día.';

create or replace view public.llm_price_changes as
with history as (
  select
    rm.item_id,
    rm.metric_date,
    rm.price_input_per_million,
    rm.price_output_per_million,
    lag(rm.price_input_per_million) over (
      partition by rm.item_id
      order by rm.metric_date
    ) as previous_input_price,
    lag(rm.price_output_per_million) over (
      partition by rm.item_id
      order by rm.metric_date
    ) as previous_output_price
  from public.radar_metrics as rm
  join public.radar_items as ri
    on ri.id = rm.item_id
  where ri.type = 'llm'
)
select
  h.*,
  ri.name,
  ri.provider,
  ri.external_id,
  h.price_input_per_million - h.previous_input_price as input_price_change,
  h.price_output_per_million - h.previous_output_price as output_price_change,
  case
    when h.previous_input_price > 0 then
      round(
        ((h.price_input_per_million - h.previous_input_price) / h.previous_input_price) * 100,
        2
      )
    else null
  end as input_price_change_percentage,
  case
    when h.previous_output_price > 0 then
      round(
        ((h.price_output_per_million - h.previous_output_price) / h.previous_output_price) * 100,
        2
      )
    else null
  end as output_price_change_percentage
from history as h
join public.radar_items as ri
  on ri.id = h.item_id;

comment on view public.llm_price_changes is
  'Cambio diario de precios LLM (lag). Negativo = bajada.';

create or replace view public.llm_new_today as
select *
from public.radar_items
where type = 'llm'
  and first_seen::date = (timezone('Europe/Madrid', now()))::date;

comment on view public.llm_new_today is
  'LLMs vistos por primera vez hoy (Europe/Madrid).';

create or replace view public.llm_new_free_today as
select *
from public.radar_items
where type = 'llm'
  and coalesce(is_free, false) = true
  and first_seen::date = (timezone('Europe/Madrid', now()))::date;

comment on view public.llm_new_free_today is
  'LLMs gratuitos nuevos hoy.';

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
    pc.input_price_change_percentage
  from public.radar_metrics as rm
  join public.radar_items as ri
    on ri.id = rm.item_id
  left join public.llm_price_changes as pc
    on pc.item_id = rm.item_id
   and pc.metric_date = rm.metric_date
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
  'LLM Radar Score v1: 30% weekly rank, 20% novedad, 20% precio, 10% bajada, 5% tools, 5% reasoning, 5% JSON, 5% contexto. Sin LLM.';

grant select on table public.llm_price_changes to service_role;
grant select on table public.llm_new_today to service_role;
grant select on table public.llm_new_free_today to service_role;
grant select on table public.llm_trending to service_role;
