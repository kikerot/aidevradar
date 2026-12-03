-- Phase 0 trust: analysis lifecycle columns on radar_items

alter table public.radar_items
  add column if not exists analysis_status text not null default 'pending',
  add column if not exists breakout_reasons text[],
  add column if not exists last_confidence_at timestamptz;

alter table public.radar_items
  drop constraint if exists radar_items_analysis_status_check;

alter table public.radar_items
  add constraint radar_items_analysis_status_check
  check (analysis_status in ('complete', 'pending', 'failed'));

comment on column public.radar_items.analysis_status is
  'LLM/enrichment lifecycle: complete | pending | failed. Set by n8n collectors.';
