-- Motor de datos de radar-ai: catálogo actual + histórico diario.

create table public.radar_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  source text not null,
  url text not null,
  description text,
  is_free boolean,
  is_open_source boolean,
  stars integer,
  downloads integer,
  price_input numeric,
  price_output numeric,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  trend_score numeric,
  ai_score numeric,
  ai_summary text,
  recommended boolean not null default false,

  constraint radar_items_type_check
    check (type in ('repo', 'skill', 'mcp', 'llm')),
  constraint radar_items_url_unique unique (url)
);

comment on table public.radar_items is
  'Estado actual de cada ítem del radar (repo, skill, mcp, llm).';
comment on column public.radar_items.url is
  'URL canónica. Clave natural para upserts desde n8n.';
comment on column public.radar_items.first_seen is
  'Primera vez que el motor vio el ítem. No se sobrescribe.';
comment on column public.radar_items.last_seen is
  'Última vez que una fuente actualizó el ítem.';

create table public.radar_metrics (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.radar_items (id) on delete cascade,
  date date not null,
  stars integer,
  downloads integer,
  price_input numeric,
  price_output numeric,
  created_at timestamptz not null default now(),

  constraint radar_metrics_item_date_unique unique (item_id, date)
);

comment on table public.radar_metrics is
  'Snapshot diario por ítem. Una fila por (item_id, date) para calcular deltas 24h.';
comment on column public.radar_metrics.item_id is
  'FK a radar_items.id (uuid), no al nombre.';

create index radar_items_type_idx on public.radar_items (type);
create index radar_items_source_idx on public.radar_items (source);
create index radar_items_recommended_idx on public.radar_items (recommended);
create index radar_items_trend_score_idx on public.radar_items (trend_score desc nulls last);
create index radar_items_last_seen_idx on public.radar_items (last_seen desc);

create index radar_metrics_item_date_idx
  on public.radar_metrics (item_id, date desc);

create or replace function public.touch_radar_item_last_seen()
returns trigger
language plpgsql
as $$
begin
  new.first_seen = old.first_seen;
  new.last_seen = now();
  return new;
end;
$$;

create trigger radar_items_touch_last_seen
before update on public.radar_items
for each row
execute function public.touch_radar_item_last_seen();

create or replace view public.radar_metrics_daily_delta as
select
  today.item_id,
  today.date,
  today.stars as stars_today,
  yesterday.stars as stars_yesterday,
  today.stars - yesterday.stars as stars_delta,
  case
    when yesterday.stars is null or yesterday.stars = 0 then null
    else round(((today.stars - yesterday.stars)::numeric / yesterday.stars) * 100, 2)
  end as stars_delta_pct,
  today.downloads as downloads_today,
  yesterday.downloads as downloads_yesterday,
  today.downloads - yesterday.downloads as downloads_delta,
  case
    when yesterday.downloads is null or yesterday.downloads = 0 then null
    else round(((today.downloads - yesterday.downloads)::numeric / yesterday.downloads) * 100, 2)
  end as downloads_delta_pct,
  today.price_input as price_input_today,
  yesterday.price_input as price_input_yesterday,
  today.price_output as price_output_today,
  yesterday.price_output as price_output_yesterday
from public.radar_metrics as today
left join public.radar_metrics as yesterday
  on yesterday.item_id = today.item_id
 and yesterday.date = today.date - 1;

comment on view public.radar_metrics_daily_delta is
  'Cambio día a día (ayer vs hoy) para tendencia: delta absoluto y porcentual.';

alter table public.radar_items enable row level security;
alter table public.radar_metrics enable row level security;

grant select, insert, update, delete on table public.radar_items to service_role;
grant select, insert, update, delete on table public.radar_metrics to service_role;
grant select on table public.radar_metrics_daily_delta to service_role;
