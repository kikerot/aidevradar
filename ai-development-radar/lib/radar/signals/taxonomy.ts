/** Unified signal taxonomy — keep in sync with signal_events sync SQL and home.v2.signalType i18n. */

export const POSITIVE_SIGNAL_TYPES = [
  "breakout",
  "accelerating",
  "adoption_spike",
  "price_drop",
  "new_release",
  "free_tier_improved",
] as const;

export const CAUTION_SIGNAL_TYPES = [
  "cooling",
  "price_increase",
  "free_tier_reduced",
  "stale_data",
  "losing_momentum",
] as const;

export const ALL_SIGNAL_TYPES = [...POSITIVE_SIGNAL_TYPES, ...CAUTION_SIGNAL_TYPES] as const;

export type SignalTaxonomyType = (typeof ALL_SIGNAL_TYPES)[number];

export type SignalPolarity = "positive" | "caution";

export function signalPolarity(type: string): SignalPolarity {
  return (CAUTION_SIGNAL_TYPES as readonly string[]).includes(type) ? "caution" : "positive";
}

export function signalLabelKey(type: string): string {
  return `signals.type.${type}`;
}

export function mapToolEventType(eventType: string): SignalTaxonomyType | null {
  switch (eventType) {
    case "PRICE_DECREASE":
      return "price_drop";
    case "PRICE_INCREASE":
      return "price_increase";
    case "FREE_LIMIT_DECREASE":
    case "FREE_PLAN_REMOVED":
      return "free_tier_reduced";
    case "FREE_LIMIT_INCREASE":
    case "NEW_FREE_PLAN":
      return "free_tier_improved";
    case "MAJOR_RELEASE":
    case "FEATURE_RELEASE":
    case "NEW_PAID_PLAN":
      return "new_release";
    case "DEPRECATION":
      return "losing_momentum";
    default:
      return "new_release";
  }
}

export function mapLlmPriceChange(
  inputPct: number | null | undefined,
  outputPct: number | null | undefined,
): { signalType: SignalTaxonomyType; magnitude: number } | null {
  const input = inputPct ?? 0;
  const output = outputPct ?? 0;
  const useInput = Math.abs(input) >= Math.abs(output);
  const pct = useInput ? input : output;
  if (Math.abs(pct) < 0.5) return null;
  return {
    signalType: pct < 0 ? "price_drop" : "price_increase",
    magnitude: pct,
  };
}

export function mapGrowthSignal(
  growthPct: number | null | undefined,
  starsGained: number | null | undefined,
): SignalTaxonomyType | null {
  const growth = growthPct ?? 0;
  const gained = starsGained ?? 0;
  if (growth >= 25) return "adoption_spike";
  if (growth >= 12) return "accelerating";
  if (growth <= -15) return "cooling";
  if (gained <= -30) return "losing_momentum";
  return null;
}

export function mapNewsSignal(impact: number, isBreakout = false): SignalTaxonomyType | null {
  if (impact < 60) return null;
  return isBreakout ? "breakout" : "new_release";
}

export function mapHomeSignalToTaxonomy(homeType: string): SignalTaxonomyType | null {
  if ((ALL_SIGNAL_TYPES as readonly string[]).includes(homeType)) {
    return homeType as SignalTaxonomyType;
  }
  return null;
}
