import type { DailyToolKind, RadarDailyTool } from "@/lib/radar/types";

export const DAILY_TOOL_KINDS = [
  "NEW_TOOL",
  "MAJOR_UPDATE",
  "PRICE_DROP",
  "PRICE_INCREASE",
  "FREE_PLAN_CHANGE",
  "BREAKOUT_TOOL",
] as const satisfies readonly DailyToolKind[];

const KIND_SET = new Set<string>(DAILY_TOOL_KINDS);

type ToolRow = Record<string, unknown>;

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapTool(row: ToolRow): RadarDailyTool | null {
  const name = asString(row.name);
  const slug = asString(row.slug);
  const kind = asString(row.kind);
  if (!name || !slug || !kind || !KIND_SET.has(kind)) return null;
  return {
    type: "tool",
    name,
    slug,
    kind: kind as DailyToolKind,
    id: asString(row.id) ?? undefined,
    category: asString(row.category),
    radar_score: asNumber(row.radar_score),
    radar_priority: asString(row.radar_priority),
    recommendation: asString(row.recommendation) ?? asString(row.radar_priority),
    pricing_summary: asString(row.pricing_summary),
    cheapest_paid_price: asNumber(row.cheapest_paid_price),
    cheapest_paid_currency: asString(row.cheapest_paid_currency),
    free_limit_text: asString(row.free_limit_text),
    latest_change: asString(row.latest_change),
    why_it_matters: asString(row.why_it_matters),
    summary: asString(row.summary),
    selection_reason: asString(row.selection_reason),
    previous_price: asNumber(row.previous_price),
    new_price: asNumber(row.new_price),
    percentage_change: asNumber(row.percentage_change),
    developer_impact: asString(row.developer_impact),
    event_id: asString(row.event_id),
    verification_status: asString(row.verification_status),
  };
}

/** Daily `radar_daily.tools`: max 5, no padding, numbers only when already in JSON. */
export function parseTools(value: unknown): RadarDailyTool[] {
  if (!Array.isArray(value)) return [];
  const out: RadarDailyTool[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const mapped = mapTool(row as ToolRow);
    if (!mapped) continue;
    out.push(mapped);
    if (out.length >= 5) break;
  }
  return out;
}
