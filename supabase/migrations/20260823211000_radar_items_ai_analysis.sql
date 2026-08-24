alter table public.radar_items
  add column if not exists category text,
  add column if not exists problem_solved text,
  add column if not exists target_user text,
  add column if not exists why_it_matters text,
  add column if not exists maturity_score integer,
  add column if not exists developer_value_score integer,
  add column if not exists hype_risk integer,
  add column if not exists recommendation text,
  add column if not exists recommendation_reason text,
  add column if not exists analyzed_at timestamptz,
  add column if not exists main_use_cases jsonb;

comment on column public.radar_items.ai_summary is
  'Resumen del analista LLM. No es el Trend Score.';
comment on column public.radar_items.developer_value_score is
  'Valor práctico para developers (0-100). ai_score se iguala a este valor.';
comment on column public.radar_items.recommendation is
  'try | watch | ignore. Lo decide el LLM; la tendencia no.';
