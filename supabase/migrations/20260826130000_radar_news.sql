-- Developer AI News Intelligence (additive).
-- Do NOT alter radar_items.type check — News has its own tables.

-- Keep weights in sync with ai-development-radar/lib/news/constants.ts (35/25/25/15).
create or replace function public.news_impact_score(
  r numeric,
  a numeric,
  t numeric,
  n numeric,
  bonus numeric default 0
) returns numeric
language sql
immutable
as $$
  select round(
    least(
      100::numeric,
      (
        least(greatest(coalesce(r, 0), 0), 100) * 0.35
        + least(greatest(coalesce(a, 0), 0), 100) * 0.25
        + least(greatest(coalesce(t, 0), 0), 100) * 0.25
        + least(greatest(coalesce(n, 0), 0), 100) * 0.15
        + least(greatest(coalesce(bonus, 0), 0), 10)
      )
    ),
    2
  );
$$;

comment on function public.news_impact_score(numeric, numeric, numeric, numeric, numeric) is
  'News Impact: R35 + A25 + T25 + N15 + community bonus 0–10. Keep in sync with lib/news/constants.ts (35/25/25/15).';

create or replace function public.news_radar_status(
  score numeric,
  is_breakout boolean default false
) returns text
language sql
immutable
as $$
  select case
    when score is null then 'ignore'
    when score >= 95 and coalesce(is_breakout, false) then 'breakout'
    when score >= 90 then 'must_know'
    when score >= 75 then 'important'
    when score >= 60 then 'watch'
    when score >= 40 then 'low_priority'
    else 'ignore'
  end;
$$;

comment on function public.news_radar_status(numeric, boolean) is
  'Display status bands; ≥95 + is_breakout → breakout. Aligned with lib/news/status.ts.';

-- Editorial complete + impact ≥75 + primary_url present (NEWS_INDEXABLE_FLOOR).
create or replace function public.news_seo_eligible(
  news_impact numeric,
  summary_es text,
  summary_en text,
  why_it_matters_es text,
  why_it_matters_en text,
  primary_url text
) returns boolean
language sql
immutable
as $$
  select
    coalesce(news_impact, 0) >= 75
    and nullif(btrim(coalesce(primary_url, '')), '') is not null
    and nullif(btrim(coalesce(summary_es, '')), '') is not null
    and nullif(btrim(coalesce(summary_en, '')), '') is not null
    and nullif(btrim(coalesce(why_it_matters_es, '')), '') is not null
    and nullif(btrim(coalesce(why_it_matters_en, '')), '') is not null;
$$;

comment on function public.news_seo_eligible(numeric, text, text, text, text, text) is
  'seo_indexable helper: impact ≥75, editorial complete (4 fields), primary_url set. Mirror lib/news/status.ts newsSeoEligible.';

create table if not exists public.news_categories (
  slug text primary key,
  label_en text not null,
  label_es text not null,
  sort_order integer not null default 100,
  active boolean not null default true
);

comment on table public.news_categories is
  'Taxonomía central de News (no constantes de UI). Independiente de tool_categories.';

create table if not exists public.news_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  domain text not null,
  source_type text not null,
  fetch_method text not null,
  source_url text,
  feed_url text,
  category_hint text references public.news_categories (slug) on delete set null,
  authority_tier text not null,
  authority_score numeric not null default 20,
  language text not null default 'en',
  active boolean not null default false,
  poll_interval_minutes integer not null default 60,
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_failure_at timestamptz,
  consecutive_failures integer not null default 0,
  etag text,
  last_modified text,
  last_status text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_sources_slug_unique unique (slug),
  constraint news_sources_source_type_check
    check (source_type in ('official', 'specialist', 'community', 'general')),
  constraint news_sources_fetch_method_check
    check (fetch_method in ('RSS', 'ATOM', 'API', 'HTML', 'COMMUNITY_API')),
  constraint news_sources_authority_tier_check
    check (authority_tier in ('official', 'specialist', 'general', 'community', 'unknown')),
  constraint news_sources_authority_score_check
    check (authority_score >= 0 and authority_score <= 100),
  constraint news_sources_last_status_check
    check (
      last_status is null
      or last_status in (
        'ok', 'FETCH_FAILED', 'PARSE_FAILED', 'RATE_LIMITED',
        'SOURCE_UNAVAILABLE', 'INVALID_RESPONSE', 'NOT_MODIFIED'
      )
    )
);

create unique index if not exists news_sources_domain_method_feed_uidx
  on public.news_sources (domain, fetch_method, feed_url)
  where feed_url is not null;

comment on table public.news_sources is
  'Catálogo único del collector. No auto-DELETE ni auto-desactivar en V1.';
comment on column public.news_sources.domain is
  'Host registrable para allowlist SSRF (sin www.).';
comment on column public.news_sources.authority_score is
  'Default por tier: official 95, specialist 80, general 55, community 25, unknown 20 (lib/news/constants.ts).';

create table if not exists public.news_stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  original_title text not null,
  display_title text not null,
  primary_source_id uuid references public.news_sources (id) on delete set null,
  primary_url text,
  category text not null references public.news_categories (slug),
  published_at timestamptz,
  discovered_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  summary_es text,
  summary_en text,
  why_it_matters_es text,
  why_it_matters_en text,
  key_facts jsonb,
  affected_areas text[],
  developer_relevance_score numeric,
  technical_impact_score numeric,
  novelty_score numeric,
  source_authority_score numeric,
  community_score numeric,
  community_bonus numeric not null default 0,
  news_impact_score numeric not null default 0,
  radar_status text not null default 'ignore',
  is_breakout boolean not null default false,
  is_featured boolean not null default false,
  seo_indexable boolean not null default false,
  content_language text,
  story_fingerprint text,
  breakout_flags jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_stories_slug_unique unique (slug),
  constraint news_stories_radar_status_check
    check (radar_status in (
      'ignore', 'low_priority', 'watch', 'important', 'must_know', 'breakout'
    )),
  constraint news_stories_community_bonus_check
    check (community_bonus >= 0 and community_bonus <= 10)
);

create index if not exists news_stories_published_at_idx
  on public.news_stories (published_at desc);

create index if not exists news_stories_impact_idx
  on public.news_stories (news_impact_score desc);

create index if not exists news_stories_category_published_idx
  on public.news_stories (category, published_at desc);

create index if not exists news_stories_seo_indexable_idx
  on public.news_stories (seo_indexable);

create index if not exists news_stories_fingerprint_idx
  on public.news_stories (story_fingerprint)
  where story_fingerprint is not null;

create index if not exists news_stories_primary_url_idx
  on public.news_stories (primary_url)
  where primary_url is not null;

comment on table public.news_stories is
  'Evento canónico de News. Listing público: impact ≥60 y status ≠ ignore.';
comment on column public.news_stories.story_fingerprint is
  'Lookup only; merge if equal fingerprint AND |Δ published_at| < 12h in app. No global unique.';
comment on column public.news_stories.is_featured is
  'Reservado; V1 no usa para ranking.';

create table if not exists public.news_mentions (
  id uuid primary key default gen_random_uuid(),
  news_story_id uuid not null references public.news_stories (id) on delete cascade,
  source_id uuid not null references public.news_sources (id),
  title text not null,
  url text not null,
  normalized_url text not null,
  published_at timestamptz,
  discovered_at timestamptz not null default now(),
  is_primary boolean not null default false,
  source_role text not null,
  external_id text,
  raw_metadata jsonb,
  created_at timestamptz not null default now(),
  constraint news_mentions_source_role_check
    check (source_role in ('PRIMARY', 'DISCOVERY', 'ANALYSIS', 'COMMUNITY')),
  constraint news_mentions_source_url_unique unique (source_id, normalized_url)
);

create unique index if not exists news_mentions_source_external_uidx
  on public.news_mentions (source_id, external_id)
  where external_id is not null;

create unique index if not exists news_mentions_primary_per_story_uidx
  on public.news_mentions (news_story_id)
  where is_primary = true;

create index if not exists news_mentions_story_idx
  on public.news_mentions (news_story_id);

comment on table public.news_mentions is
  'Menciones por fuente. raw_metadata acotado; nunca HTML completo del artículo.';
comment on column public.news_mentions.normalized_url is
  'Escrito por n8n/app (news_normalize es application-side).';

create table if not exists public.news_metrics (
  id bigserial primary key,
  news_story_id uuid not null references public.news_stories (id) on delete cascade,
  captured_at timestamptz not null default now(),
  -- date_trunc on timestamptz is STABLE; pin UTC for IMMUTABLE generated cols.
  snapshot_hour timestamptz generated always as (
    ((date_trunc('hour', (captured_at at time zone 'UTC'))) at time zone 'UTC')
  ) stored,
  hn_item_id text,
  hn_points integer,
  hn_comments integer,
  hn_rank integer,
  community_velocity numeric,
  payload jsonb,
  constraint news_metrics_story_hour_unique unique (news_story_id, snapshot_hour)
);

create index if not exists news_metrics_story_captured_idx
  on public.news_metrics (news_story_id, captured_at desc);

comment on table public.news_metrics is
  'Snapshots horarios de comunidad (insert-only). Misma hora = skip (idempotente).';

create or replace function public.deny_news_metrics_update()
returns trigger
language plpgsql
as $$
begin
  raise exception 'news_metrics are insert-only; payload updates are forbidden';
end;
$$;

drop trigger if exists news_metrics_immutable on public.news_metrics;
create trigger news_metrics_immutable
before update on public.news_metrics
for each row
execute function public.deny_news_metrics_update();

create table if not exists public.news_ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  workflow text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running',
  sources_processed integer not null default 0,
  sources_ok integer not null default 0,
  sources_failed integer not null default 0,
  entries_discovered integer not null default 0,
  mentions_inserted integer not null default 0,
  duplicates integer not null default 0,
  stories_created integer not null default 0,
  stories_updated integer not null default 0,
  ai_analyses integer not null default 0,
  high_signal integer not null default 0,
  breakouts integer not null default 0,
  hn_matches integer not null default 0,
  revalidated boolean not null default false,
  errors jsonb,
  metadata jsonb,
  constraint news_ingestion_runs_workflow_check
    check (workflow in ('collector', 'signal_refresh')),
  constraint news_ingestion_runs_status_check
    check (status in ('running', 'ok', 'partial', 'failed'))
);

create index if not exists news_ingestion_runs_started_idx
  on public.news_ingestion_runs (started_at desc);

comment on table public.news_ingestion_runs is
  'Ops only. No PII. No lectura pública.';

create table if not exists public.news_story_entities (
  id uuid primary key default gen_random_uuid(),
  news_story_id uuid not null references public.news_stories (id) on delete cascade,
  item_id uuid not null references public.radar_items (id) on delete cascade,
  confidence numeric,
  evidence text,
  constraint news_story_entities_pair_unique unique (news_story_id, item_id)
);

create index if not exists news_story_entities_item_idx
  on public.news_story_entities (item_id);

comment on table public.news_story_entities is
  'Vínculo opcional story ↔ radar_items publicados. Mostrar si confidence ≥ 0.8.';

-- Seeds: categories
insert into public.news_categories (slug, label_en, label_es, sort_order) values
  ('ai-hardware', 'AI Hardware', 'Hardware de IA', 10),
  ('developer-platforms', 'Developer Platforms', 'Plataformas para developers', 20),
  ('ai-infrastructure', 'AI Infrastructure', 'Infraestructura de IA', 30),
  ('agents-standards', 'Agents & Standards', 'Agentes y estándares', 40),
  ('cloud-ai', 'Cloud AI', 'IA en la nube', 50),
  ('ai-security', 'AI Security', 'Seguridad de IA', 60),
  ('open-source', 'Open Source', 'Código abierto', 70),
  ('industry', 'Industry', 'Industria', 80),
  ('research-to-production', 'Research to Production', 'De investigación a producción', 90),
  ('developer-tools', 'Developer Tools', 'Herramientas para developers', 100),
  ('other-technical', 'Other Technical', 'Otro técnico', 900)
on conflict (slug) do nothing;

-- Seeds: sources — HN active COMMUNITY_API; other families inactive (needs manual URL).
insert into public.news_sources (
  name, slug, domain, source_type, fetch_method,
  source_url, feed_url, category_hint,
  authority_tier, authority_score, language, active, poll_interval_minutes, notes
) values
  (
    'Hacker News', 'hacker-news', 'hacker-news.firebaseio.com',
    'community', 'COMMUNITY_API',
    'https://hacker-news.firebaseio.com/v0/topstories.json',
    'https://hacker-news.firebaseio.com/v0/topstories.json',
    'other-technical',
    'community', 25, 'en', true, 60,
    'Also newstories.json and item/{id}.json. Signal-refresh primary; collector may no-op.'
  ),
  (
    'Apple Newsroom', 'apple-newsroom', 'apple.com',
    'official', 'RSS', null, null, 'industry',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Apple Developer', 'apple-developer', 'apple.com',
    'official', 'RSS', null, null, 'developer-platforms',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'NVIDIA Developer', 'nvidia-developer', 'nvidia.com',
    'official', 'RSS', null, null, 'ai-hardware',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'AMD ROCm', 'amd-rocm', 'amd.com',
    'official', 'RSS', null, null, 'ai-hardware',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Intel AI', 'intel-ai', 'intel.com',
    'official', 'RSS', null, null, 'ai-hardware',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Qualcomm Developer', 'qualcomm-developer', 'qualcomm.com',
    'official', 'RSS', null, null, 'ai-hardware',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'OpenAI', 'openai', 'openai.com',
    'official', 'RSS', null, null, 'developer-platforms',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Anthropic', 'anthropic', 'anthropic.com',
    'official', 'RSS', null, null, 'developer-platforms',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Google Developers', 'google-developers', 'google.com',
    'official', 'RSS', null, null, 'developer-platforms',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Google Cloud', 'google-cloud', 'cloud.google.com',
    'official', 'RSS', null, null, 'cloud-ai',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Microsoft Developer', 'microsoft-developer', 'microsoft.com',
    'official', 'RSS', null, null, 'developer-platforms',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Azure', 'azure', 'microsoft.com',
    'official', 'RSS', null, null, 'cloud-ai',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'AWS', 'aws', 'amazon.com',
    'official', 'RSS', null, null, 'cloud-ai',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'GitHub Blog', 'github-blog', 'github.blog',
    'official', 'RSS', null, null, 'developer-tools',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Cloudflare', 'cloudflare', 'cloudflare.com',
    'official', 'RSS', null, null, 'ai-infrastructure',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'Hugging Face', 'huggingface', 'huggingface.co',
    'official', 'RSS', null, null, 'open-source',
    'official', 95, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'InfoQ', 'infoq', 'infoq.com',
    'specialist', 'RSS', null, null, 'developer-tools',
    'specialist', 80, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'ServeTheHome', 'servethehome', 'servethehome.com',
    'specialist', 'RSS', null, null, 'ai-hardware',
    'specialist', 80, 'en', false, 60, 'Needs manual URL'
  ),
  (
    'SemiAnalysis', 'semianalysis', 'semianalysis.com',
    'specialist', 'RSS', null, null, 'industry',
    'specialist', 80, 'en', false, 60, 'Needs manual URL (public only)'
  )
on conflict (slug) do nothing;

alter table public.news_categories enable row level security;
alter table public.news_sources enable row level security;
alter table public.news_stories enable row level security;
alter table public.news_mentions enable row level security;
alter table public.news_metrics enable row level security;
alter table public.news_ingestion_runs enable row level security;
alter table public.news_story_entities enable row level security;

grant select on table public.news_categories to anon, authenticated, service_role;
grant select, insert, update, delete on table public.news_categories to service_role;

grant select on table public.news_sources to anon, authenticated, service_role;
grant select, insert, update, delete on table public.news_sources to service_role;

grant select on table public.news_stories to anon, authenticated, service_role;
grant select, insert, update, delete on table public.news_stories to service_role;

grant select on table public.news_mentions to anon, authenticated, service_role;
grant select, insert, update, delete on table public.news_mentions to service_role;

grant select on table public.news_metrics to anon, authenticated, service_role;
grant select, insert, delete on table public.news_metrics to service_role;
grant usage, select on sequence public.news_metrics_id_seq to service_role;

grant select, insert, update, delete on table public.news_ingestion_runs to service_role;

grant select on table public.news_story_entities to anon, authenticated, service_role;
grant select, insert, update, delete on table public.news_story_entities to service_role;

grant execute on function public.news_impact_score(numeric, numeric, numeric, numeric, numeric)
  to anon, authenticated, service_role;
grant execute on function public.news_radar_status(numeric, boolean)
  to anon, authenticated, service_role;
grant execute on function public.news_seo_eligible(numeric, text, text, text, text, text)
  to anon, authenticated, service_role;
