-- Umbral SEO por tipo: MCP/skills no alcanzaban trend≥60.
-- MCP: trend≥45 + copy≥80 + url. Skill: installs≥1000 + copy≥80 (hoy 0, sin resumen).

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

  with next as (
    select
      ri.id,
      (
        ri.slug is not null
        and coalesce(ri.is_duplicate, false) = false
        and coalesce(ri.is_deprecated, false) = false
        and coalesce(ri.url, '') <> ''
        and case ri.type
          when 'mcp' then
            coalesce(rs.trend_score, 0) >= 45
            and char_length(trim(coalesce(
              nullif(ri.ai_summary, ''),
              nullif(ri.description, ''),
              nullif(ri.why_it_matters, ''),
              ''
            ))) >= 80
          when 'skill' then
            coalesce(ri.installs, 0) >= 1000
            and char_length(trim(coalesce(
              nullif(ri.ai_summary, ''),
              nullif(ri.description, ''),
              nullif(ri.why_it_matters, ''),
              ''
            ))) >= 80
          else
            coalesce(rs.trend_score, 0) >= 60
            or coalesce(rs.developer_value_score, 0) >= 60
            or coalesce(ri.recommendation, '') = 'try'
        end
      ) as indexable
    from public.radar_items as ri
    join public.radar_scores as rs on rs.id = ri.id
  )
  update public.radar_items as ri
  set
    seo_indexable = next.indexable,
    seo_title = coalesce(
      ri.seo_title,
      ri.name || ': tendencias, crecimiento y análisis para developers'
    ),
    seo_description = coalesce(
      ri.seo_description,
      left(
        coalesce(
          nullif(ri.ai_summary, ''),
          nullif(ri.description, ''),
          'Sigue el crecimiento, el valor para developers y el Radar Score de ' || ri.name || ' en AI Dev Radar.'
        ),
        160
      )
    ),
    content_updated_at = case
      when ri.content_updated_at is null then now()
      when next.indexable is distinct from coalesce(ri.seo_indexable, false) then now()
      else ri.content_updated_at
    end
  from next
  where ri.id = next.id;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

comment on function public.refresh_radar_seo() is
  'Genera slugs faltantes y marca seo_indexable: repo/llm (trend≥60 o value≥60 o try); mcp (trend≥45, copy≥80, url); skill (installs≥1000 y copy≥80). Títulos SEO en español.';

select public.refresh_radar_seo();
