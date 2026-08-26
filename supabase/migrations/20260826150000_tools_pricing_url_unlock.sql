-- Align authoritative pricing URLs and unlock empty pricing extracts.
-- Cursor / Claude product plans / n8n cloud pricing pages confirmed reachable
-- with literal prices from the VPS fetcher (2026-08-26).

update public.radar_items
set pricing_url = 'https://cursor.com/pricing',
    content_updated_at = now()
where type = 'tool' and slug = 'cursor';

update public.radar_items
set pricing_url = 'https://claude.com/pricing',
    content_updated_at = now()
where type = 'tool' and slug = 'claude-code';

update public.radar_items
set pricing_url = 'https://n8n.io/pricing/',
    content_updated_at = now()
where type = 'tool' and slug = 'n8n';

update public.tool_sources as s
set
  url = i.pricing_url,
  content_hash = null,
  region_hash = null,
  previous_content_hash = null,
  previous_region_hash = null,
  status = 'ok',
  parse_status = null,
  error_message = null,
  last_checked_at = null
from public.radar_items as i
where s.tool_id = i.id
  and s.source_type = 'pricing'
  and i.type = 'tool'
  and i.slug in ('cursor', 'claude-code', 'n8n');

-- Unlock other seed tools stuck with hashes but zero plans (same root cause).
update public.tool_sources as s
set
  content_hash = null,
  region_hash = null,
  previous_content_hash = null,
  previous_region_hash = null,
  status = 'ok',
  parse_status = null
where s.source_type = 'pricing'
  and s.active
  and not exists (
    select 1 from public.tool_plans p where p.tool_id = s.tool_id and p.active
  );
