import { isBreakout } from "@/lib/radar/levels";
import type {
  BiggestPriceDrop,
  EditorPick,
  RadarCatalogItem,
  RadarRecommendation,
} from "@/lib/radar/types";
import { itemPath } from "@/lib/site";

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
  const hit = items.find((item) =>
    isBreakout(item.radar_score, { starsGained: item.stars_gained }),
  );
  if (hit) return hit;
  // Never leave the home breakout slot empty when catalog has rows.
  return items.toSorted((a, b) => (b.radar_score ?? 0) - (a.radar_score ?? 0))[0] ?? null;
}
