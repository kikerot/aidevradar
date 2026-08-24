-- SEO: slugs, indexación selectiva, catálogo público y RLS de lectura.

alter table public.radar_items
  add column if not exists slug text,
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists seo_indexable boolean not null default false,
  add column if not exists content_updated_at timestamptz;

comment on column public.radar_items.slug is
  'Slug estable por tipo. URLs: /repositories/{slug}, /skills/{slug}, /mcp/{slug}, /models/{slug}.';
comment on column public.radar_items.seo_indexable is
  'Solo true entra en sitemap e index. El resto puede existir con noindex,follow.';
comment on column public.radar_items.content_updated_at is
  'lastmod para sitemap. Se toca al generar slug o al cambiar indexabilidad.';

create unique index if not exists radar_items_type_slug_unique
  on public.radar_items (type, slug)
  where slug is not null;

create or replace function public.radar_slugify(input text)
returns text
language sql
immutable
as $$
  select nullif(
    trim(both '-' from regexp_replace(
      regexp_replace(lower(coalesce(input, '')), '[^a-z0-9]+', '-', 'g'),
      '-+', '-', 'g'
    )),
    ''
  );
$$;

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
      ri.name || ': Trends, Growth & AI Developer Analysis'
    ),
    seo_description = coalesce(
      ri.seo_description,
      left(
        coalesce(
          ri.ai_summary,
          ri.description,
          'Track ' || ri.name || ' growth, developer value and AI Radar score.'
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
  'Genera slugs faltantes y marca seo_indexable (trend≥60 o value≥60 o recommendation=try).';

select public.refresh_radar_seo();

create or replace view public.radar_catalog as
select
  ri.id,
  ri.name,
  ri.type,
  ri.source,
  ri.url,
  ri.slug,
  ri.seo_title,
  ri.seo_description,
  ri.seo_indexable,
  ri.content_updated_at,
  ri.description,
  ri.ai_summary,
  ri.why_it_matters,
  ri.main_use_cases,
  ri.stars,
  ri.forks,
  ri.installs,
  ri.language,
  ri.provider,
  ri.context_length,
  ri.price_input,
  ri.price_output,
  ri.is_free,
  ri.supports_tools,
  ri.supports_reasoning,
  ri.supports_structured_outputs,
  ri.recommendation,
  ri.category,
  ri.first_seen,
  ri.external_id,
  ri.canonical_slug,
  ri.install_url,
  ri.version,
  ri.is_remote,
  rs.trend_score,
  rs.developer_value_score,
  rs.hype_risk,
  rs.radar_score,
  rs.radar_priority,
  rt.stars_gained,
  rt.growth_percentage as stars_growth_percentage,
  sg.installs_gained,
  sg.growth_percentage as installs_growth_percentage,
  lt.weekly_rank,
  lt.price_input_per_million,
  lt.price_output_per_million
from public.radar_items as ri
join public.radar_scores as rs
  on rs.id = ri.id
left join public.radar_trending as rt
  on rt.item_id = ri.id
 and ri.type = 'repo'
left join public.skill_growth as sg
  on sg.item_id = ri.id
 and sg.metric_date = (timezone('Europe/Madrid', now()))::date
 and ri.type = 'skill'
left join public.llm_trending as lt
  on lt.item_id = ri.id
 and ri.type = 'llm';

comment on view public.radar_catalog is
  'Catálogo público para Next.js: scores + crecimiento del día + campos SEO.';

grant execute on function public.refresh_radar_seo() to service_role;
grant select on table public.radar_catalog to anon, authenticated, service_role;
grant select on table public.radar_scores to anon, authenticated, service_role;
grant select on table public.radar_trending to anon, authenticated, service_role;
grant select on table public.skill_growth to anon, authenticated, service_role;
grant select on table public.mcp_trending to anon, authenticated, service_role;
grant select on table public.llm_trending to anon, authenticated, service_role;
grant select on table public.llm_price_changes to anon, authenticated, service_role;
grant select on table public.radar_growth to anon, authenticated, service_role;
grant select on table public.radar_items to anon, authenticated;
grant select on table public.radar_metrics to anon, authenticated;
grant select on table public.radar_daily to anon, authenticated;

drop policy if exists radar_items_public_read on public.radar_items;
create policy radar_items_public_read
  on public.radar_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists radar_metrics_public_read on public.radar_metrics;
create policy radar_metrics_public_read
  on public.radar_metrics
  for select
  to anon, authenticated
  using (true);

drop policy if exists radar_daily_public_read on public.radar_daily;
create policy radar_daily_public_read
  on public.radar_daily
  for select
  to anon, authenticated
  using (true);
