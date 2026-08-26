-- Identity + official URLs only. No prices, limits, trials, or feature lists.

insert into public.tool_categories (slug, label_en, label_es, sort_order) values
  ('ai-ide', 'AI IDE', 'IDE de IA', 10),
  ('coding-agent', 'Coding Agent', 'Agente de código', 20),
  ('coding-assistant', 'Coding Assistant', 'Asistente de código', 30),
  ('app-builder', 'App Builder', 'Constructor de apps', 40),
  ('ui-generator', 'UI Generator', 'Generador de UI', 50),
  ('automation', 'Automation', 'Automatización', 60),
  ('ai-search', 'AI Search', 'Búsqueda IA', 70),
  ('research', 'Research', 'Investigación', 80),
  ('knowledge-management', 'Knowledge Management', 'Gestión del conocimiento', 90),
  ('agent-platform', 'Agent Platform', 'Plataforma de agentes', 100),
  ('agent-observability', 'Agent Observability', 'Observabilidad de agentes', 110),
  ('llm-infrastructure', 'LLM Infrastructure', 'Infraestructura LLM', 120),
  ('local-ai', 'Local AI', 'IA local', 130),
  ('testing', 'Testing', 'Testing', 140),
  ('debugging', 'Debugging', 'Depuración', 150),
  ('developer-productivity', 'Developer Productivity', 'Productividad', 160),
  ('data', 'Data', 'Datos', 170),
  ('api-backend', 'API / Backend', 'API / Backend', 180),
  ('documentation', 'Documentation', 'Documentación', 190),
  ('devops', 'DevOps', 'DevOps', 200),
  ('other', 'Other', 'Otro', 900)
on conflict (slug) do nothing;

insert into public.radar_items (
  name,
  type,
  source,
  url,
  slug,
  external_id,
  official_domain,
  category,
  pricing_url,
  docs_url,
  changelog_url,
  github_url,
  publish_status,
  seo_indexable,
  needs_review,
  short_description
) values
  (
    'Cursor', 'tool', 'seed', 'https://cursor.com', 'cursor', 'tool:cursor.com',
    'cursor.com', 'ai-ide', 'https://cursor.com/pricing', 'https://cursor.com/docs',
    'https://cursor.com/changelog', null, 'published', false, false,
    'AI IDE for software developers'
  ),
  (
    'Claude Code', 'tool', 'seed', 'https://code.claude.com', 'claude-code', 'tool:code.claude.com',
    'code.claude.com', 'coding-agent', 'https://claude.com/pricing',
    'https://docs.anthropic.com/en/docs/claude-code',
    'https://github.com/anthropics/claude-code/releases',
    'https://github.com/anthropics/claude-code', 'published', false, false,
    'Anthropic coding agent in the terminal'
  ),
  (
    'OpenCode', 'tool', 'seed', 'https://opencode.ai', 'opencode', 'tool:opencode.ai',
    'opencode.ai', 'coding-agent', 'https://opencode.ai', 'https://opencode.ai/docs',
    null, 'https://github.com/sst/opencode', 'published', false, false,
    'Open-source coding agent'
  ),
  (
    'GitHub Copilot', 'tool', 'seed', 'https://github.com/features/copilot', 'github-copilot',
    'tool:github.com/features/copilot', 'github.com', 'coding-assistant',
    'https://github.com/features/copilot#pricing',
    'https://docs.github.com/en/copilot', null, null, 'published', false, false,
    'GitHub coding assistant'
  ),
  (
    'Cline', 'tool', 'seed', 'https://cline.bot', 'cline', 'tool:cline.bot',
    'cline.bot', 'coding-agent', 'https://cline.bot', 'https://docs.cline.bot',
    null, 'https://github.com/cline/cline', 'published', false, false,
    'Open-source coding agent'
  ),
  (
    'Aider', 'tool', 'seed', 'https://aider.chat', 'aider', 'tool:aider.chat',
    'aider.chat', 'coding-agent', 'https://aider.chat', 'https://aider.chat/docs',
    'https://aider.chat/HISTORY.html', 'https://github.com/Aider-AI/aider',
    'published', false, false, 'AI pair programming in the terminal'
  ),
  (
    'OpenHands', 'tool', 'seed', 'https://openhands.dev', 'openhands', 'tool:openhands.dev',
    'openhands.dev', 'coding-agent', 'https://openhands.dev',
    'https://docs.openhands.dev', null, 'https://github.com/All-Hands-AI/OpenHands',
    'published', false, false, 'Open-source software development agent'
  ),
  (
    'Windsurf', 'tool', 'seed', 'https://windsurf.com', 'windsurf', 'tool:windsurf.com',
    'windsurf.com', 'ai-ide', 'https://windsurf.com/pricing', 'https://docs.windsurf.com',
    'https://windsurf.com/changelog', null, 'published', false, false,
    'AI IDE from Codeium'
  ),
  (
    'Devin', 'tool', 'seed', 'https://devin.ai', 'devin', 'tool:devin.ai',
    'devin.ai', 'coding-agent', 'https://devin.ai', 'https://docs.devin.ai',
    null, null, 'published', false, false, 'Autonomous software engineering agent'
  ),
  (
    'Replit', 'tool', 'seed', 'https://replit.com', 'replit', 'tool:replit.com',
    'replit.com', 'app-builder', 'https://replit.com/pricing', 'https://docs.replit.com',
    'https://blog.replit.com', null, 'published', false, false,
    'Cloud IDE and app builder'
  ),
  (
    'Lovable', 'tool', 'seed', 'https://lovable.dev', 'lovable', 'tool:lovable.dev',
    'lovable.dev', 'app-builder', 'https://lovable.dev/pricing', 'https://docs.lovable.dev',
    'https://lovable.dev/changelog', null, 'published', false, false,
    'AI app builder'
  ),
  (
    'v0', 'tool', 'seed', 'https://v0.dev', 'v0', 'tool:v0.dev',
    'v0.dev', 'ui-generator', 'https://v0.dev/pricing', 'https://v0.dev/docs',
    'https://v0.dev/changelog', null, 'published', false, false,
    'AI UI generator from Vercel'
  ),
  (
    'NotebookLM', 'tool', 'seed', 'https://notebooklm.google.com', 'notebooklm',
    'tool:notebooklm.google.com', 'notebooklm.google.com', 'knowledge-management',
    'https://notebooklm.google.com', 'https://support.google.com/notebooklm',
    null, null, 'published', false, false, 'Google research notebook'
  ),
  (
    'Perplexity', 'tool', 'seed', 'https://www.perplexity.ai', 'perplexity',
    'tool:perplexity.ai', 'perplexity.ai', 'ai-search',
    'https://www.perplexity.ai/pro', 'https://docs.perplexity.ai',
    null, null, 'published', false, false, 'AI search for research'
  ),
  (
    'n8n', 'tool', 'seed', 'https://n8n.io', 'n8n', 'tool:n8n.io',
    'n8n.io', 'automation', 'https://n8n.io/pricing/', 'https://docs.n8n.io',
    'https://docs.n8n.io/release-notes', 'https://github.com/n8n-io/n8n',
    'published', false, false, 'Workflow automation for developers'
  ),
  (
    'LangSmith', 'tool', 'seed', 'https://smith.langchain.com', 'langsmith',
    'tool:smith.langchain.com', 'smith.langchain.com', 'agent-observability',
    'https://www.langchain.com/pricing', 'https://docs.smith.langchain.com',
    'https://changelog.langchain.com', null, 'published', false, false,
    'LangChain observability platform'
  ),
  (
    'Langfuse', 'tool', 'seed', 'https://langfuse.com', 'langfuse', 'tool:langfuse.com',
    'langfuse.com', 'agent-observability', 'https://langfuse.com/pricing',
    'https://langfuse.com/docs', 'https://github.com/langfuse/langfuse/releases',
    'https://github.com/langfuse/langfuse', 'published', false, false,
    'Open-source LLM observability'
  )
on conflict (source, external_id) where external_id is not null do nothing;

insert into public.tool_aliases (tool_id, alias_type, alias_value)
select id, 'domain', official_domain
from public.radar_items
where type = 'tool' and source = 'seed' and official_domain is not null
on conflict (alias_type, alias_value) do nothing;

insert into public.tool_aliases (tool_id, alias_type, alias_value)
select id, 'name', 'cursor' from public.radar_items where slug = 'cursor' and type = 'tool'
union all
select id, 'name', 'claude-code' from public.radar_items where slug = 'claude-code' and type = 'tool'
union all
select id, 'name', 'anthropic-claude-code' from public.radar_items where slug = 'claude-code' and type = 'tool'
union all
select id, 'name', 'opencode' from public.radar_items where slug = 'opencode' and type = 'tool'
union all
select id, 'name', 'github-copilot' from public.radar_items where slug = 'github-copilot' and type = 'tool'
union all
select id, 'name', 'copilot' from public.radar_items where slug = 'github-copilot' and type = 'tool'
union all
select id, 'name', 'cline' from public.radar_items where slug = 'cline' and type = 'tool'
union all
select id, 'name', 'aider' from public.radar_items where slug = 'aider' and type = 'tool'
union all
select id, 'name', 'openhands' from public.radar_items where slug = 'openhands' and type = 'tool'
union all
select id, 'name', 'windsurf' from public.radar_items where slug = 'windsurf' and type = 'tool'
union all
select id, 'name', 'devin' from public.radar_items where slug = 'devin' and type = 'tool'
union all
select id, 'name', 'replit' from public.radar_items where slug = 'replit' and type = 'tool'
union all
select id, 'name', 'lovable' from public.radar_items where slug = 'lovable' and type = 'tool'
union all
select id, 'name', 'v0' from public.radar_items where slug = 'v0' and type = 'tool'
union all
select id, 'name', 'notebooklm' from public.radar_items where slug = 'notebooklm' and type = 'tool'
union all
select id, 'name', 'perplexity' from public.radar_items where slug = 'perplexity' and type = 'tool'
union all
select id, 'name', 'n8n' from public.radar_items where slug = 'n8n' and type = 'tool'
union all
select id, 'name', 'langsmith' from public.radar_items where slug = 'langsmith' and type = 'tool'
union all
select id, 'name', 'langfuse' from public.radar_items where slug = 'langfuse' and type = 'tool'
on conflict (alias_type, alias_value) do nothing;

insert into public.tool_aliases (tool_id, alias_type, alias_value)
select id, 'github', 'anthropics/claude-code'
from public.radar_items where slug = 'claude-code' and type = 'tool'
union all
select id, 'github', 'sst/opencode'
from public.radar_items where slug = 'opencode' and type = 'tool'
union all
select id, 'github', 'cline/cline'
from public.radar_items where slug = 'cline' and type = 'tool'
union all
select id, 'github', 'aider-ai/aider'
from public.radar_items where slug = 'aider' and type = 'tool'
union all
select id, 'github', 'all-hands-ai/openhands'
from public.radar_items where slug = 'openhands' and type = 'tool'
union all
select id, 'github', 'n8n-io/n8n'
from public.radar_items where slug = 'n8n' and type = 'tool'
union all
select id, 'github', 'langfuse/langfuse'
from public.radar_items where slug = 'langfuse' and type = 'tool'
on conflict (alias_type, alias_value) do nothing;

insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
select id, 'homepage', url, true, true, 'ok'
from public.radar_items
where type = 'tool' and source = 'seed'
on conflict (tool_id, source_type) do nothing;

insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
select id, 'pricing', pricing_url, true, true, 'ok'
from public.radar_items
where type = 'tool' and source = 'seed' and pricing_url is not null
on conflict (tool_id, source_type) do nothing;

insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
select id, 'docs', docs_url, true, true, 'ok'
from public.radar_items
where type = 'tool' and source = 'seed' and docs_url is not null
on conflict (tool_id, source_type) do nothing;

insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
select id, 'changelog', changelog_url, true, true, 'ok'
from public.radar_items
where type = 'tool' and source = 'seed' and changelog_url is not null
on conflict (tool_id, source_type) do nothing;

insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
select id, 'github', github_url, true, true, 'ok'
from public.radar_items
where type = 'tool' and source = 'seed' and github_url is not null
on conflict (tool_id, source_type) do nothing;
