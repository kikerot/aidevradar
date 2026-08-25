-- Explicit alternative pairs only. Same category. Bidirectional so either slug shows the other.

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool'
 and b.slug in ('aider', 'opencode', 'claude-code')
where a.type = 'tool' and a.slug = 'cline'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool'
 and b.slug in ('cline', 'opencode', 'claude-code')
where a.type = 'tool' and a.slug = 'aider'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool'
 and b.slug in ('cline', 'aider', 'claude-code')
where a.type = 'tool' and a.slug = 'opencode'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool'
 and b.slug in ('cline', 'aider', 'opencode')
where a.type = 'tool' and a.slug = 'claude-code'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool' and b.slug = 'langfuse'
where a.type = 'tool' and a.slug = 'langsmith'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool' and b.slug = 'langsmith'
where a.type = 'tool' and a.slug = 'langfuse'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool' and b.slug = 'windsurf'
where a.type = 'tool' and a.slug = 'cursor'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );

insert into public.tool_relations (tool_id, related_tool_id, relation_type)
select a.id, b.id, 'alternative'
from public.radar_items as a
join public.radar_items as b
  on b.type = 'tool' and b.slug = 'cursor'
where a.type = 'tool' and a.slug = 'windsurf'
  and not exists (
    select 1 from public.tool_relations as r
    where r.tool_id = a.id and r.related_tool_id = b.id and r.relation_type = 'alternative'
  );
