import { isCatalogBreakout, isHomepageEligibleCatalogItem } from "@/lib/radar/trust/publication-gate";
import {
  authoritativeScoreForItem,
  resolveTrustSnapshot,
  toTrustInput,
} from "@/lib/radar/trust/display-score";
import type { SignalEvent } from "@/lib/radar/signals/queries";
import type {
  BiggestPriceDrop,
  ChangeSpotlight,
  CompactRow,
  CostOpportunity,
  DataConfidence,
  EditorPick,
  EditorPickCard,
  HomeChangeKind,
  HomeSignalType,
  RadarCatalogItem,
  RadarRecommendation,
  ScoreReadiness,
  SignalCard,
} from "@/lib/radar/types";
import { formatCompact, formatPct, itemPath } from "@/lib/site";

export const HOME_CAPS = {
  editorPick: 1,
  video: 1,
  breakout: 1,
  priceDrop: 1,
  topRadar: 5,
  topTools: 3,
  topRepos: 5,
  topSkills: 5,
  topModels: 5,
} as const;

export function intelligenceDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(now);
}

export function madridDateKey(value: Date | string | null | undefined): string {
  if (value == null) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "";
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(parsed);
  }
  if (Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(value);
}

export function capHomeList<T>(items: T[] | null | undefined, limit: number): T[] {
  return (items ?? []).slice(0, limit);
}

function pickHref(type: string | null | undefined, slug: string | null | undefined): string | null {
  if (!slug || !type) return null;
  return itemPath(type, slug);
}

export function pickEditorPick(
  recommendations: RadarRecommendation[] | null | undefined,
): EditorPick | null {
  const first = recommendations?.[0];
  if (!first?.name) return null;
  const type = first.type ? String(first.type) : null;
  const slug = first.slug ?? null;
  return {
    ...first,
    href: pickHref(type, slug),
  };
}

export type ModelPriceRow = {
  input_price_change_percentage?: number | null;
  previous_input_price?: number | null;
  price_input_per_million?: number | null;
  output_price_change_percentage?: number | null;
  previous_output_price?: number | null;
  price_output_per_million?: number | null;
};

export type ModelDropDimension = {
  previous: number;
  current: number;
  percentage: number;
  dimension: "input" | "output";
};

function asFiniteNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : null;
}

function finiteNegativePair(
  percentage: number | null | undefined,
  previous: number | null | undefined,
  current: number | null | undefined,
): { previous: number; current: number; percentage: number } | null {
  const pct = asFiniteNumber(percentage);
  const prev = asFiniteNumber(previous);
  const curr = asFiniteNumber(current);
  if (pct == null || prev == null || curr == null || pct >= 0) return null;
  return { previous: prev, current: curr, percentage: pct };
}

export function pickModelDropDimension(row: ModelPriceRow): ModelDropDimension | null {
  const input = finiteNegativePair(
    row.input_price_change_percentage,
    row.previous_input_price,
    row.price_input_per_million,
  );
  const output = finiteNegativePair(
    row.output_price_change_percentage,
    row.previous_output_price,
    row.price_output_per_million,
  );
  if (input && output) {
    if (output.percentage < input.percentage) {
      return { ...output, dimension: "output" };
    }
    return { ...input, dimension: "input" };
  }
  if (output) return { ...output, dimension: "output" };
  if (input) return { ...input, dimension: "input" };
  return null;
}

export type PriceDropCandidateInput = {
  kind: "model" | "tool";
  id: string;
  name: string;
  slug: string | null;
  previous: number | null | undefined;
  current: number | null | undefined;
  percentage: number | null | undefined;
  dimension: string;
  effectiveDate: string;
  radarDate: string;
  verified?: boolean | null;
  eventType?: string | null;
};

export function isEligiblePriceDrop(candidate: PriceDropCandidateInput): boolean {
  const previous = asFiniteNumber(candidate.previous);
  const current = asFiniteNumber(candidate.current);
  const percentage = asFiniteNumber(candidate.percentage);
  if (previous == null || current == null || percentage == null || percentage >= 0) {
    return false;
  }
  if (madridDateKey(candidate.effectiveDate) !== madridDateKey(candidate.radarDate)) {
    return false;
  }
  if (candidate.kind === "tool") {
    if (candidate.verified !== true) return false;
    if (candidate.eventType && candidate.eventType !== "PRICE_DECREASE") return false;
  }
  return true;
}

export function toBiggestPriceDrop(candidate: PriceDropCandidateInput): BiggestPriceDrop | null {
  if (!isEligiblePriceDrop(candidate)) return null;
  const slug = candidate.slug;
  return {
    kind: candidate.kind,
    id: candidate.id,
    name: candidate.name,
    slug,
    href: slug ? (candidate.kind === "tool" ? `/tools/${slug}` : `/models/${slug}`) : null,
    previous: Number(candidate.previous),
    current: Number(candidate.current),
    percentage: Number(candidate.percentage),
    dimension: candidate.dimension,
    effectiveDate: madridDateKey(candidate.effectiveDate),
  };
}

function compareDrops(a: BiggestPriceDrop, b: BiggestPriceDrop): number {
  if (a.percentage !== b.percentage) return a.percentage - b.percentage;
  if (a.kind !== b.kind) return a.kind === "tool" ? -1 : 1;
  return a.name.localeCompare(b.name);
}

export function selectBiggestPriceDrop(
  candidates: PriceDropCandidateInput[],
): BiggestPriceDrop | null {
  const eligible = candidates
    .map(toBiggestPriceDrop)
    .filter((row): row is BiggestPriceDrop => row != null)
    .toSorted(compareDrops);
  return eligible[0] ?? null;
}

export function pickBreakout(items: RadarCatalogItem[]): RadarCatalogItem | null {
  if (!items.length) return null;
  return items.find((item) => isCatalogBreakout(item) && isHomepageEligibleCatalogItem(item)) ?? null;
}

function trustFromItem(item: RadarCatalogItem): {
  dataConfidence: DataConfidence;
  scoreReadiness: ScoreReadiness;
  trustLine: string | null;
} {
  const snapshot = resolveTrustSnapshot(toTrustInput(item));
  const verifiedAt = item.pricing_verified_at ?? null;
  return {
    dataConfidence: snapshot.dataConfidence,
    scoreReadiness: snapshot.scoreReadiness,
    trustLine: verifiedAt ? verifiedAt.slice(0, 10) : null,
  };
}

function itemHref(item: RadarCatalogItem): string | null {
  return item.slug ? itemPath(item.type, item.slug) : null;
}

function growthPct(item: RadarCatalogItem): number | null {
  const value = item.type === "skill" ? item.installs_growth_percentage : item.stars_growth_percentage;
  return value == null || Number.isNaN(Number(value)) ? null : Number(value);
}

function gained24h(item: RadarCatalogItem): number | null {
  const value = item.type === "skill" ? item.installs_gained : item.stars_gained;
  return value == null || Number.isNaN(Number(value)) ? null : Number(value);
}

function classifySignal(item: RadarCatalogItem): HomeSignalType | null {
  if (isCatalogBreakout(item)) return "breakout";
  const growth = growthPct(item) ?? 0;
  const gained = gained24h(item) ?? 0;
  if (growth >= 25 || gained >= 50) return "adoption_spike";
  if (growth >= 12 || gained >= 20) return "accelerating";
  if (item.type === "tool" && item.last_changed_at) return "new_release";
  if ((authoritativeScoreForItem(item) ?? item.radar_score ?? 0) >= 75) return "accelerating";
  return null;
}

function signalStrength(item: RadarCatalogItem, signalType: HomeSignalType): number {
  const score = authoritativeScoreForItem(item) ?? item.radar_score ?? 0;
  const growth = growthPct(item) ?? 0;
  const gained = gained24h(item) ?? 0;
  switch (signalType) {
    case "breakout":
      return 200 + score;
    case "adoption_spike":
      return 100 + growth + gained;
    case "accelerating":
      return 50 + score + growth * 0.5;
    default:
      return score;
  }
}

function signalTakeaway(item: RadarCatalogItem): string | null {
  const text = item.why_it_matters ?? item.ai_summary ?? item.description;
  return text?.trim() || null;
}

function signalMetric(item: RadarCatalogItem, locale: "es" | "en" = "es"): string | null {
  const growth = growthPct(item);
  if (growth != null && growth !== 0) return formatPct(growth);
  const gained = gained24h(item);
  if (gained != null) {
    const label = item.type === "skill" ? (locale === "en" ? "installs" : "inst.") : "★";
    return `+${formatCompact(gained, locale)} ${label}`;
  }
  const score = authoritativeScoreForItem(item);
  return score != null ? String(Math.round(score)) : null;
}

export function toSignalCard(item: RadarCatalogItem, signalType?: HomeSignalType): SignalCard | null {
  if (!isHomepageEligibleCatalogItem(item)) return null;
  const type = signalType ?? classifySignal(item);
  if (!type) return null;
  const trust = trustFromItem(item);
  return {
    id: item.id,
    entityType: item.type,
    name: item.name,
    href: itemHref(item),
    signalType: type,
    takeaway: signalTakeaway(item),
    metric: signalMetric(item),
    ...trust,
  };
}

export function pickTopSignals(
  catalog: RadarCatalogItem[],
  excludeIds: Set<string> = new Set(),
  limit = HOME_CAPS.topRadar,
): SignalCard[] {
  const ranked = catalog
    .filter((item) => !excludeIds.has(item.id))
    .map((item) => {
      const signalType = classifySignal(item);
      if (!signalType) return null;
      const card = toSignalCard(item, signalType);
      if (!card) return null;
      return { card, strength: signalStrength(item, signalType) };
    })
    .filter((row): row is { card: SignalCard; strength: number } => row != null)
    .toSorted((a, b) => b.strength - a.strength);

  const picked: SignalCard[] = [];
  const seenTypes = new Set<HomeSignalType>();
  for (const row of ranked) {
    if (picked.length >= limit) break;
    if (seenTypes.has(row.card.signalType) && picked.length < 3) continue;
    picked.push(row.card);
    seenTypes.add(row.card.signalType);
  }
  for (const row of ranked) {
    if (picked.length >= limit) break;
    if (picked.some((card) => card.id === row.card.id)) continue;
    picked.push(row.card);
  }
  return picked;
}

function priceDropToChange(drop: BiggestPriceDrop): ChangeSpotlight {
  return {
    id: drop.id,
    entityType: drop.kind === "tool" ? "tool" : "llm",
    name: drop.name,
    href: drop.href,
    changeKind: "price_drop",
    headline: drop.name,
    takeaway:
      drop.kind === "tool"
        ? `Verified price decrease on ${drop.dimension}`
        : `Model ${drop.dimension} tokens dropped ${Math.abs(drop.percentage).toFixed(0)}%`,
    metric: `${Math.abs(drop.percentage).toFixed(0)}%`,
    dataConfidence: "high",
    scoreReadiness: "ready",
    trustLine: drop.effectiveDate,
  };
}

function growthToChange(item: RadarCatalogItem): ChangeSpotlight {
  const trust = trustFromItem(item);
  const growth = growthPct(item);
  const gained = gained24h(item);
  return {
    id: item.id,
    entityType: item.type,
    name: item.name,
    href: itemHref(item),
    changeKind: "growth_spike",
    headline: item.name,
    takeaway: signalTakeaway(item) ?? item.name,
    metric: growth != null ? formatPct(growth) : gained != null ? `+${gained}` : null,
    ...trust,
  };
}

function breakoutToChange(item: RadarCatalogItem): ChangeSpotlight {
  const trust = trustFromItem(item);
  return {
    id: item.id,
    entityType: item.type,
    name: item.name,
    href: itemHref(item),
    changeKind: "breakout",
    headline: item.name,
    takeaway: signalTakeaway(item) ?? item.name,
    metric: signalMetric(item),
    ...trust,
  };
}

function mapSignalTypeToChangeKind(signalType: string): HomeChangeKind {
  switch (signalType) {
    case "price_drop":
      return "price_drop";
    case "breakout":
      return "breakout";
    case "adoption_spike":
    case "accelerating":
    case "cooling":
    case "losing_momentum":
      return "growth_spike";
    default:
      return "product_release";
  }
}

export function signalEventToChangeSpotlight(event: SignalEvent): ChangeSpotlight {
  const magnitude = event.magnitude;
  const metric =
    magnitude != null && Math.abs(magnitude) >= 0.5
      ? formatPct(magnitude)
      : magnitude != null
        ? String(magnitude)
        : null;
  return {
    id: event.id,
    entityType: event.entityType,
    name: event.title,
    href: event.href,
    changeKind: mapSignalTypeToChangeKind(event.signalType),
    headline: event.title,
    takeaway: event.summary ?? event.title,
    metric,
    dataConfidence: event.verified ? "high" : "medium",
    scoreReadiness: "ready",
    trustLine: event.detectedAt.slice(0, 10),
  };
}

export function pickBiggestChange(input: {
  priceDrop: BiggestPriceDrop | null;
  catalog: RadarCatalogItem[];
  signalEvent?: SignalEvent | null;
}): ChangeSpotlight | null {
  if (input.signalEvent) {
    return signalEventToChangeSpotlight(input.signalEvent);
  }

  const candidates: Array<{ score: number; spotlight: ChangeSpotlight }> = [];

  if (input.priceDrop) {
    candidates.push({
      score: Math.abs(input.priceDrop.percentage) * 12,
      spotlight: priceDropToChange(input.priceDrop),
    });
  }

  for (const item of input.catalog) {
    if (!isHomepageEligibleCatalogItem(item)) continue;
    if (isCatalogBreakout(item)) {
      candidates.push({ score: 140, spotlight: breakoutToChange(item) });
      continue;
    }
    const growth = growthPct(item) ?? 0;
    const gained = gained24h(item) ?? 0;
    if (growth >= 25 || gained >= 50) {
      candidates.push({ score: growth + gained * 0.8, spotlight: growthToChange(item) });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.spotlight ?? null;
}

export function pickCostOpportunity(
  priceDrop: BiggestPriceDrop | null,
  catalogMatch: RadarCatalogItem | null,
): CostOpportunity | null {
  if (!priceDrop) return null;
  const trust = catalogMatch ? trustFromItem(catalogMatch) : {
    dataConfidence: "high" as DataConfidence,
    scoreReadiness: "ready" as ScoreReadiness,
    trustLine: priceDrop.effectiveDate,
  };
  return {
    kind: priceDrop.kind,
    id: priceDrop.id,
    name: priceDrop.name,
    href: priceDrop.href,
    previous: priceDrop.previous,
    current: priceDrop.current,
    percentage: priceDrop.percentage,
    dimension: priceDrop.dimension,
    verifiedAt: trust.trustLine ?? priceDrop.effectiveDate,
    dataConfidence: trust.dataConfidence === "incomplete" ? "high" : trust.dataConfidence,
    scoreReadiness: trust.scoreReadiness === "unavailable" ? "ready" : trust.scoreReadiness,
  };
}

export function buildEditorPickCard(
  pick: EditorPick,
  catalogMatch: RadarCatalogItem | undefined,
): EditorPickCard {
  const trust = catalogMatch
    ? trustFromItem(catalogMatch)
    : {
        dataConfidence: "medium" as DataConfidence,
        scoreReadiness: "preliminary" as ScoreReadiness,
        trustLine: null,
      };
  const metric =
    pick.growth_percentage != null
      ? formatPct(pick.growth_percentage)
      : pick.stars != null
        ? String(pick.stars)
        : null;
  return {
    ...pick,
    whyPicked: pick.why_picked ?? pick.reason ?? pick.summary ?? null,
    audience: pick.audience ?? null,
    recommendedAction: pick.recommended_action ?? null,
    keyMetric: metric,
    ...trust,
  };
}

export function toCompactRow(item: RadarCatalogItem, metric: string): CompactRow {
  const trust = trustFromItem(item);
  return {
    id: item.id,
    entityType: item.type,
    name: item.name,
    href: itemHref(item),
    metric,
    radarScore: authoritativeScoreForItem(item) ?? item.radar_score ?? null,
    dataConfidence: trust.dataConfidence,
    scoreReadiness: trust.scoreReadiness,
  };
}

export function buildCompactRows(input: {
  tools: RadarCatalogItem[];
  repos: RadarCatalogItem[];
  skills: RadarCatalogItem[];
  models: RadarCatalogItem[];
  locale?: "es" | "en";
}): {
  tools: CompactRow[];
  repos: CompactRow[];
  skills: CompactRow[];
  models: CompactRow[];
} {
  const locale = input.locale ?? "es";
  return {
    tools: input.tools.slice(0, HOME_CAPS.topTools).map((item) =>
      toCompactRow(item, item.verification_status ?? "—"),
    ),
    repos: input.repos.slice(0, HOME_CAPS.topRepos).map((item) =>
      toCompactRow(
        item,
        [formatCompact(item.stars, locale), formatPct(item.stars_growth_percentage)].join(" · "),
      ),
    ),
    skills: input.skills.slice(0, HOME_CAPS.topSkills).map((item) =>
      toCompactRow(
        item,
        [formatCompact(item.installs, locale), formatPct(item.installs_growth_percentage)].join(" · "),
      ),
    ),
    models: input.models.slice(0, HOME_CAPS.topModels).map((item) =>
      toCompactRow(item, item.provider ?? "—"),
    ),
  };
}
