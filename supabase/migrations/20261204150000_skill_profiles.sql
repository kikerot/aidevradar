-- Skill detail enrichment: use-case category + supported agent systems.
alter table public.radar_items
  add column if not exists skill_topic text,
  add column if not exists skill_systems text[] not null default '{}';

comment on column public.radar_items.skill_topic is
  'Topic slug from skills.sh (e.g. design, testing, agent-workflows).';
comment on column public.radar_items.skill_systems is
  'Agent systems explicitly supported or detected in the skill docs (claude, gemini, grok, opencode, codex, cursor).';
