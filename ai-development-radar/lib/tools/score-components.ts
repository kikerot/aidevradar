import type { PricingLabel } from "@/lib/tools/constants";
import { toolRadarScore, type ToolScoreComponents } from "@/lib/tools/score";
import { isToolBreakout, type ToolBreakoutSignals } from "@/lib/tools/breakout";

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function toolScoreComponentsFromFacts(facts: {
  usefulness?: number | null;
  stars?: number | null;
  starsGrowthPct?: number | null;
  ageDays?: number | null;
  hasDocs?: boolean;
  changelogFreshDays?: number | null;
  pricingLabels?: readonly PricingLabel[] | null;
  cheapestPaid?: number | null;
  highImpactEvents30d?: number | null;
}): ToolScoreComponents {
  const labels = new Set(facts.pricingLabels ?? []);
  let priceValue = 40;
  if (labels.has("UNKNOWN") && labels.size === 1) priceValue = 25;
  if (labels.has("FREE") || labels.has("OPEN_SOURCE") || labels.has("SELF_HOSTED_FREE")) {
    priceValue = 80;
  }
  if (labels.has("FREE_WITH_LIMITS") || labels.has("FREE_TRIAL") || labels.has("BYOK")) {
    priceValue = Math.max(priceValue, 70);
  }
  if (labels.has("PAID_ONLY") && facts.cheapestPaid != null) {
    priceValue = facts.cheapestPaid <= 20 ? 65 : facts.cheapestPaid <= 40 ? 50 : 35;
  }
  if (labels.has("ENTERPRISE") && !labels.has("FREE") && !labels.has("FREE_WITH_LIMITS")) {
    priceValue = Math.min(priceValue, 40);
  }

  const stars = facts.stars ?? 0;
  const growth = Math.max(0, facts.starsGrowthPct ?? 0);
  const adoption = clamp(Math.log10(stars + 1) * 22 + Math.min(growth, 40));

  const age = facts.ageDays ?? 0;
  const maturity = clamp(Math.min(age / 3.65, 80) + (stars > 1000 ? 15 : 0));

  const community = clamp(Math.log10(stars + 1) * 28);

  const docs = facts.hasDocs ? 55 : 15;
  const changelog =
    facts.changelogFreshDays == null
      ? 0
      : facts.changelogFreshDays <= 30
        ? 40
        : facts.changelogFreshDays <= 90
          ? 20
          : 5;
  const documentation = clamp(docs + changelog);

  const updates = clamp((facts.highImpactEvents30d ?? 0) * 25);

  return {
    usefulness: clamp(facts.usefulness ?? 50),
    adoption,
    updates,
    priceValue,
    maturity,
    community,
    documentation,
  };
}

export function toolBreakoutFromFacts(
  components: ToolScoreComponents,
  signals?: ToolBreakoutSignals | null,
): { score: number; isBreakout: boolean } {
  const score = toolRadarScore(components);
  return { score, isBreakout: isToolBreakout(score, signals) };
}
