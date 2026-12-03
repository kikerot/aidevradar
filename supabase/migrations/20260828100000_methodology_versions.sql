-- Phase 2: public methodology versioning (trust docs).

create table if not exists public.methodology_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  effective_at timestamptz not null,
  published_at timestamptz not null default now(),
  changelog_es text not null default '',
  changelog_en text not null default '',
  weights_snapshot jsonb not null default '{}'::jsonb,
  is_current boolean not null default false
);

create unique index if not exists methodology_versions_one_current_idx
  on public.methodology_versions (is_current)
  where is_current = true;

comment on table public.methodology_versions is
  'Published scoring methodology versions. One row with is_current=true.';

-- Seed v1.0.0 — weights mirror production constants at publish time.
insert into public.methodology_versions (
  version,
  effective_at,
  published_at,
  changelog_es,
  changelog_en,
  weights_snapshot,
  is_current
)
values (
  '1.0.0',
  timestamptz '2026-08-26 00:00:00+02',
  now(),
  'Versión inicial: documentación pública de Radar Score, confianza de datos, Breakout fail-closed y taxonomía de señales unificada.',
  'Initial release: public Radar Score docs, data confidence, fail-closed Breakout, and unified signal taxonomy.',
  jsonb_build_object(
    'toolScoreWeights', jsonb_build_object(
      'usefulness', 30, 'adoption', 20, 'updates', 15,
      'priceValue', 15, 'maturity', 10, 'community', 5, 'documentation', 5
    ),
    'catalogScoreWeights', jsonb_build_object(
      'repoMcpLlmSkill', jsonb_build_object('trend', 40, 'developerValue', 45, 'antiHype', 15),
      'video', jsonb_build_object('impact', 60, 'relevance', 40)
    ),
    'newsImpactWeights', jsonb_build_object(
      'developerRelevance', 35, 'sourceAuthority', 25,
      'technicalImpact', 25, 'novelty', 15, 'communityBonusCap', 10
    ),
    'youtubeRadarWeights', jsonb_build_object('impact', 60, 'relevance', 40),
    'youtubeImpactWeights', jsonb_build_object(
      'viewsPerHour', 30, 'growth', 20, 'engagement', 15,
      'channel', 15, 'recency', 10, 'relevance', 10
    )
  ),
  true
)
on conflict (version) do update set
  is_current = excluded.is_current,
  weights_snapshot = excluded.weights_snapshot,
  changelog_es = excluded.changelog_es,
  changelog_en = excluded.changelog_en;

alter table public.methodology_versions enable row level security;

grant select on table public.methodology_versions to anon, authenticated, service_role;
