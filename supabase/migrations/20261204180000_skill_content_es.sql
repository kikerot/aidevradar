-- Spanish editorial content for agent skills.
alter table public.radar_items
  add column if not exists ai_summary_es text,
  add column if not exists why_it_matters_es text,
  add column if not exists main_use_cases_es jsonb;

comment on column public.radar_items.ai_summary_es is
  'Spanish summary shown when the site locale is es. Falls back to ai_summary.';
comment on column public.radar_items.why_it_matters_es is
  'Spanish why-it-matters text shown when the site locale is es.';
comment on column public.radar_items.main_use_cases_es is
  'Spanish use cases (jsonb array) shown when the site locale is es.';
