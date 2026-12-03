import type { RadarCatalogItem, RadarRecommendation } from "@/lib/radar/types";
import type { RadarVideo } from "@/lib/youtube/types";
import { isTopStoryEligible, type TopNewsCandidate } from "@/lib/news/rank";
import { isToolBreakout } from "@/lib/tools/breakout";
import { CATALOG_BREAKOUT, VIDEO_HOME_MIN_CONFIDENCE, VIDEO_HOME_MIN_RELEVANCE } from "@/lib/radar/trust/constants";
import { confidenceRank, resolveDataConfidence } from "@/lib/radar/trust/confidence";
import { containsPlaceholderText, hasSubstantiveText } from "@/lib/radar/trust/content-quality";
import { toTrustInput, authoritativeScoreForItem } from "@/lib/radar/trust/display-score";
import { resolveScoreReadiness } from "@/lib/radar/trust/readiness";
import type { PublicationDecision } from "@/lib/radar/trust/types";

function hasExceptionalCatalogSignal(item: RadarCatalogItem): boolean {
  if (item.is_breakout === true) return true;
  const stars = item.stars_gained ?? 0;
  const starGrowth = item.stars_growth_percentage ?? 0;
  const installGrowth = item.installs_growth_percentage ?? 0;
  return (
    stars >= CATALOG_BREAKOUT.minStarsGained ||
    starGrowth >= CATALOG_BREAKOUT.minGrowthPct ||
    installGrowth >= CATALOG_BREAKOUT.minGrowthPct
  );
}

/** Fail-closed breakout for homepage/catalog families. */
export function isCatalogBreakout(item: RadarCatalogItem): boolean {
  const readiness = resolveScoreReadiness(toTrustInput(item));
  if (readiness !== "ready") return false;

  const score = authoritativeScoreForItem(item) ?? item.radar_score;
  if (score == null || Number(score) < CATALOG_BREAKOUT.minScore) return false;

  switch (item.type) {
    case "tool":
      return isToolBreakout(score, {
        importantLaunch: item.is_breakout === true,
        majorBreakthrough: item.is_breakout === true,
        exceptionalAdoption: item.is_breakout === true,
        strongPriceValueShift: item.is_breakout === true,
        largeMigration: item.is_breakout === true,
      });
    case "video":
      return item.is_breakout === true;
    case "repo":
    case "skill":
    case "mcp":
    case "llm":
      return hasExceptionalCatalogSignal(item);
    default:
      return false;
  }
}

export function publicationDecision(
  item: RadarCatalogItem,
  surface: "homepage" | "editorial" | "directory" | "detail" = "directory",
): PublicationDecision {
  const trust = toTrustInput(item);
  const readiness = resolveScoreReadiness(trust);
  const confidence = resolveDataConfidence(trust);

  if (item.analysis_status === "failed") return "blocked";
  if (containsPlaceholderText(item.ai_summary, item.description, item.why_it_matters)) {
    return surface === "detail" ? "category_only" : "blocked";
  }

  if (surface === "detail") return "eligible";

  if (item.type === "tool") {
    if (readiness === "unavailable") return surface === "homepage" ? "blocked" : "category_only";
    if (surface === "homepage") {
      const verified =
        item.verification_status === "VERIFIED" ||
        item.verification_status === "RECENTLY_VERIFIED";
      if (!verified && confidenceRank(confidence) < confidenceRank("medium")) {
        return "blocked";
      }
      if (item.radar_score === 0 && !verified) return "blocked";
    }
    return confidence === "incomplete" ? "category_only" : "eligible";
  }

  if (readiness === "unavailable") return surface === "homepage" ? "blocked" : "category_only";
  if (confidence === "incomplete" && surface !== "directory") return "blocked";
  if (confidence === "low" && surface === "homepage") return "category_only";

  return "eligible";
}

export function isHomepageEligibleCatalogItem(item: RadarCatalogItem): boolean {
  return publicationDecision(item, "homepage") === "eligible";
}

export function isEditorialEligibleCatalogItem(item: RadarCatalogItem): boolean {
  return publicationDecision(item, "editorial") === "eligible";
}

export function isEditorialEligiblePick(
  pick: RadarRecommendation,
  catalogMatch: RadarCatalogItem | undefined,
): boolean {
  if (!pick.name?.trim()) return false;
  if (containsPlaceholderText(pick.summary, pick.reason, pick.name)) return false;
  if (catalogMatch) return isEditorialEligibleCatalogItem(catalogMatch);
  return hasSubstantiveText(pick.summary) || hasSubstantiveText(pick.reason);
}

export function isHomepageEligibleVideo(item: RadarVideo): boolean {
  const relevance = item.developer_relevance_score ?? 0;
  if (relevance < VIDEO_HOME_MIN_RELEVANCE) return false;
  if (item.recommendation === "ignore") return false;

  const trust = toTrustInput({
    type: "video",
    developer_relevance_score: item.developer_relevance_score,
    youtube_impact_score: item.youtube_impact_score,
    radar_score: item.radar_score,
  });
  const readiness = resolveScoreReadiness(trust);
  const confidence = resolveDataConfidence(trust);
  if (readiness === "unavailable") return false;
  if (confidenceRank(confidence) < confidenceRank(VIDEO_HOME_MIN_CONFIDENCE)) return false;
  if (containsPlaceholderText(item.summary, item.why_it_matters)) return false;
  return true;
}

export function isHomepageEligibleNews(candidate: TopNewsCandidate): boolean {
  return isTopStoryEligible(candidate);
}

export function preferVerifiedTools(a: RadarCatalogItem, b: RadarCatalogItem): number {
  const rank = (status: string | null | undefined) => {
    if (status === "VERIFIED") return 3;
    if (status === "RECENTLY_VERIFIED") return 2;
    if (status === "STALE") return 1;
    return 0;
  };
  const diff = rank(b.verification_status) - rank(a.verification_status);
  if (diff !== 0) return diff;
  return (b.radar_score ?? 0) - (a.radar_score ?? 0);
}

export function filterFeaturedTools(items: RadarCatalogItem[]): RadarCatalogItem[] {
  const eligible = items.filter((item) => isHomepageEligibleCatalogItem(item));
  return eligible.toSorted(preferVerifiedTools);
}
