import { composeDailySignal } from "@/lib/radar/compose-signal";
import { formatCompact, type RadarType } from "@/lib/site";
import type {
  DailyRadarEdition,
  InstallDifficulty,
  ItemExtras,
  PriceChange,
  RadarCatalogItem,
  RadarMcp,
  RadarModel,
  RadarRecommendation,
  RadarRecommendationType,
  RadarRepository,
  RadarSkill,
  RadarVideoPick,
  TrendStatus,
} from "@/lib/radar/types";
import { parseTools } from "@/lib/radar/tool-map";
import { isAllowedContentLanguage } from "@/lib/youtube/language";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidRadarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function formatRadarDate(date: string, locale: "es" | "en" = "es"): string {
  if (!isValidRadarDate(date)) return date;
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
    locale === "en" ? "en-US" : "es-ES",
    { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" },
  );
}

export function asRecordArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object");
}

export function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function asNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function asBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  return null;
}

export function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    const text = asString(value);
    if (text) return text;
  }
  return null;
}

export function firstNumber(...values: unknown[]): number | null {
  for (const value of values) {
    const n = asNumber(value);
    if (n != null) return n;
  }
  return null;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function collectIds(value: unknown): string[] {
  const ids: string[] = [];
  for (const row of asRecordArray(value)) {
    const id = asString(row.id) ?? asString(row.item_id);
    if (id && isUuid(id)) ids.push(id);
  }
  return ids;
}

export function normalizeRadarType(value: unknown): RadarType | null {
  const raw = asString(value)?.toLowerCase();
  if (!raw) return null;
  if (raw === "repo" || raw === "repository" || raw === "repositories") return "repo";
  if (raw === "skill" || raw === "skills") return "skill";
  if (raw === "mcp" || raw === "mcp server" || raw === "mcp_server") return "mcp";
  if (raw === "llm" || raw === "model" || raw === "models") return "llm";
  if (raw === "video" || raw === "videos" || raw === "youtube") return "video";
  if (raw === "tool" || raw === "tools") return "tool";
  return null;
}

export function normalizePriority(
  value: unknown,
  score?: number | null,
): RadarRecommendationType | null {
  const raw = asString(value)?.toLowerCase().replace(/[\s-]+/g, "_");
  if (raw === "breakout") return "breakout";
  if (raw === "must_try" || raw === "musttry") return "must_try";
  if (raw === "try") return "try";
  if (raw === "watch" || raw === "must_watch") return "watch";
  if (raw === "low_priority" || raw === "lowpriority") return "low_priority";
  if (raw === "ignore") return "ignore";
  if (score == null) return null;
  if (score >= 95) return "breakout";
  if (score >= 90) return "must_try";
  if (score >= 75) return "try";
  if (score >= 60) return "watch";
  if (score >= 40) return "low_priority";
  return "ignore";
}

export function trendFromScore(
  score: number | null | undefined,
  status?: string | null,
): TrendStatus | null {
  const raw = asString(status)?.toLowerCase();
  if (raw === "exploding" || raw === "trending" || raw === "rising" || raw === "stable") {
    return raw;
  }
  if (score == null) return null;
  if (score >= 85) return "exploding";
  if (score >= 70) return "trending";
  if (score >= 50) return "rising";
  return "stable";
}

export function installDifficultyFrom(value: unknown): InstallDifficulty | null {
  const n = asNumber(value);
  if (n == null) return null;
  if (n <= 1) return "easy";
  if (n === 2) return "medium";
  return "advanced";
}

export function formatDelta(value: number | null | undefined, locale: "es" | "en" = "es"): string {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  const compact = formatCompact(Math.abs(n), locale);
  if (n > 0) return `+${compact}`;
  if (n < 0) return `−${compact}`;
  return compact;
}

export function isSignificantPriceChange(change: PriceChange): boolean {
  const percents = [
    change.change_percentage,
    change.input_change_percentage,
    change.output_change_percentage,
  ].filter((n): n is number => n != null);
  if (!percents.length) {
    return change.previous_price != null || change.previous_input != null || change.previous_output != null;
  }
  return percents.some((n) => Math.abs(n) >= 5);
}

export function collectNames(value: unknown): string[] {
  const names: string[] = [];
  for (const row of asRecordArray(value)) {
    const name = asString(row.name) ?? asString(row.model);
    if (name) names.push(name);
  }
  return names;
}

function catalogById(items: RadarCatalogItem[]): Map<string, RadarCatalogItem> {
  return new Map(items.map((item) => [item.id, item]));
}

function catalogByName(items: RadarCatalogItem[]): Map<string, RadarCatalogItem> {
  return new Map(items.map((item) => [item.name.toLowerCase(), item]));
}

function extrasById(items: ItemExtras[]): Map<string, ItemExtras> {
  return new Map(items.map((item) => [item.id, item]));
}

function extrasByName(items: ItemExtras[]): Map<string, ItemExtras> {
  const map = new Map<string, ItemExtras>();
  for (const item of items) {
    if (item.name) map.set(item.name.toLowerCase(), item);
  }
  return map;
}

function lookupCatalog(
  id: string | null,
  name: string | null,
  byId: Map<string, RadarCatalogItem>,
  byName: Map<string, RadarCatalogItem>,
): RadarCatalogItem | undefined {
  if (id && byId.has(id)) return byId.get(id);
  if (name) return byName.get(name.toLowerCase());
  return undefined;
}

function lookupExtras(
  id: string | null,
  name: string | null,
  byId: Map<string, ItemExtras>,
  byName: Map<string, ItemExtras>,
): ItemExtras | undefined {
  if (id && byId.has(id)) return byId.get(id);
  if (name) return byName.get(name.toLowerCase());
  return undefined;
}

function weekMap(values: { item_id: string; delta: number | null }[]): Map<string, number | null> {
  return new Map(values.map((row) => [row.item_id, row.delta]));
}

function baseFromRow(
  row: Record<string, unknown>,
  catalog?: RadarCatalogItem,
  extras?: ItemExtras,
): {
  id?: string;
  slug?: string | null;
  name: string;
  type?: RadarType;
  url?: string | null;
  description?: string | null;
  summary?: string | null;
  why_it_matters?: string | null;
  selection_reason?: string | null;
  description_en?: string | null;
  summary_en?: string | null;
  why_it_matters_en?: string | null;
  selection_reason_en?: string | null;
  trend_score?: number | null;
  developer_value?: number | null;
  hype_risk?: number | null;
  radar_score?: number | null;
  recommendation?: RadarRecommendationType | string | null;
  radar_priority?: RadarRecommendationType | string | null;
  radar_label?: string | null;
} {
  const rawId = firstString(row.id, row.item_id);
  const id = catalog?.id ?? extras?.id ?? (rawId && isUuid(rawId) ? rawId : null) ?? undefined;
  const score = firstNumber(row.radar_score, catalog?.radar_score);
  const priority = normalizePriority(
    firstString(row.radar_priority, row.recommendation, catalog?.radar_priority, catalog?.recommendation),
    score,
  );
  return {
    id,
    slug: firstString(row.slug, catalog?.slug, extras?.slug),
    name: firstString(row.name, row.model, catalog?.name, extras?.name) ?? "Ítem",
    type: normalizeRadarType(row.type) ?? catalog?.type,
    url: firstString(row.url, catalog?.url, extras?.url),
    description: firstString(row.description, catalog?.description, extras?.description),
    summary: firstString(row.summary, row.ai_summary, catalog?.ai_summary),
    why_it_matters: firstString(row.why_it_matters, catalog?.why_it_matters),
    selection_reason: firstString(row.selection_reason, row.reason),
    // English editorial variants. The daily JSONB stores Spanish; the catalog base
    // fields are already English, so they act as the natural fallback.
    description_en: firstString(row.description_en, catalog?.description, extras?.description),
    summary_en: firstString(row.summary_en, row.ai_summary_en, catalog?.ai_summary),
    why_it_matters_en: firstString(row.why_it_matters_en, catalog?.why_it_matters),
    selection_reason_en: firstString(row.selection_reason_en, row.reason_en),
    trend_score: firstNumber(row.trend_score, catalog?.trend_score),
    developer_value: firstNumber(row.developer_value, row.developer_value_score, catalog?.developer_value_score),
    hype_risk: firstNumber(row.hype_risk, catalog?.hype_risk),
    radar_score: score,
    recommendation: priority,
    radar_priority: priority,
    radar_label: firstString(row.radar_label),
  };
}

export function parseRepositories(
  value: unknown,
  catalog: RadarCatalogItem[],
  extras: ItemExtras[],
  weekDeltas: { item_id: string; delta: number | null }[],
): RadarRepository[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  const extra = extrasById(extras);
  const extraName = extrasByName(extras);
  const week = weekMap(weekDeltas);
  return asRecordArray(value).slice(0, 5).map((row) => {
    const rawId = firstString(row.id, row.item_id);
    const name = firstString(row.name);
    const item = lookupCatalog(rawId, name, cats, catsName);
    const extraRow = lookupExtras(rawId, name, extra, extraName);
    const base = baseFromRow(row, item, extraRow);
    const trendScore = base.trend_score ?? null;
    return {
      ...base,
      type: "repo",
      stars: firstNumber(row.stars, item?.stars),
      stars_gained_24h: firstNumber(row.stars_gained_24h, row.stars_gained, item?.stars_gained),
      stars_gained_7d: base.id ? (week.get(base.id) ?? null) : null,
      growth_percentage: firstNumber(row.growth_percentage, item?.stars_growth_percentage),
      trend_status: trendFromScore(trendScore, asString(row.trend_status)),
    };
  });
}

export function parseSkills(
  value: unknown,
  catalog: RadarCatalogItem[],
  extras: ItemExtras[],
): RadarSkill[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  const extra = extrasById(extras);
  const extraName = extrasByName(extras);
  return asRecordArray(value).slice(0, 5).map((row) => {
    const rawId = firstString(row.id, row.item_id);
    const name = firstString(row.name);
    const item = lookupCatalog(rawId, name, cats, catsName);
    const extraRow = lookupExtras(rawId, name, extra, extraName);
    return {
      ...baseFromRow(row, item, extraRow),
      type: "skill",
      source: firstString(row.source, row.author, extraRow?.external_id, item?.source, extraRow?.source),
      author: firstString(row.author, extraRow?.external_id),
      installs: firstNumber(row.installs, item?.installs),
      installs_gained: firstNumber(row.installs_gained, item?.installs_gained),
      growth_percentage: firstNumber(row.growth_percentage, item?.installs_growth_percentage),
    };
  });
}

export function parseMcps(
  value: unknown,
  catalog: RadarCatalogItem[],
  extras: ItemExtras[],
): RadarMcp[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  const extra = extrasById(extras);
  const extraName = extrasByName(extras);
  return asRecordArray(value).slice(0, 3).map((row) => {
    const rawId = firstString(row.id, row.item_id);
    const name = firstString(row.name);
    const item = lookupCatalog(rawId, name, cats, catsName);
    const extraRow = lookupExtras(rawId, name, extra, extraName);
    return {
      ...baseFromRow(row, item, extraRow),
      type: "mcp",
      is_remote: asBoolean(row.is_remote) ?? item?.is_remote ?? extraRow?.is_remote,
      package_registry: firstString(row.package_registry, extraRow?.package_registry),
      is_open_source: asBoolean(row.is_open_source) ?? extraRow?.is_open_source,
      requires_credentials: asBoolean(row.requires_credentials) ?? extraRow?.requires_credentials,
      install_difficulty: installDifficultyFrom(
        firstNumber(row.install_difficulty, row.installation_difficulty, extraRow?.installation_difficulty),
      ),
    };
  });
}

export function parseModels(
  value: unknown,
  catalog: RadarCatalogItem[],
  extras: ItemExtras[],
): RadarModel[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  const extra = extrasById(extras);
  const extraName = extrasByName(extras);
  return asRecordArray(value).slice(0, 3).map((row) => {
    const rawId = firstString(row.id, row.item_id);
    const name = firstString(row.name);
    const item = lookupCatalog(rawId, name, cats, catsName);
    const extraRow = lookupExtras(rawId, name, extra, extraName);
    return {
      ...baseFromRow(row, item, extraRow),
      type: "llm",
      provider: firstString(row.provider, item?.provider),
      price_input: firstNumber(row.price_input, item?.price_input, item?.price_input_per_million),
      price_output: firstNumber(row.price_output, item?.price_output, item?.price_output_per_million),
      context_window: firstNumber(row.context_window, row.context_length, item?.context_length),
      weekly_rank: firstNumber(row.weekly_rank, item?.weekly_rank),
      is_free: asBoolean(row.is_free) ?? item?.is_free,
      supports_tools: asBoolean(row.supports_tools) ?? item?.supports_tools,
      supports_reasoning: asBoolean(row.supports_reasoning) ?? item?.supports_reasoning,
      supports_structured_outputs:
        asBoolean(row.supports_structured_outputs) ?? item?.supports_structured_outputs,
    };
  });
}

export function parseVideos(
  value: unknown,
  catalog: RadarCatalogItem[],
  extras: ItemExtras[],
): RadarVideoPick[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  const extra = extrasById(extras);
  const extraName = extrasByName(extras);
  return asRecordArray(value)
    .flatMap((row) => {
      const rawId = firstString(row.id, row.item_id);
      const name = firstString(row.title, row.name);
      const item = lookupCatalog(rawId, name, cats, catsName);
      const extraRow = lookupExtras(rawId, name, extra, extraName);
      const language = firstString(row.language, item?.language);
      if (language && !isAllowedContentLanguage(language)) return [];
      const base = baseFromRow({ ...row, name: name ?? row.name }, item, extraRow);
      const videoId = firstString(row.video_id, row.external_id, item?.external_id, item?.video_id);
      if (!videoId) return [];
      return [{
        ...base,
        type: "video" as const,
        name: firstString(row.title, row.name, item?.name) ?? base.name,
        video_id: videoId,
        channel_name: firstString(row.channel_name, item?.channel_name),
        thumbnail_url: firstString(row.thumbnail_url, item?.thumbnail_url),
        published_at: firstString(row.published_at, item?.published_at),
        views: firstNumber(row.views, item?.views),
        likes: firstNumber(row.likes, item?.likes),
        comments: firstNumber(row.comments, item?.comments),
        views_per_hour: firstNumber(row.views_per_hour, item?.views_per_hour),
        views_gained: firstNumber(row.views_gained, item?.views_gained),
        growth_percentage: firstNumber(row.growth_percentage),
        channel_baseline_multiplier: firstNumber(
          row.channel_baseline_multiplier,
          row.channel_relative_performance,
          item?.channel_relative_performance,
        ),
        youtube_impact_score: firstNumber(row.youtube_impact_score, item?.youtube_impact_score),
        developer_relevance_score: firstNumber(
          row.developer_relevance_score,
          item?.developer_relevance_score,
        ),
        breakout: asBoolean(row.breakout) ?? asBoolean(row.is_breakout) ?? Boolean(item?.is_breakout),
        best_explanation:
          asBoolean(row.best_explanation) ?? Boolean(item?.best_explanation),
        duration_seconds: firstNumber(row.duration_seconds, item?.duration_seconds),
      }];
    })
    .slice(0, 3);
}

export function parsePriceChanges(
  value: unknown,
  catalog: RadarCatalogItem[],
): PriceChange[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  return asRecordArray(value)
    .slice(0, 6)
    .map((row) => {
      const rawId = firstString(row.id, row.item_id);
      const name = firstString(row.model, row.name);
      const item = lookupCatalog(rawId, name, cats, catsName);
      return {
        id: item?.id ?? (rawId && isUuid(rawId) ? rawId : undefined),
        slug: firstString(row.slug, item?.slug),
        model: firstString(row.model, row.name, item?.name) ?? "Modelo",
        provider: firstString(row.provider, item?.provider),
        previous_price: firstNumber(row.previous_price, row.previous_input),
        current_price: firstNumber(row.current_price, row.current_input, row.price_input),
        change_percentage: firstNumber(row.change_percentage, row.input_change_percentage),
        previous_input: firstNumber(row.previous_input, row.previous_input_price),
        current_input: firstNumber(row.current_input, row.price_input, row.price_input_per_million),
        input_change_percentage: firstNumber(row.input_change_percentage),
        previous_output: firstNumber(row.previous_output, row.previous_output_price),
        current_output: firstNumber(row.current_output, row.price_output, row.price_output_per_million),
        output_change_percentage: firstNumber(row.output_change_percentage),
        why_it_matters: firstString(row.why_it_matters),
        why_it_matters_en: firstString(row.why_it_matters_en),
      };
    })
    .filter(isSignificantPriceChange)
    .slice(0, 3);
}

export function parseRecommendations(
  value: unknown,
  catalog: RadarCatalogItem[],
): RadarRecommendation[] {
  const cats = catalogById(catalog);
  const catsName = catalogByName(catalog);
  return asRecordArray(value).slice(0, 3).map((row) => {
    const rawId = firstString(row.id, row.item_id);
    const name = firstString(row.name, row.model);
    const item = lookupCatalog(rawId, name, cats, catsName);
    const score = firstNumber(row.radar_score, item?.radar_score);
    return {
      id: item?.id ?? (rawId && isUuid(rawId) ? rawId : undefined),
      slug: firstString(row.slug, item?.slug),
      name: firstString(row.name, row.model, item?.name) ?? "Ítem",
      type: normalizeRadarType(row.type) ?? item?.type ?? null,
      reason: firstString(row.reason, row.why_it_matters, row.selection_reason, row.why_picked),
      summary: firstString(row.summary, row.reason, row.why_it_matters),
      why_picked: firstString(row.why_picked, row.reason, row.why_it_matters),
      audience: firstString(row.audience),
      recommended_action: firstString(row.recommended_action, row.action),
      reason_en: firstString(row.reason_en, row.why_it_matters_en, row.selection_reason_en),
      summary_en: firstString(row.summary_en, row.reason_en, row.why_it_matters_en),
      recommended_action_en: firstString(row.recommended_action_en, row.action_en),
      recommendation: normalizePriority(row.recommendation ?? row.radar_priority, score),
      radar_score: score,
      radar_priority: normalizePriority(row.radar_priority ?? row.recommendation, score),
      url: firstString(row.url, item?.url),
      youtube_impact_score: firstNumber(row.youtube_impact_score, item?.youtube_impact_score),
      developer_relevance_score: firstNumber(
        row.developer_relevance_score,
        item?.developer_relevance_score,
      ),
      best_explanation: asBoolean(row.best_explanation) ?? Boolean(item?.best_explanation),
      duration_seconds: firstNumber(row.duration_seconds, item?.duration_seconds),
      breakout: asBoolean(row.breakout) ?? asBoolean(row.is_breakout) ?? Boolean(item?.is_breakout),
    };
  });
}

export function fallbackWorthTrying(edition: Omit<DailyRadarEdition, "try_this_week" | "counts">): RadarRecommendation[] {
  const pool: RadarRecommendation[] = [
    ...edition.repos.map((item) => ({ item, type: "repo" as const })),
    ...edition.skills.map((item) => ({ item, type: "skill" as const })),
    ...edition.mcps.map((item) => ({ item, type: "mcp" as const })),
    ...edition.llms.map((item) => ({ item, type: "llm" as const })),
    ...edition.videos.map((item) => ({ item, type: "video" as const })),
    ...edition.tools.map((item) => ({ item, type: "tool" as const })),
  ]
    .map(({ item, type }) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      type,
      reason: item.why_it_matters || item.selection_reason || item.summary,
      summary: item.summary,
      reason_en: item.why_it_matters_en || item.selection_reason_en || item.summary_en,
      summary_en: item.summary_en,
      recommendation: item.radar_priority ?? item.recommendation,
      radar_score: item.radar_score,
      radar_priority: item.radar_priority,
      trend_score: item.trend_score,
      developer_value: item.developer_value,
      hype_risk: item.hype_risk,
      trend_status: "trend_status" in item ? item.trend_status : trendFromScore(item.trend_score),
      growth_percentage: "growth_percentage" in item ? item.growth_percentage : null,
      stars: "stars" in item ? item.stars : null,
      stars_gained_7d: "stars_gained_7d" in item ? item.stars_gained_7d : null,
      url: item.url,
      youtube_impact_score: "youtube_impact_score" in item ? item.youtube_impact_score : null,
      developer_relevance_score:
        "developer_relevance_score" in item ? item.developer_relevance_score : null,
      best_explanation: "best_explanation" in item ? Boolean(item.best_explanation) : false,
      duration_seconds: "duration_seconds" in item ? item.duration_seconds : null,
      breakout: "breakout" in item ? Boolean(item.breakout) : false,
    }))
    .sort((a, b) => (b.radar_score ?? 0) - (a.radar_score ?? 0));

  const preferred = pool.filter((item) => {
    const priority = normalizePriority(item.radar_priority ?? item.recommendation, item.radar_score);
    return (
      priority === "breakout" ||
      priority === "must_try" ||
      priority === "try" ||
      priority === "watch"
    );
  });
  return (preferred.length ? preferred : pool).slice(0, 3);
}

export function scoreLabel(score: number | null | undefined): RadarRecommendationType {
  return normalizePriority(null, score ?? 0) ?? "ignore";
}

export type CatalogLookup = {
  catalog: RadarCatalogItem[];
  extras: ItemExtras[];
  weekDeltas: { item_id: string; delta: number | null }[];
};

export function buildEdition(
  row: {
    radar_date: string;
    title: string | null;
    daily_summary: string | null;
    status?: string | null;
    created_at?: string | null;
    repos: unknown;
    skills: unknown;
    mcps: unknown;
    llms: unknown;
    videos?: unknown;
    tools?: unknown;
    price_changes: unknown;
    try_this_week: unknown;
  },
  lookup: CatalogLookup,
): DailyRadarEdition {
  const repos = parseRepositories(row.repos, lookup.catalog, lookup.extras, lookup.weekDeltas);
  const skills = parseSkills(row.skills, lookup.catalog, lookup.extras);
  const mcps = parseMcps(row.mcps, lookup.catalog, lookup.extras);
  const llms = parseModels(row.llms, lookup.catalog, lookup.extras);
  const videos = parseVideos(row.videos, lookup.catalog, lookup.extras);
  const tools = parseTools(row.tools);
  const price_changes = parsePriceChanges(row.price_changes, lookup.catalog);
  const parsedPicks = parseRecommendations(row.try_this_week, lookup.catalog);
  const try_this_week =
    parsedPicks.length > 0
      ? parsedPicks
      : fallbackWorthTrying({
          radar_date: row.radar_date,
          title: row.title,
          daily_summary: row.daily_summary,
          status: row.status,
          created_at: row.created_at,
          repos,
          skills,
          mcps,
          llms,
          videos,
          tools,
          price_changes,
        });

  const draft = {
    radar_date: row.radar_date,
    title: row.title,
    repos,
    skills,
    mcps,
    llms,
    videos,
    tools,
    price_changes,
    try_this_week,
  };
  const daily_summary = asString(row.daily_summary) || composeDailySignal(draft, "es");

  return {
    radar_date: row.radar_date,
    title: row.title,
    daily_summary,
    status: row.status,
    created_at: row.created_at,
    repos,
    skills,
    mcps,
    llms,
    videos,
    tools,
    price_changes,
    try_this_week,
    counts: {
      repos: repos.length,
      skills: skills.length,
      mcps: mcps.length,
      llms: llms.length,
      videos: videos.length,
      tools: tools.length,
    },
  };
}
