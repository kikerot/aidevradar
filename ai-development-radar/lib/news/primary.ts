import { NEWS_AUTHORITY_DEFAULTS } from "@/lib/news/constants";
import type { NewsSourceRole } from "@/lib/news/constants";

export type SourcePickInput = {
  id: string;
  authorityTier: keyof typeof NEWS_AUTHORITY_DEFAULTS | string;
  sourceRole?: NewsSourceRole | string | null;
  url?: string | null;
};

const TIER_RANK: Record<string, number> = {
  official: 100,
  specialist: 80,
  general: 50,
  community: 10,
  unknown: 5,
};

/**
 * Prefer official PRIMARY, then specialist ANALYSIS.
 * Hacker News / community is never primary when anything else exists.
 */
export function pickPrimarySource(sources: SourcePickInput[]): SourcePickInput | null {
  if (!sources.length) return null;
  const nonCommunity = sources.filter((s) => {
    const tier = String(s.authorityTier).toLowerCase();
    const role = String(s.sourceRole ?? "").toUpperCase();
    return tier !== "community" && role !== "COMMUNITY";
  });
  const pool = nonCommunity.length ? nonCommunity : sources;
  const sorted = [...pool].sort((a, b) => {
    const tierA = TIER_RANK[String(a.authorityTier).toLowerCase()] ?? 0;
    const tierB = TIER_RANK[String(b.authorityTier).toLowerCase()] ?? 0;
    if (tierA !== tierB) return tierB - tierA;
    const roleA = String(a.sourceRole ?? "").toUpperCase() === "PRIMARY" ? 1 : 0;
    const roleB = String(b.sourceRole ?? "").toUpperCase() === "PRIMARY" ? 1 : 0;
    return roleB - roleA;
  });
  return sorted[0] ?? null;
}

export function isCommunityOnlyPrimary(sources: SourcePickInput[]): boolean {
  if (!sources.length) return false;
  return sources.every((s) => {
    const tier = String(s.authorityTier).toLowerCase();
    return tier === "community";
  });
}
