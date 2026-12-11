import { cache } from "react";
import "server-only";
import { getSql, withDbTimeout, withDbTimeoutStrict } from "@/lib/db";
import type { RadarType } from "@/lib/site";
import type {
  DailyRadarEdition,
  ItemExtras,
  RadarCatalogItem,
  RadarDaily,
  RadarMetric,
  RadarNeighbor,
  SkillProfile,
} from "@/lib/radar/types";
import { buildEdition, collectIds, collectNames, isValidRadarDate } from "@/lib/radar/utils";

function asDateKey(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

function madridToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export async function getCatalog(
  options: {
    type?: RadarType;
    indexable?: boolean;
    limit?: number;
    order?: string;
    minScore?: number;
  } = {},
) {
  return withDbTimeout(async () => {
    const sql = getSql();
    const limit = options.limit ?? 100;
    const orderBy =
      options.type === "llm"
        ? sql`case
            when name ilike '%GPT-6.2 Astra%' then 0
            when name ilike '%GPT-6.2 Sol%' then 1
            when name ilike '%Claude Opus 5%' then 2
            when name ilike '%Claude Fable 5.2%' then 3
            when name ilike '%Claude Fable 5.1%' then 4
            when name ilike '%Gemini 4 Neon%' then 5
            when name ilike '%Gemini 4 Hydrogen%' then 6
            when name ilike '%Gemini 4 Carbon%' then 7
            when name ilike '%Gemini 4 Argon%' then 8
            when name ilike '%Grok 4.7%' then 9
            when name ilike '%Grok 4.6%' then 10
            when name ilike '%DeepSeek V4 Pro%' then 11
            when name ilike '%DeepSeek V4.1 Flash%' then 12
            when name ilike '%Muse Wonder%' then 13
            when name ilike '%Muse Ember%' then 14
            when name ilike '%Kimi K3.1 Pro%' then 15
            when name ilike '%Qwen%Max%' then 16
            when name ilike '%GLM-5.4%' then 17
            else 100
          end, name desc`
        : sql`radar_score desc nulls last`;
    const publishedTools = sql`and (type <> 'tool' or coalesce(publish_status, 'published') = 'published')`;
    // Callers only use radar_score; keep ORDER BY static for safe parameterization.
    void options.order;

    if (options.type) {
      if (options.indexable && options.minScore != null) {
        return (await sql`
          select * from public.radar_catalog
          where type = ${options.type}
            and seo_indexable = true
            and radar_score >= ${options.minScore}
            and slug is not null
            ${publishedTools}
          order by ${orderBy}
          limit ${limit}
        `) as RadarCatalogItem[];
      }
      if (options.indexable) {
        return (await sql`
          select * from public.radar_catalog
          where type = ${options.type}
            and seo_indexable = true
            and slug is not null
            ${publishedTools}
          order by ${orderBy}
          limit ${limit}
        `) as RadarCatalogItem[];
      }
      if (options.minScore != null) {
        return (await sql`
          select * from public.radar_catalog
          where type = ${options.type}
            and radar_score >= ${options.minScore}
            and slug is not null
            ${publishedTools}
          order by ${orderBy}
          limit ${limit}
        `) as RadarCatalogItem[];
      }
      return (await sql`
        select * from public.radar_catalog
        where type = ${options.type}
          and slug is not null
          ${publishedTools}
        order by ${orderBy}
        limit ${limit}
      `) as RadarCatalogItem[];
    }

    if (options.indexable && options.minScore != null) {
      return (await sql`
        select * from public.radar_catalog
        where type <> 'video'
          and seo_indexable = true
          and radar_score >= ${options.minScore}
          and slug is not null
          ${publishedTools}
        order by ${orderBy}
        limit ${limit}
      `) as RadarCatalogItem[];
    }
    if (options.indexable) {
      return (await sql`
        select * from public.radar_catalog
        where type <> 'video'
          and seo_indexable = true
          and slug is not null
          ${publishedTools}
        order by ${orderBy}
        limit ${limit}
      `) as RadarCatalogItem[];
    }
    if (options.minScore != null) {
      return (await sql`
        select * from public.radar_catalog
        where type <> 'video'
          and radar_score >= ${options.minScore}
          and slug is not null
          ${publishedTools}
        order by ${orderBy}
        limit ${limit}
      `) as RadarCatalogItem[];
    }
    return (await sql`
      select * from public.radar_catalog
      where type <> 'video'
        and slug is not null
        ${publishedTools}
      order by ${orderBy}
      limit ${limit}
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

/**
 * Server-side search across the whole catalog (the list pages only load a page
 * of items, so a client-side filter cannot find the rest of the archive).
 */
export async function searchCatalog(
  options: { q: string; type?: RadarType; limit?: number },
): Promise<RadarCatalogItem[]> {
  const term = options.q.trim();
  if (term.length < 2) return [];
  const escaped = term.replace(/[%_\\]/g, (match) => `\\${match}`);
  const like = `%${escaped}%`;
  const prefix = `${escaped}%`;
  const limit = options.limit ?? 60;

  return withDbTimeout(async () => {
    const sql = getSql();
    const publishedTools = sql`and (type <> 'tool' or coalesce(publish_status, 'published') = 'published')`;
    return (await sql`
      select * from public.radar_catalog
      where slug is not null
        ${options.type ? sql`and type = ${options.type}` : sql``}
        ${publishedTools}
        and (
          name ilike ${like}
          or coalesce(description, '') ilike ${like}
          or coalesce(external_id, '') ilike ${like}
          or coalesce(category, '') ilike ${like}
        )
      order by (name ilike ${prefix}) desc, radar_score desc nulls last
      limit ${limit}
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

export async function getItemBySlug(type: RadarType, slug: string) {
  return withDbTimeoutStrict(async () => {
    const sql = getSql();
    const rows = await sql`
      select * from public.radar_catalog
      where type = ${type}
        and slug = ${slug}
        and (type <> 'tool' or coalesce(publish_status, 'published') = 'published')
      limit 1
    `;
    return (rows[0] as RadarCatalogItem | undefined) ?? null;
  });
}

export async function getItemsBySlugs(type: RadarType, slugs: string[]) {
  const wanted = slugs.filter(Boolean);
  if (!wanted.length) return [] as RadarCatalogItem[];
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = (await sql`
      select * from public.radar_catalog
      where type = ${type}
        and slug in ${sql(wanted)}
        and (type <> 'tool' or coalesce(publish_status, 'published') = 'published')
    `) as RadarCatalogItem[];
    const bySlug = new Map(rows.map((row) => [row.slug, row]));
    return wanted.map((slug) => bySlug.get(slug)).filter(Boolean) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

export async function getItemMetrics(itemId: string, limit = 14) {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select metric_date, stars, forks, installs, price_input_per_million, price_output_per_million
      from public.radar_metrics
      where item_id = ${itemId}
      order by metric_date desc
      limit ${limit}
    `;
    return ((rows as unknown as RadarMetric[]) ?? [])
      .map((row) => ({ ...row, metric_date: asDateKey(row.metric_date) }))
      .slice()
      .reverse();
  }, [] as RadarMetric[]);
}

export async function attachSkillTranslations(items: RadarCatalogItem[]) {
  const ids = items.filter((item) => item.type === "skill").map((item) => item.id);
  if (!ids.length) return items;
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = (await sql`
      select id, ai_summary_es, why_it_matters_es, main_use_cases_es
      from public.radar_items
      where id in ${sql(ids)}
    `) as Array<{
      id: string;
      ai_summary_es: string | null;
      why_it_matters_es: string | null;
      main_use_cases_es: string[] | string | null;
    }>;
    const byId = new Map(
      rows.map((row) => {
        let useCases = row.main_use_cases_es;
        if (typeof useCases === "string") {
          try {
            useCases = JSON.parse(useCases);
          } catch {
            useCases = null;
          }
        }
        return [
          row.id,
          {
            ai_summary_es: row.ai_summary_es,
            why_it_matters_es: row.why_it_matters_es,
            main_use_cases_es: Array.isArray(useCases) ? useCases : null,
          },
        ] as const;
      }),
    );
    return items.map((item) => {
      const translation = byId.get(item.id);
      return translation ? { ...item, ...translation } : item;
    });
  }, items);
}

export async function getSkillProfile(itemId: string) {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select skill_topic, skill_systems, ai_summary_es, why_it_matters_es, main_use_cases_es
      from public.radar_items
      where id = ${itemId} and type = 'skill'
      limit 1
    `;
    const row = rows[0] as
      | {
          skill_topic?: string | null;
          skill_systems?: string[] | null;
          ai_summary_es?: string | null;
          why_it_matters_es?: string | null;
          main_use_cases_es?: string[] | string | null;
        }
      | undefined;
    if (!row) return null;
    let useCasesEs = row.main_use_cases_es ?? null;
    if (typeof useCasesEs === "string") {
      try {
        useCasesEs = JSON.parse(useCasesEs);
      } catch {
        useCasesEs = null;
      }
    }
    return {
      skill_topic: row.skill_topic ?? null,
      skill_systems: Array.isArray(row.skill_systems) ? row.skill_systems : [],
      ai_summary_es: row.ai_summary_es ?? null,
      why_it_matters_es: row.why_it_matters_es ?? null,
      main_use_cases_es: Array.isArray(useCasesEs) ? useCasesEs : null,
    } satisfies SkillProfile;
  }, null as SkillProfile | null);
}

export async function getAlternatives(item: RadarCatalogItem, limit = 3) {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select * from public.radar_catalog
      where type = ${item.type}
        and seo_indexable = true
        and id <> ${item.id}
        and slug is not null
      order by radar_score desc nulls last
      limit ${limit}
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

export async function getNewTodayCounts() {
  const emptyCounts = { repo: 0, skill: 0, mcp: 0, llm: 0, video: 0, tool: 0 };
  return withDbTimeout(async () => {
    const sql = getSql();
    const today = madridToday();
    const rows = await sql`
      select type from public.radar_items
      where first_seen >= (${today} || 'T00:00:00+02:00')::timestamptz
    `;
    const counts = { ...emptyCounts };
    for (const row of rows) {
      const type = row.type as RadarType;
      if (type in counts) counts[type as keyof typeof counts] += 1;
    }
    return counts;
  }, emptyCounts);
}

export async function getPriceDrops(limit = 8) {
  return withDbTimeout(async () => {
    const sql = getSql();
    const today = madridToday();
    const rows = await sql`
      select
        item_id, name, provider, external_id, metric_date,
        price_input_per_million, previous_input_price, input_price_change_percentage,
        price_output_per_million, previous_output_price, output_price_change_percentage
      from public.llm_price_changes
      where metric_date = ${today}::date
        and (
          input_price_change_percentage < 0
          or output_price_change_percentage < 0
        )
      order by input_price_change_percentage asc nulls last
      limit ${limit}
    `;
    if (!rows.length) return rows;
    const ids = rows.map((row) => row.item_id).filter(Boolean);
    const items = await sql`
      select id, slug, url from public.radar_items
      where id = any(${ids}::uuid[])
    `;
    const byId = new Map(items.map((item) => [item.id, item]));
    return rows.map((row) => {
      const item = byId.get(row.item_id);
      return {
        ...row,
        slug: item?.slug ?? null,
        url: item?.url ?? null,
      };
    });
  }, []);
}

export async function getLatestDaily() {
  return withDbTimeout(async () => {
    const sql = getSql();
    try {
      const rows = await sql`
        select radar_date, title, daily_summary, repos, skills, mcps, llms, videos, tools, price_changes, try_this_week
        from public.radar_daily
        order by radar_date desc
        limit 1
      `;
      return (rows[0] as RadarDaily | undefined) ?? null;
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (/tools/i.test(msg)) {
        try {
          const rows = await sql`
            select radar_date, title, daily_summary, repos, skills, mcps, llms, videos, price_changes, try_this_week
            from public.radar_daily
            order by radar_date desc
            limit 1
          `;
          if (!rows[0]) return null;
          return { ...(rows[0] as RadarDaily), tools: [] };
        } catch (inner) {
          const innerMsg = inner instanceof Error ? inner.message : "";
          if (!/videos/i.test(innerMsg)) throw inner;
        }
      } else if (!/videos/i.test(msg)) {
        throw error;
      }
      const rows = await sql`
        select radar_date, title, daily_summary, repos, skills, mcps, llms, price_changes, try_this_week
        from public.radar_daily
        order by radar_date desc
        limit 1
      `;
      if (!rows[0]) return null;
      return { ...(rows[0] as RadarDaily), videos: [], tools: [] };
    }
  }, null);
}

export const getDailyByDate = cache(async (date: string) => {
  if (!isValidRadarDate(date)) return null;
  return withDbTimeoutStrict(async () => {
    const sql = getSql();
    type DailyRow = RadarDaily & { status?: string | null; created_at?: string | null };
    const withDate = (row: DailyRow): DailyRow => ({ ...row, radar_date: asDateKey(row.radar_date) });
    try {
      const rows = await sql`
        select radar_date, title, daily_summary, repos, skills, mcps, llms, videos, tools,
               price_changes, try_this_week, status, created_at
        from public.radar_daily
        where radar_date = ${date}::date
        limit 1
      `;
      if (!rows[0]) return null;
      return withDate(rows[0] as DailyRow);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (/tools/i.test(msg)) {
        try {
          const rows = await sql`
            select radar_date, title, daily_summary, repos, skills, mcps, llms, videos,
                   price_changes, try_this_week, status, created_at
            from public.radar_daily
            where radar_date = ${date}::date
            limit 1
          `;
          if (!rows[0]) return null;
          return withDate({ ...(rows[0] as DailyRow), tools: [] });
        } catch (inner) {
          const innerMsg = inner instanceof Error ? inner.message : "";
          if (!/videos/i.test(innerMsg)) throw inner;
        }
      } else if (!/videos/i.test(msg)) {
        throw error;
      }
      const rows = await sql`
        select radar_date, title, daily_summary, repos, skills, mcps, llms,
               price_changes, try_this_week, status, created_at
        from public.radar_daily
        where radar_date = ${date}::date
        limit 1
      `;
      if (!rows[0]) return null;
      return withDate({ ...(rows[0] as DailyRow), videos: [], tools: [] });
    }
  });
});

async function getCatalogByIds(ids: string[]) {
  if (!ids.length) return [] as RadarCatalogItem[];
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select * from public.radar_catalog where id = any(${ids}::uuid[])
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

async function getItemExtras(ids: string[]) {
  if (!ids.length) return [] as ItemExtras[];
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select id, slug, type, name, source, url, description, external_id,
             package_registry, is_open_source, requires_credentials,
             installation_difficulty, is_remote
      from public.radar_items
      where id = any(${ids}::uuid[])
    `) as ItemExtras[];
  }, [] as ItemExtras[]);
}

async function getCatalogByNames(names: string[]) {
  if (!names.length) return [] as RadarCatalogItem[];
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select * from public.radar_catalog where name = any(${names}::text[])
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);
}

async function getItemExtrasByNames(names: string[]) {
  if (!names.length) return [] as ItemExtras[];
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select id, slug, type, name, source, url, description, external_id,
             package_registry, is_open_source, requires_credentials,
             installation_difficulty, is_remote
      from public.radar_items
      where name = any(${names}::text[])
    `) as ItemExtras[];
  }, [] as ItemExtras[]);
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const map = new Map(primary.map((row) => [row.id, row]));
  for (const row of secondary) {
    if (!map.has(row.id)) map.set(row.id, row);
  }
  return [...map.values()];
}

async function getWeekStarDeltas(ids: string[], asOf: string) {
  if (!ids.length) return [] as { item_id: string; delta: number | null }[];
  return withDbTimeout(async () => {
    const sql = getSql();
    const start = new Date(`${asOf}T00:00:00.000Z`);
    start.setUTCDate(start.getUTCDate() - 7);
    const startDate = start.toISOString().slice(0, 10);

    const data = await sql`
      select item_id, metric_date, stars
      from public.radar_metrics
      where item_id = any(${ids}::uuid[])
        and metric_date >= ${startDate}::date
        and metric_date <= ${asOf}::date
      order by metric_date asc
    `;

    const grouped = new Map<string, { date: string; stars: number }[]>();
    for (const row of data) {
      const stars = row.stars == null ? null : Number(row.stars);
      if (stars == null || Number.isNaN(stars)) continue;
      const list = grouped.get(String(row.item_id)) ?? [];
      list.push({ date: String(row.metric_date).slice(0, 10), stars });
      grouped.set(String(row.item_id), list);
    }

    return ids.map((item_id) => {
      const points = grouped.get(item_id) ?? [];
      const current = points.find((point) => point.date === asOf);
      const baseline = points.find((point) => point.date <= startDate);
      if (!current || !baseline) {
        return { item_id, delta: null };
      }
      return { item_id, delta: current.stars - baseline.stars };
    });
  }, ids.map((item_id) => ({ item_id, delta: null })));
}

export const getPreviousRadar = cache(async (date: string): Promise<RadarNeighbor | null> => {
  if (!isValidRadarDate(date)) return null;
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select radar_date, title from public.radar_daily
      where radar_date < ${date}::date
      order by radar_date desc
      limit 1
    `;
    if (!rows[0]) return null;
    return { radar_date: asDateKey(rows[0].radar_date), title: rows[0].title as string | null };
  }, null);
});

export const getNextRadar = cache(async (date: string): Promise<RadarNeighbor | null> => {
  if (!isValidRadarDate(date)) return null;
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select radar_date, title from public.radar_daily
      where radar_date > ${date}::date
      order by radar_date asc
      limit 1
    `;
    if (!rows[0]) return null;
    return { radar_date: asDateKey(rows[0].radar_date), title: rows[0].title as string | null };
  }, null);
});

export const getRadarHistory = cache(async (limit = 60) => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const data = await sql`
      select radar_date, title, daily_summary, status
      from public.radar_daily
      order by radar_date desc
      limit ${limit}
    `;
    return data.map((row) => ({
      radar_date: asDateKey(row.radar_date),
      title: row.title as string | null,
      daily_summary: row.daily_summary as string | null,
      status: row.status as string | null,
    }));
  }, []);
});

export const getDailyRadar = cache(async (date: string): Promise<DailyRadarEdition | null> => {
  const row = await getDailyByDate(date);
  if (!row) return null;

  const ids = [
    ...new Set([
      ...collectIds(row.repos),
      ...collectIds(row.skills),
      ...collectIds(row.mcps),
      ...collectIds(row.llms),
      ...collectIds(row.videos),
      ...collectIds(row.tools),
      ...collectIds(row.price_changes),
      ...collectIds(row.try_this_week),
    ]),
  ];
  const names = [
    ...new Set([
      ...collectNames(row.repos),
      ...collectNames(row.skills),
      ...collectNames(row.mcps),
      ...collectNames(row.llms),
      ...collectNames(row.videos),
      ...collectNames(row.tools),
      ...collectNames(row.price_changes),
      ...collectNames(row.try_this_week),
    ]),
  ];

  const [catalogByUuid, extrasByUuid, catalogByName, extrasByName] = await Promise.all([
    getCatalogByIds(ids),
    getItemExtras(ids),
    getCatalogByNames(names),
    getItemExtrasByNames(names),
  ]);
  const catalog = mergeById(catalogByUuid, catalogByName);
  const extras = mergeById(extrasByUuid, extrasByName);
  const repoIds = [
    ...new Set([
      ...collectIds(row.repos),
      ...catalog.filter((item) => item.type === "repo").map((item) => item.id),
    ]),
  ];
  const weekDeltas = await getWeekStarDeltas(repoIds, date);

  return buildEdition(row, { catalog, extras, weekDeltas });
});

/** Items from the latest collector batch day (Madrid), keyed by radar_items.last_seen. */
export async function getNewFromLastSeenBatch(limit = 40): Promise<{
  items: RadarCatalogItem[];
  batchDate: string | null;
}> {
  return withDbTimeout(async () => {
    const sql = getSql();
    const batchRows = await sql`
      select (max(last_seen) at time zone 'Europe/Madrid')::date::text as batch_date
      from public.radar_items
      where type <> 'video'
        and slug is not null
        and last_seen is not null
    `;
    const batchDate = asDateKey(batchRows[0]?.batch_date) || null;
    if (!batchDate) {
      const fallback = (await sql`
        select * from public.radar_catalog
        where type <> 'video'
          and slug is not null
        order by radar_score desc nulls last
        limit ${limit}
      `) as RadarCatalogItem[];
      return { items: fallback, batchDate: null };
    }
    const items = (await sql`
      select c.*
      from public.radar_catalog as c
      join public.radar_items as i on i.id = c.id
      where c.type <> 'video'
        and c.slug is not null
        and (i.last_seen at time zone 'Europe/Madrid')::date = ${batchDate}::date
      order by c.radar_score desc nulls last
      limit ${limit}
    `) as RadarCatalogItem[];
    if (items.length) return { items, batchDate };
    const fallback = (await sql`
      select * from public.radar_catalog
      where type <> 'video'
        and slug is not null
      order by radar_score desc nulls last
      limit ${limit}
    `) as RadarCatalogItem[];
    return { items: fallback, batchDate };
  }, { items: [] as RadarCatalogItem[], batchDate: null });
}

export async function getIndexableSitemapRows(): Promise<
  { slug: string | null; type: string; content_updated_at: string | null }[]
> {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select slug, type, content_updated_at
      from public.radar_items
      where seo_indexable = true
        and type <> 'video'
        and slug is not null
        and (type <> 'tool' or coalesce(publish_status, 'published') = 'published')
    `;
    return rows as unknown as {
      slug: string | null;
      type: string;
      content_updated_at: string | null;
    }[];
  }, []);
}

export async function getIndexableSlugs(type: RadarType) {
  return withDbTimeout(async () => {
    const sql = getSql();
    const data = await sql`
      select slug from public.radar_items
      where type = ${type}
        and seo_indexable = true
        and slug is not null
        and (${type} <> 'tool' or coalesce(publish_status, 'published') = 'published')
    `;
    return data.map((row) => row.slug as string);
  }, [] as string[]);
}
