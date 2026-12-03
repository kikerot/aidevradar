import { cache } from "react";
import "server-only";
import { getSql, withDbTimeout } from "@/lib/db";
import {
  capHomeList,
  HOME_CAPS,
  intelligenceDay,
  madridDateKey,
  pickBreakout,
  pickEditorPick,
  pickModelDropDimension,
  pickTopSignals,
  pickBiggestChange,
  pickCostOpportunity,
  buildEditorPickCard,
  buildCompactRows,
  selectBiggestPriceDrop,
  type PriceDropCandidateInput,
} from "@/lib/radar/home-map";
import { getBiggestSignalEvent } from "@/lib/radar/signals/queries";
import { getCatalog, getLatestDaily } from "@/lib/radar/queries";
import { getHomeTools } from "@/lib/radar/tool-queries";
import { getTopNewsCandidates } from "@/lib/radar/news-queries";
import { pickTopNews } from "@/lib/radar/news-map";
import type { BiggestPriceDrop, HomeExecutive, RadarCatalogItem } from "@/lib/radar/types";
import { parseRecommendations } from "@/lib/radar/utils";
import { getHomeVideos, parseDailyRadarVideos } from "@/lib/radar/video-queries";
import {
  filterFeaturedTools,
  isEditorialEligiblePick,
  isHomepageEligibleVideo,
} from "@/lib/radar/trust/publication-gate";
import { itemPath } from "@/lib/site";

function asDateKey(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

export function emptyHomeExecutive(): HomeExecutive {
  const day = intelligenceDay();
  return {
    radarDate: null,
    dailyHref: "/radar",
    intelligenceDay: day,
    positioning: { kicker: "", h1: "", lead: "" },
    editorPick: null,
    editorPickCard: null,
    biggestChange: null,
    bigStory: null,
    video: null,
    videoOfDay: null,
    topSignals: [],
    costOpportunity: null,
    priceDrop: null,
    breakout: null,
    topNews: null,
    topRadar: [],
    topTools: [],
    topRepos: [],
    topSkills: [],
    topModels: [],
    compact: { tools: [], repos: [], skills: [], models: [] },
    dailyRadarCta: { date: day, href: "/radar" },
  };
}

type ModelDropRow = {
  item_id: string;
  name: string | null;
  slug?: string | null;
  metric_date: string;
  input_price_change_percentage: number | null;
  previous_input_price: number | null;
  price_input_per_million: number | null;
  output_price_change_percentage: number | null;
  previous_output_price: number | null;
  price_output_per_million: number | null;
};

type ToolDropRow = {
  id: string;
  name: string | null;
  slug: string | null;
  title: string | null;
  previous_value: string | null;
  new_value: string | null;
  percentage_change: number | null;
  verified: boolean | null;
  event_type: string | null;
  effective_at: string | null;
  detected_at: string | null;
};

async function loadModelDropRows(radarDate: string): Promise<ModelDropRow[]> {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        pc.item_id,
        pc.name,
        pc.metric_date,
        pc.price_input_per_million,
        pc.previous_input_price,
        pc.input_price_change_percentage,
        pc.price_output_per_million,
        pc.previous_output_price,
        pc.output_price_change_percentage,
        i.slug
      from public.llm_price_changes as pc
      left join public.radar_items as i on i.id = pc.item_id
      where pc.metric_date = ${radarDate}::date
        and (
          (
            pc.input_price_change_percentage < 0
            and pc.previous_input_price is not null
            and pc.price_input_per_million is not null
          )
          or (
            pc.output_price_change_percentage < 0
            and pc.previous_output_price is not null
            and pc.price_output_per_million is not null
          )
        )
    `;
    return rows as unknown as ModelDropRow[];
  }, [] as ModelDropRow[]);
}

async function loadToolDropRows(radarDate: string): Promise<ToolDropRow[]> {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        e.id,
        e.title,
        e.previous_value,
        e.new_value,
        e.percentage_change,
        e.verified,
        e.event_type,
        e.effective_at,
        e.detected_at,
        c.name,
        c.slug
      from public.tool_events as e
      join public.radar_catalog as c on c.id = e.tool_id
      where e.event_type = 'PRICE_DECREASE'
        and e.verified is true
        and e.percentage_change < 0
        and c.type = 'tool'
        and c.slug is not null
        and coalesce(c.publish_status, 'published') = 'published'
        and (timezone('Europe/Madrid', coalesce(e.effective_at, e.detected_at)))::date = ${radarDate}::date
    `;
    return rows as unknown as ToolDropRow[];
  }, [] as ToolDropRow[]);
}

export async function getBiggestPriceDrop(radarDate: string): Promise<BiggestPriceDrop | null> {
  const [models, tools] = await Promise.all([
    loadModelDropRows(radarDate),
    loadToolDropRows(radarDate),
  ]);

  const candidates: PriceDropCandidateInput[] = [];

  for (const row of models) {
    const dimension = pickModelDropDimension(row);
    if (!dimension) continue;
    candidates.push({
      kind: "model",
      id: String(row.item_id),
      name: String(row.name ?? ""),
      slug: row.slug ?? null,
      previous: dimension.previous,
      current: dimension.current,
      percentage: dimension.percentage,
      dimension: dimension.dimension,
      effectiveDate: asDateKey(row.metric_date),
      radarDate,
    });
  }

  for (const row of tools) {
    candidates.push({
      kind: "tool",
      id: String(row.id),
      name: String(row.name ?? ""),
      slug: row.slug ?? null,
      previous: Number(row.previous_value),
      current: Number(row.new_value),
      percentage: Number(row.percentage_change),
      dimension: String(row.title ?? ""),
      effectiveDate: madridDateKey(row.effective_at ?? row.detected_at),
      radarDate,
      verified: row.verified === true,
      eventType: row.event_type,
    });
  }

  return selectBiggestPriceDrop(candidates);
}

function enrichEditorPick(
  pick: ReturnType<typeof pickEditorPick>,
  catalog: RadarCatalogItem[],
) {
  if (!pick) return null;
  const match = catalog.find(
    (item) => (pick.id && item.id === pick.id) || (pick.slug && item.slug === pick.slug),
  );
  if (!match) return pick;
  return {
    ...pick,
    radar_score: pick.radar_score ?? match.radar_score,
    radar_priority: pick.radar_priority ?? match.radar_priority,
    stars: pick.stars ?? match.stars,
    growth_percentage:
      pick.growth_percentage ??
      (match.type === "skill" ? match.installs_growth_percentage : match.stars_growth_percentage),
    href: pick.href ?? (match.slug ? itemPath(match.type, match.slug) : null),
  };
}

export const getHomeExecutive = cache(async (): Promise<HomeExecutive> => {
  try {
    const dailyPromise = getLatestDaily();
    const listsPromise = Promise.all([
      getCatalog({ indexable: true, limit: HOME_CAPS.topRadar }),
      getCatalog({ type: "repo", limit: HOME_CAPS.topRepos }),
      getCatalog({ type: "skill", limit: HOME_CAPS.topSkills }),
      getCatalog({ type: "llm", indexable: true, limit: HOME_CAPS.topModels }),
      getHomeVideos(HOME_CAPS.video),
      getHomeTools(),
      getCatalog({ indexable: true, limit: 100 }),
      getCatalog({ limit: HOME_CAPS.topRadar }),
      getCatalog({ type: "llm", limit: HOME_CAPS.topModels }),
      getCatalog({ limit: 100 }),
      getTopNewsCandidates(),
    ]);

    const daily = await dailyPromise;
    const radarDate = daily?.radar_date ? asDateKey(daily.radar_date) : intelligenceDay();
    const dailyHref = daily?.radar_date ? `/radar/${asDateKey(daily.radar_date)}` : "/radar";

    const [
      [
        topRadarIndexed,
        topRepos,
        topSkills,
        topModelsIndexed,
        videos,
        tools,
        lookupIndexed,
        topRadarFallback,
        topModelsFallback,
        lookupFallback,
        newsCandidates,
      ],
      priceDrop,
    ] = await Promise.all([listsPromise, getBiggestPriceDrop(radarDate)]);

    const topRadar = topRadarIndexed.length ? topRadarIndexed : topRadarFallback;
    const topModels = topModelsIndexed.length ? topModelsIndexed : topModelsFallback;
    const lookup = lookupIndexed.length ? lookupIndexed : lookupFallback;

    const recommendations = parseRecommendations(daily?.try_this_week, lookup);
    const rawPick = pickEditorPick(recommendations);
    const catalogMatch = rawPick
      ? lookup.find(
          (item) => (rawPick.id && item.id === rawPick.id) || (rawPick.slug && item.slug === rawPick.slug),
        )
      : undefined;
    const editorPick =
      rawPick && isEditorialEligiblePick(rawPick, catalogMatch)
        ? enrichEditorPick(rawPick, lookup)
        : null;
    const editorPickCard = editorPick ? buildEditorPickCard(editorPick, catalogMatch) : null;

    const featuredTools = capHomeList(filterFeaturedTools(tools), HOME_CAPS.topTools);
    const breakout = pickBreakout(lookup);
    const signalSince = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const signalEvent = await getBiggestSignalEvent(signalSince);
    const biggestChange = pickBiggestChange({ priceDrop, catalog: lookup, signalEvent });
    const excludeIds = new Set<string>();
    if (editorPick?.id) excludeIds.add(editorPick.id);
    if (biggestChange?.id) excludeIds.add(biggestChange.id);
    if (breakout?.id) excludeIds.add(breakout.id);
    const topSignals = pickTopSignals(lookup, excludeIds, HOME_CAPS.topRadar);

    const priceDropCatalog =
      priceDrop?.kind === "tool"
        ? lookup.find((item) => item.id === priceDrop.id)
        : priceDrop?.kind === "model"
          ? lookup.find((item) => item.id === priceDrop.id)
          : undefined;
    const costOpportunity = pickCostOpportunity(priceDrop, priceDropCatalog ?? null);

    const dailyVideos = parseDailyRadarVideos(daily?.videos);
    const eligibleVideo =
      videos.find((v) => isHomepageEligibleVideo(v)) ??
      dailyVideos.find((v) => isHomepageEligibleVideo(v)) ??
      dailyVideos[0] ??
      null;

    let topNews = null;
    try {
      topNews = pickTopNews(newsCandidates);
    } catch {
      topNews = null;
    }

    return {
      radarDate: daily?.radar_date ? asDateKey(daily.radar_date) : null,
      dailyHref,
      intelligenceDay: radarDate,
      positioning: { kicker: "", h1: "", lead: "" },
      editorPick,
      editorPickCard,
      biggestChange,
      bigStory: topNews,
      video: eligibleVideo,
      videoOfDay: eligibleVideo,
      topSignals,
      costOpportunity,
      priceDrop,
      breakout,
      topNews,
      topRadar: capHomeList(topRadar, HOME_CAPS.topRadar),
      topTools: featuredTools,
      topRepos: capHomeList(topRepos, HOME_CAPS.topRepos),
      topSkills: capHomeList(topSkills, HOME_CAPS.topSkills),
      topModels: capHomeList(topModels, HOME_CAPS.topModels),
      compact: buildCompactRows({
        tools: featuredTools,
        repos: capHomeList(topRepos, HOME_CAPS.topRepos),
        skills: capHomeList(topSkills, HOME_CAPS.topSkills),
        models: capHomeList(topModels, HOME_CAPS.topModels),
      }),
      dailyRadarCta: { date: daily ? radarDate : "", href: dailyHref },
    };
  } catch (error) {
    console.warn("Home executive data unavailable:", error instanceof Error ? error.message : error);
    return emptyHomeExecutive();
  }
});
