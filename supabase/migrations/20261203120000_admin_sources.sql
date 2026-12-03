-- Admin-managed ingestion sources: YouTube channels and search queries.
-- The collector reads active rows from these tables instead of hard-coded lists.

create table if not exists public.youtube_channels (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null unique,
  handle text,
  name text not null,
  language text not null default 'es',
  active boolean not null default true,
  priority integer not null default 100,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.youtube_queries (
  id uuid primary key default gen_random_uuid(),
  query text not null unique,
  language text not null default 'es',
  active boolean not null default true,
  priority integer not null default 100,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.youtube_channels is
  'Canales de YouTube que el colector revisa. Gestionables desde /ops/sources.';
comment on table public.youtube_queries is
  'Búsquedas de YouTube que el colector ejecuta. Gestionables desde /ops/sources.';

insert into public.youtube_channels (channel_id, handle, name, language, priority)
values
  ('UC8LeXCWOalN8SxlrPcG-PaQ', 'midudev', 'midudev', 'es', 10),
  ('UC4FHiPgS1KXkUMx3dxBUtPg', 'HolaMundoDev', 'HolaMundo', 'es', 20),
  ('UCxPD7bsocoAMq8Dj18kmGyQ', 'mouredev', 'MoureDev', 'es', 30),
  ('UCX9NJ471o7Wie1DQe94RVIg', 'Fazt', 'Fazt', 'es', 40),
  ('UCMn28O1sQGochG94HdlthbA', 'FaztCode', 'Fazt Code', 'es', 50),
  ('UCVsiHnTNORDqa9558-x9RSw', 'FatzDev', 'Fatz Dev', 'es', 60),
  ('UCl5-lvQyfILb-l2abPk4Ntg', 'la_inteligencia_artificial', 'Inteligencia Artificial', 'es', 70),
  ('UCOTko-zmnQTcOxSRdg5_uOQ', 'dotCSVlab', 'Dot CSV Lab', 'es', 80),
  ('UCy5znSnfMsDwaLlROnZ7Qbg', 'DotCSV', 'Dot CSV', 'es', 90)
on conflict (channel_id) do nothing;

insert into public.youtube_queries (query, language, priority)
values
  ('tutorial OR "how to" OR guía ("Claude Code" OR Cursor OR Copilot OR Codex)', 'es', 10),
  ('("agent skills" OR "Claude skills" OR MCP) (tutorial OR explainer OR "how to" OR guía)', 'es', 20),
  ('("Gemini" OR "OpenAI" OR Claude) (modelo OR model OR API) (novedades OR release OR tutorial OR "how to")', 'es', 30),
  ('n8n (tutorial OR "how to" OR guía OR MCP OR agent OR automatización OR automation)', 'es', 40),
  ('("local LLM" OR Ollama OR "coding agent") (tutorial OR setup OR "how to" OR guía)', 'es', 50)
on conflict (query) do nothing;

create index if not exists youtube_channels_active_priority_idx
  on public.youtube_channels (active, priority, name);
create index if not exists youtube_queries_active_priority_idx
  on public.youtube_queries (active, priority);

alter table public.youtube_channels enable row level security;
alter table public.youtube_queries enable row level security;

revoke all on table public.youtube_channels from anon, authenticated;
revoke all on table public.youtube_queries from anon, authenticated;
grant select, insert, update, delete on table public.youtube_channels to service_role;
grant select, insert, update, delete on table public.youtube_queries to service_role;
