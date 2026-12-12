-- Read-only production diagnostic. Run before applying any SEO policy migration.
select type, seo_indexable, count(*) as urls
from public.radar_items
where slug is not null
group by type, seo_indexable
order by type, seo_indexable;

select ri.type, ri.slug, ri.seo_indexable, rs.trend_score,
       rs.developer_value_score, ri.installs, ri.content_updated_at,
       char_length(trim(coalesce(nullif(ri.ai_summary,''), nullif(ri.description,''), nullif(ri.why_it_matters,''),''))) as copy_length,
       ri.is_duplicate, ri.is_deprecated
from public.radar_items ri
left join public.radar_scores rs on rs.id = ri.id
where ri.slug = 'io-clipwright-mcp'
   or (ri.seo_indexable is false and ri.type <> 'video' and ri.slug is not null)
order by ri.content_updated_at desc nulls last
limit 300;

-- Confirm the actual deployed function matches the repository.
select pg_get_functiondef('public.refresh_radar_seo()'::regprocedure);
