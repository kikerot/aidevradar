export type ParsedFreeLimit = {
  value: number | null;
  unit: string | null;
  period: string | null;
  text: string;
};

const PERIOD_MAP: Record<string, string> = {
  day: "day",
  daily: "day",
  month: "month",
  monthly: "month",
  year: "year",
  yearly: "year",
  annual: "year",
  week: "week",
  weekly: "week",
  hour: "hour",
  hourly: "hour",
};

const NUMBER_RE = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/;
const PERIOD_RE =
  /(?:\/|\bper\b)\s*(day|daily|month|monthly|year|yearly|annual|week|weekly|hour|hourly)\b/i;

function parseNumber(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

/**
 * Only extract a numeric limit when the official wording contains a parseable
 * number. Qualitative phrases ("Limited Agent requests") stay value=null.
 */
export function parseFreeLimit(officialText: string): ParsedFreeLimit {
  const text = officialText.trim();
  const empty: ParsedFreeLimit = { value: null, unit: null, period: null, text };
  if (!text) return empty;

  const numberMatch = text.match(NUMBER_RE);
  if (!numberMatch) return empty;

  const value = parseNumber(numberMatch[1]);
  if (!Number.isFinite(value)) return empty;

  const afterNumber = text.slice((numberMatch.index ?? 0) + numberMatch[0].length).trim();
  const unitMatch = afterNumber.match(/^([A-Za-z][\w-]*)/);
  const unit = unitMatch?.[1]?.toLowerCase() ?? null;

  const periodMatch = text.match(PERIOD_RE);
  const periodKey = periodMatch?.[1]?.toLowerCase();
  const period = periodKey ? (PERIOD_MAP[periodKey] ?? null) : null;

  return { value, unit, period, text };
}
