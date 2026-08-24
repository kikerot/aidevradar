-- Textos SEO por defecto en español. No toca slugs ni indexabilidad.

create or replace function public.refresh_radar_seo()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer := 0;
begin
  with base as (
    select
      id,
      type,
      coalesce(
        case type
          when 'repo' then coalesce(
            public.radar_slugify(split_part(name, '/', 2)),
            public.radar_slugify(replace(name, '/', '-'))
          )
          when 'skill' then coalesce(
            public.radar_slugify(split_part(external_id, '/', 3)),
            public.radar_slugify(split_part(external_id, '/', 2)),
            public.radar_slugify(name)
          )
          when 'mcp' then coalesce(
            public.radar_slugify(replace(coalesce(external_id, name), '.', '-')),
            public.radar_slugify(name)
          )
          else coalesce(
            public.radar_slugify(replace(coalesce(canonical_slug, external_id, name), '/', '-')),
            public.radar_slugify(name)
          )
        end,
        'item-' || substr(id::text, 1, 8)
      ) as base_slug
    from public.radar_items
    where slug is null
  ),
  ranked as (
    select
      id,
      type,
      base_slug,
      row_number() over (partition by type, base_slug order by id) as rn
    from base
  )
  update public.radar_items as ri
  set
    slug = case when ranked.rn = 1 then ranked.base_slug else ranked.base_slug || '-' || ranked.rn::text end,
    content_updated_at = coalesce(ri.content_updated_at, now())
  from ranked
  where ri.id = ranked.id;

  update public.radar_items as ri
  set
    seo_indexable = (
      coalesce(rs.trend_score, 0) >= 60
      or coalesce(rs.developer_value_score, 0) >= 60
      or coalesce(ri.recommendation, '') = 'try'
    ),
    seo_title = coalesce(
      ri.seo_title,
      ri.name || ': tendencias, crecimiento y análisis para developers'
    ),
    seo_description = coalesce(
      ri.seo_description,
      left(
        coalesce(
          ri.ai_summary,
          ri.description,
          'Sigue el crecimiento, el valor para developers y el Radar Score de ' || ri.name || '.'
        ),
        160
      )
    ),
    content_updated_at = case
      when ri.content_updated_at is null then now()
      when (
        coalesce(rs.trend_score, 0) >= 60
        or coalesce(rs.developer_value_score, 0) >= 60
        or coalesce(ri.recommendation, '') = 'try'
      ) is distinct from coalesce(ri.seo_indexable, false) then now()
      else ri.content_updated_at
    end
  from public.radar_scores as rs
  where rs.id = ri.id;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

comment on function public.refresh_radar_seo() is
  'Genera slugs faltantes y marca seo_indexable (trend≥60 o value≥60 o recommendation=try). Títulos SEO en español.';

update public.radar_items
set seo_title = name || ': tendencias, crecimiento y análisis para developers'
where seo_title like '%: Trends, Growth & AI Developer Analysis';

update public.radar_items
set seo_description = left(
  'Sigue el crecimiento, el valor para developers y el Radar Score de ' || name || '.',
  160
)
where seo_description like 'Track % growth, developer value and AI Radar score.';
