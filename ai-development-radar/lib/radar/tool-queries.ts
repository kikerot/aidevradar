import "server-only";

import { cache } from "react";
import { getSql, withDbTimeout } from "@/lib/db";
import type {
  RadarCatalogItem,
  ToolCategoryRow,
  ToolEventRow,
  ToolPlanRow,
  ToolRelationRow,
  ToolSnapshotRow,
  ToolSourceRow,
} from "@/lib/radar/types";
import { filterFeaturedTools } from "@/lib/radar/trust/publication-gate";
import {
  DIRECTORY_PAGE_SIZE,
  ilikePattern,
  pricingLabelForFilter,
  type DirectoryQuery,
} from "@/lib/tools/directory-query";

export const getPublishedTools = cache(async (): Promise<RadarCatalogItem[]> => {
  const result = await getDirectoryTools({
    category: null,
    pricing: null,
    status: null,
    openSource: false,
    selfHosted: false,
    provider: null,
    q: null,
    sort: "radar",
    page: 1,
  });
  return result.items;
});

export const getToolBySlug = cache(async (slug: string): Promise<RadarCatalogItem | null> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        c.*,
        i.logo_url,
        i.hero_image_url,
        i.hero_color,
        i.requires_payment_method,
        i.free_limit_notes,
        i.last_changed_at,
        i.pricing_source_url,
        i.ai_summary_es,
        i.why_it_matters_es,
        i.main_use_cases_es,
        i.recommendation_reason
      from public.radar_catalog as c
      join public.radar_items as i on i.id = c.id
      where c.type = 'tool'
        and c.publish_status = 'published'
        and c.slug = ${slug}
      limit 1
    `;
    return (rows[0] as RadarCatalogItem | undefined) ?? null;
  }, null);
});

export const getToolPlans = cache(async (toolId: string): Promise<ToolPlanRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select *
      from public.tool_plans
      where tool_id = ${toolId}
        and active = true
      order by is_free desc, price asc nulls last, plan_name
    `) as ToolPlanRow[];
  }, [] as ToolPlanRow[]);
});

export const getToolSources = cache(async (toolId: string): Promise<ToolSourceRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select *
      from public.tool_sources
      where tool_id = ${toolId}
      order by authoritative desc, source_type
    `) as ToolSourceRow[];
  }, [] as ToolSourceRow[]);
});

export const getToolSnapshots = cache(async (toolId: string, limit = 40): Promise<ToolSnapshotRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select *
      from public.tool_plan_snapshots
      where tool_id = ${toolId}
      order by captured_at desc
      limit ${limit}
    `) as ToolSnapshotRow[];
  }, [] as ToolSnapshotRow[]);
});

export const getToolEvents = cache(async (toolId: string, limit = 20): Promise<ToolEventRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select *
      from public.tool_events
      where tool_id = ${toolId}
      order by detected_at desc
      limit ${limit}
    `) as ToolEventRow[];
  }, [] as ToolEventRow[]);
});

export type DirectoryToolsResult = {
  items: RadarCatalogItem[];
  total: number;
  featured: RadarCatalogItem[];
  bestFree: RadarCatalogItem[];
  openSource: RadarCatalogItem[];
  selfHosted: RadarCatalogItem[];
};

function directoryWhere(sql: ReturnType<typeof getSql>, query: DirectoryQuery) {
  const category = query.category;
  const pricingLabel = pricingLabelForFilter(query.pricing);
  const status = query.status;
  const providerPattern = ilikePattern(query.provider);
  const qPattern = ilikePattern(query.q);
  const openSource = query.openSource;
  const selfHosted = query.selfHosted;
  return sql`
    c.type = 'tool'
    and c.publish_status = 'published'
    and c.slug is not null
    and (${category}::text is null or c.category = ${category})
    and (${pricingLabel}::text is null or c.pricing_labels @> array[${pricingLabel}]::text[])
    and (${status}::text is null or c.radar_priority = ${status})
    and (${openSource} is not true or coalesce(c.is_open_source, false) = true or c.pricing_labels @> array['OPEN_SOURCE']::text[])
    and (${selfHosted} is not true or coalesce(c.self_hosted, false) = true or c.pricing_labels @> array['SELF_HOSTED_FREE']::text[])
    and (${providerPattern}::text is null or c.official_domain ilike ${providerPattern} or coalesce(c.provider, '') ilike ${providerPattern})
    and (
      ${qPattern}::text is null
      or c.name ilike ${qPattern}
      or coalesce(c.short_description, '') ilike ${qPattern}
      or coalesce(c.description, '') ilike ${qPattern}
    )
  `;
}

export const getDirectoryTools = cache(async (query: DirectoryQuery): Promise<DirectoryToolsResult> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const where = directoryWhere(sql, query);
    const offset = (query.page - 1) * DIRECTORY_PAGE_SIZE;
    const countRows = await sql`
      select count(*)::int as n
      from public.radar_catalog as c
      where ${where}
    `;
    const total = Number(countRows[0]?.n ?? 0);
    const listed =
      query.sort === "trending"
        ? await sql`
            select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
            from public.radar_catalog as c
            join public.radar_items as i on i.id = c.id
            where ${where}
            order by c.trend_score desc nulls last, c.radar_score desc nulls last, c.name
            limit ${DIRECTORY_PAGE_SIZE}
            offset ${offset}
          `
        : query.sort === "updated"
          ? await sql`
              select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
              from public.radar_catalog as c
              join public.radar_items as i on i.id = c.id
              where ${where}
              order by i.last_changed_at desc nulls last, c.content_updated_at desc nulls last, c.name
              limit ${DIRECTORY_PAGE_SIZE}
              offset ${offset}
            `
          : query.sort === "price"
            ? await sql`
                select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
                from public.radar_catalog as c
                join public.radar_items as i on i.id = c.id
                where ${where}
                order by c.cheapest_paid_price asc nulls last, c.radar_score desc nulls last, c.name
                limit ${DIRECTORY_PAGE_SIZE}
                offset ${offset}
              `
            : query.sort === "newest"
              ? await sql`
                  select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
                  from public.radar_catalog as c
                  join public.radar_items as i on i.id = c.id
                  where ${where}
                  order by c.first_seen desc nulls last, c.name
                  limit ${DIRECTORY_PAGE_SIZE}
                  offset ${offset}
                `
              : await sql`
                  select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
                  from public.radar_catalog as c
                  join public.radar_items as i on i.id = c.id
                  where ${where}
                  order by c.radar_score desc nulls last, c.name
                  limit ${DIRECTORY_PAGE_SIZE}
                  offset ${offset}
                `;

    const extras = await sql`
      select c.*, i.ai_summary_es, i.logo_url, i.requires_payment_method, i.free_limit_notes, i.last_changed_at, i.pricing_source_url
      from public.radar_catalog as c
      join public.radar_items as i on i.id = c.id
      where c.type = 'tool'
        and c.publish_status = 'published'
        and c.slug is not null
      order by c.radar_score desc nulls last, c.name
      limit 80
    `;
    const catalog = extras as unknown as RadarCatalogItem[];
    const priorityFeatured = catalog
      .filter((item) => item.radar_priority === "breakout" || item.radar_priority === "must_try")
      .slice(0, 4);
    const featured = priorityFeatured.length ? priorityFeatured : catalog.slice(0, 4);
    const bestFree = catalog
      .filter((item) =>
        (item.pricing_labels ?? []).some((label) => label === "FREE" || label === "FREE_WITH_LIMITS"),
      )
      .slice(0, 3);
    const openSource = catalog
      .filter((item) => item.is_open_source || (item.pricing_labels ?? []).includes("OPEN_SOURCE"))
      .slice(0, 3);
    const selfHosted = catalog
      .filter((item) => item.self_hosted || (item.pricing_labels ?? []).includes("SELF_HOSTED_FREE"))
      .slice(0, 3);

    return {
      items: listed as unknown as RadarCatalogItem[],
      total,
      featured,
      bestFree,
      openSource,
      selfHosted,
    };
  }, {
    items: [],
    total: 0,
    featured: [],
    bestFree: [],
    openSource: [],
    selfHosted: [],
  });
});

export const getToolCategories = cache(async (): Promise<ToolCategoryRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select slug, label_en, label_es, sort_order
      from public.tool_categories
      order by sort_order, slug
    `) as ToolCategoryRow[];
  }, [] as ToolCategoryRow[]);
});

export const getToolRelations = cache(async (toolId: string): Promise<ToolRelationRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        r.relation_type,
        c.*
      from public.tool_relations as r
      join public.radar_catalog as c
        on c.id = case
          when r.tool_id = ${toolId} then coalesce(r.related_tool_id, r.related_item_id)
          else r.tool_id
        end
      where (r.tool_id = ${toolId} or r.related_tool_id = ${toolId})
        and c.id <> ${toolId}
        and c.slug is not null
        and (c.type <> 'tool' or c.publish_status = 'published')
      order by r.relation_type, c.radar_score desc nulls last, c.name
    `;
    const seen = new Set<string>();
    return rows.flatMap((row) => {
      const { relation_type: relationType, ...item } = row as RadarCatalogItem & {
        relation_type: string;
      };
      const key = `${relationType}:${item.id}`;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ relation_type: String(relationType), item: item as RadarCatalogItem }];
    });
  }, [] as ToolRelationRow[]);
});

export const getToolAlternatives = cache(async (toolId: string): Promise<RadarCatalogItem[]> => {
  const relations = await getToolRelations(toolId);
  return relations
    .filter((row) => row.relation_type === "alternative")
    .map((row) => row.item);
});

export const getFeaturedToolSignals = cache(async (): Promise<RadarCatalogItem[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    try {
      const rows = await sql`
        select
          c.*,
          i.logo_url,
          i.requires_payment_method,
          i.free_limit_notes,
          i.last_changed_at,
          i.pricing_source_url
        from public.radar_catalog as c
        join public.radar_items as i on i.id = c.id
        left join public.tool_verification as tv on tv.tool_id = c.id
        where c.type = 'tool'
          and c.publish_status = 'published'
          and c.slug is not null
          and (
            c.radar_priority in ('breakout', 'must_try')
            or coalesce(i.is_breakout, false) = true
            or i.last_changed_at > now() - interval '14 days'
            or exists (
              select 1
              from public.tool_events e
              where e.tool_id = c.id
                and e.detected_at > now() - interval '14 days'
                and e.event_type in (
                  'PRICE_INCREASE', 'PRICE_DECREASE',
                  'FREE_LIMIT_INCREASE', 'FREE_LIMIT_DECREASE',
                  'NEW_FREE_PLAN', 'FREE_PLAN_REMOVED',
                  'NEW_PAID_PLAN', 'PLAN_REMOVED',
                  'FEATURE_RELEASE', 'MAJOR_RELEASE'
                )
            )
          )
        order by
          case tv.verification_status
            when 'VERIFIED' then 0
            when 'RECENTLY_VERIFIED' then 1
            when 'STALE' then 2
            else 3
          end,
          case
            when c.radar_priority in ('breakout', 'must_try') or coalesce(i.is_breakout, false) then 0
            else 1
          end,
          i.last_changed_at desc nulls last,
          c.radar_score desc nulls last
        limit 12
      `;
      const featured = rows as unknown as RadarCatalogItem[];
      const eligible = filterFeaturedTools(featured);
      if (eligible.length) return eligible.slice(0, 5);
      const fallback = await sql`
        select
          c.*,
          i.logo_url,
          i.requires_payment_method,
          i.free_limit_notes,
          i.last_changed_at,
          i.pricing_source_url
        from public.radar_catalog as c
        join public.radar_items as i on i.id = c.id
        left join public.tool_verification as tv on tv.tool_id = c.id
        where c.type = 'tool'
          and c.publish_status = 'published'
          and c.slug is not null
          and c.score_readiness <> 'unavailable'
        order by
          case tv.verification_status
            when 'VERIFIED' then 0
            when 'RECENTLY_VERIFIED' then 1
            when 'STALE' then 2
            else 3
          end,
          c.radar_score desc nulls last,
          c.name
        limit 12
      `;
      return filterFeaturedTools(fallback as unknown as RadarCatalogItem[]).slice(0, 5);
    } catch {
      return [];
    }
  }, []);
});

export const getHomeTools = cache(async (): Promise<RadarCatalogItem[]> => {
  return (await getFeaturedToolSignals()).slice(0, 5);
});

