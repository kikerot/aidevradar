-- Phase 2: unified signal_events read model.

create table if not exists public.signal_events (
  id uuid primary key default gen_random_uuid(),
  source_table text not null,
  source_id text not null,
  signal_type text not null,
  entity_type text not null,
  entity_id uuid references public.radar_items (id) on delete set null,
  entity_slug text,
  title text not null,
  summary text,
  magnitude numeric,
  detected_at timestamptz not null,
  verified boolean not null default false,
  locale_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint signal_events_source_unique unique (source_table, source_id)
);

create index if not exists signal_events_detected_at_idx
  on public.signal_events (detected_at desc);

create index if not exists signal_events_entity_idx
  on public.signal_events (entity_type, entity_id);

create index if not exists signal_events_type_idx
  on public.signal_events (signal_type);

comment on table public.signal_events is
  'Denormalized change/signal feed. Populated by sync_signal_events_since() from tool_events, llm_price_changes, radar_growth, news_stories.';

alter table public.signal_events enable row level security;

grant select on table public.signal_events to anon, authenticated, service_role;
grant insert, update, delete on table public.signal_events to service_role;
