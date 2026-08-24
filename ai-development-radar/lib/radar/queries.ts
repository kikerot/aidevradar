import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { RadarType } from "@/lib/site";
import type {
  DailyRadarEdition,
  ItemExtras,
  RadarCatalogItem,
  RadarDaily,
  RadarMetric,
  RadarNeighbor,
} from "@/lib/radar/types";
import { buildEdition, collectIds, collectNames, isValidRadarDate } from "@/lib/radar/utils";

const CATALOG_SELECT = "*";
const DAILY_SELECT =
  "radar_date,title,daily_summary,repos,skills,mcps,llms,price_changes,try_this_week,status,created_at";
const EXTRAS_SELECT =
  "id,slug,type,name,source,url,description,external_id,package_registry,is_open_source,requires_credentials,installation_difficulty,is_remote";

function asDateKey(value: unknown): string {
  return String(value ?? "").slice(0, 10);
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
  const supabase = createPublicClient();
  let query = supabase.from("radar_catalog").select(CATALOG_SELECT);
  if (options.type) query = query.eq("type", options.type);
  if (options.indexable) query = query.eq("seo_indexable", true);
  if (options.minScore != null) query = query.gte("radar_score", options.minScore);
  query = query.not("slug", "is", null);
  query = query.order(options.order ?? "radar_score", { ascending: false, nullsFirst: false });
  if (options.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as RadarCatalogItem[];
}

export async function getItemBySlug(type: RadarType, slug: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_catalog")
    .select(CATALOG_SELECT)
    .eq("type", type)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as RadarCatalogItem | null;
}

export async function getItemMetrics(itemId: string, limit = 14) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_metrics")
    .select("metric_date,stars,forks,installs,price_input_per_million,price_output_per_million")
    .eq("item_id", itemId)
    .order("metric_date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as RadarMetric[]).slice().reverse();
}

export async function getAlternatives(item: RadarCatalogItem, limit = 3) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_catalog")
    .select(CATALOG_SELECT)
    .eq("type", item.type)
    .eq("seo_indexable", true)
    .neq("id", item.id)
    .not("slug", "is", null)
    .order("radar_score", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as RadarCatalogItem[];
}

export async function getNewTodayCounts() {
  const supabase = createPublicClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const { data, error } = await supabase
    .from("radar_items")
    .select("type")
    .gte("first_seen", `${today}T00:00:00+02:00`);
  if (error) throw error;
  const counts = { repo: 0, skill: 0, mcp: 0, llm: 0 };
  for (const row of data ?? []) {
    const type = row.type as RadarType;
    if (type in counts) counts[type] += 1;
  }
  return counts;
}

export async function getPriceDrops(limit = 8) {
  const supabase = createPublicClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const { data, error } = await supabase
    .from("llm_price_changes")
    .select(
      "item_id,name,provider,external_id,metric_date,price_input_per_million,previous_input_price,input_price_change_percentage,price_output_per_million,previous_output_price,output_price_change_percentage",
    )
    .eq("metric_date", today)
    .or("input_price_change_percentage.lt.0,output_price_change_percentage.lt.0")
    .order("input_price_change_percentage", { ascending: true, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function getLatestDaily() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_daily")
    .select("radar_date,title,daily_summary,repos,skills,mcps,llms,price_changes,try_this_week")
    .order("radar_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as RadarDaily | null;
}

export const getDailyByDate = cache(async (date: string) => {
  if (!isValidRadarDate(date)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_daily")
    .select(DAILY_SELECT)
    .eq("radar_date", date)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...(data as RadarDaily & { status?: string | null; created_at?: string | null }),
    radar_date: asDateKey(data.radar_date),
  };
});

async function getCatalogByIds(ids: string[]) {
  if (!ids.length) return [] as RadarCatalogItem[];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_catalog")
    .select(CATALOG_SELECT)
    .in("id", ids);
  if (error) throw error;
  return (data ?? []) as RadarCatalogItem[];
}

async function getItemExtras(ids: string[]) {
  if (!ids.length) return [] as ItemExtras[];
  const supabase = createPublicClient();
  const { data, error } = await supabase.from("radar_items").select(EXTRAS_SELECT).in("id", ids);
  if (error) throw error;
  return (data ?? []) as ItemExtras[];
}

async function getCatalogByNames(names: string[]) {
  if (!names.length) return [] as RadarCatalogItem[];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_catalog")
    .select(CATALOG_SELECT)
    .in("name", names);
  if (error) throw error;
  return (data ?? []) as RadarCatalogItem[];
}

async function getItemExtrasByNames(names: string[]) {
  if (!names.length) return [] as ItemExtras[];
  const supabase = createPublicClient();
  const { data, error } = await supabase.from("radar_items").select(EXTRAS_SELECT).in("name", names);
  if (error) throw error;
  return (data ?? []) as ItemExtras[];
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
  const supabase = createPublicClient();
  const start = new Date(`${asOf}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - 7);
  const startDate = start.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("radar_metrics")
    .select("item_id,metric_date,stars")
    .in("item_id", ids)
    .gte("metric_date", startDate)
    .lte("metric_date", asOf)
    .order("metric_date", { ascending: true });
  if (error) throw error;

  const grouped = new Map<string, { date: string; stars: number }[]>();
  for (const row of data ?? []) {
    const stars = row.stars == null ? null : Number(row.stars);
    if (stars == null || Number.isNaN(stars)) continue;
    const list = grouped.get(row.item_id) ?? [];
    list.push({ date: String(row.metric_date).slice(0, 10), stars });
    grouped.set(row.item_id, list);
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
}

export const getPreviousRadar = cache(async (date: string): Promise<RadarNeighbor | null> => {
  if (!isValidRadarDate(date)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_daily")
    .select("radar_date,title")
    .lt("radar_date", date)
    .order("radar_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { radar_date: asDateKey(data.radar_date), title: data.title };
});

export const getNextRadar = cache(async (date: string): Promise<RadarNeighbor | null> => {
  if (!isValidRadarDate(date)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_daily")
    .select("radar_date,title")
    .gt("radar_date", date)
    .order("radar_date", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { radar_date: asDateKey(data.radar_date), title: data.title };
});

export const getRadarHistory = cache(async (limit = 60) => {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_daily")
    .select("radar_date,title,daily_summary,status")
    .order("radar_date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    radar_date: asDateKey(row.radar_date),
    title: row.title as string | null,
    daily_summary: row.daily_summary as string | null,
    status: row.status as string | null,
  }));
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

export async function getIndexableSitemapRows() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_items")
    .select("slug,type,content_updated_at")
    .eq("seo_indexable", true)
    .not("slug", "is", null);
  if (error) throw error;
  return data ?? [];
}

export async function getIndexableSlugs(type: RadarType) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("radar_items")
    .select("slug")
    .eq("type", type)
    .eq("seo_indexable", true)
    .not("slug", "is", null);
  if (error) throw error;
  return (data ?? []).map((row) => row.slug as string);
}
