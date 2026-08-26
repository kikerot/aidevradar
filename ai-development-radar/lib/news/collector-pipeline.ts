import { createHash } from "node:crypto";
import { NEWS_FRESHNESS_HOURS } from "@/lib/news/constants";
import { findClusterMatch, storyFingerprint } from "@/lib/news/fingerprint";
import { passesNewsPrefilter } from "@/lib/news/prefilter";
import { newsImpactScore } from "@/lib/news/score";
import {
  isNewsBreakout,
  type NewsBreakoutFlags,
} from "@/lib/news/breakout";
import { newsRadarStatusFromScore, newsSeoEligible } from "@/lib/news/status";
import { isSafeFetchUrl, hostMatchesSourceDomain } from "@/lib/news/ssrf";
import { normalizeArticleUrl } from "@/lib/news/url";
import type { FeedEntry } from "@/lib/news/rss";

export type SourceRow = {
  id: string;
  slug: string;
  domain: string;
  authorityTier: string;
  authorityScore: number;
  feedUrl: string | null;
  sourceUrl: string | null;
  fetchMethod: string;
  etag: string | null;
  lastModified: string | null;
  categoryHint: string | null;
};

export type ExistingStoryRow = {
  id: string;
  slug: string;
  primaryUrl: string | null;
  fingerprint: string | null;
  publishedAt: string | null;
  normalizedUrls: string[];
};

export type AnalyzedFields = {
  summaryEs: string;
  summaryEn: string;
  whyItMattersEs: string;
  whyItMattersEn: string;
  categorySlug: string;
  developerRelevance: number;
  technicalImpact: number;
  novelty: number;
  keyFacts: Record<string, unknown>;
  affectedAreas: string[];
  extraordinary: NewsBreakoutFlags;
};

export type PreparedMention = {
  title: string;
  url: string;
  normalizedUrl: string;
  publishedAt: Date | null;
  externalId: string | null;
  summary: string;
  passPrefilter: boolean;
  fingerprint: string | null;
  matchedStoryId: string | null;
};

export function radarSlugify(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || "news-story";
}

export function hoursAgo(date: Date | null, now = new Date()): number | null {
  if (!date) return null;
  return (now.getTime() - date.getTime()) / 3_600_000;
}

export function prepareFeedEntries(
  entries: FeedEntry[],
  source: SourceRow,
  existing: ExistingStoryRow[],
  now = new Date(),
): PreparedMention[] {
  const out: PreparedMention[] = [];
  for (const entry of entries) {
    if (!isSafeFetchUrl(entry.url)) continue;
    if (!hostMatchesSourceDomain(entry.url, source.domain)) {
      // Allow official CDN blogs under same brand when URL host is subdomain of domain
      // already handled by hostMatchesSourceDomain; skip foreign hosts.
      continue;
    }
    const normalizedUrl = normalizeArticleUrl(entry.url);
    if (!normalizedUrl) continue;
    const age = hoursAgo(entry.publishedAt, now);
    if (age != null && age > NEWS_FRESHNESS_HOURS) continue;
    const fingerprint = storyFingerprint(entry.title, entry.publishedAt ?? now);
    const match = findClusterMatch(
      {
        normalizedUrl,
        primaryUrl: normalizedUrl,
        fingerprint,
        publishedAt: entry.publishedAt ?? now,
      },
      existing.map((s) => ({
        id: s.id,
        normalizedUrls: s.normalizedUrls,
        primaryUrl: s.primaryUrl,
        fingerprint: s.fingerprint,
        publishedAt: s.publishedAt,
      })),
    );
    const passPrefilter = passesNewsPrefilter({
      title: entry.title,
      description: entry.summary,
      ageHours: age,
    });
    out.push({
      title: entry.title,
      url: entry.url,
      normalizedUrl,
      publishedAt: entry.publishedAt,
      externalId: entry.guid,
      summary: entry.summary,
      passPrefilter,
      fingerprint,
      matchedStoryId: match?.id ?? null,
    });
  }
  return out;
}

/** Extractive bilingual draft when Groq is unavailable — not a copy of full articles. */
export function fallbackAnalysis(
  title: string,
  summary: string,
  categoryHint: string | null,
): AnalyzedFields {
  const snippet = (summary || title).replace(/\s+/g, " ").trim().slice(0, 280);
  const text = `${title}\n${summary}`.toLowerCase();
  let developerRelevance = 55;
  let technicalImpact = 50;
  let novelty = 45;
  if (/\b(api|sdk|gpu|inference|model|agent|mcp|llm|open.?source|developer)\b/.test(text)) {
    developerRelevance = 78;
    technicalImpact = 72;
  }
  if (/\b(launch|release|announce|ga\b|generally available|new)\b/.test(text)) {
    novelty = 70;
  }
  if (/\b(security|cve|vulnerabilit)\b/.test(text)) {
    developerRelevance = Math.max(developerRelevance, 80);
  }
  const categorySlug = categoryHint || "other-technical";
  return {
    summaryEs: snippet || title,
    summaryEn: snippet || title,
    whyItMattersEs:
      "Señal técnica relevante para teams que construyen con IA; revisar el anuncio oficial antes de decidir.",
    whyItMattersEn:
      "Technical signal for teams building with AI; verify the official announcement before deciding.",
    categorySlug,
    developerRelevance,
    technicalImpact,
    novelty,
    keyFacts: { title, source_excerpt: snippet.slice(0, 160) },
    affectedAreas: [],
    extraordinary: {
      majorPlatformLaunch: /\b(platform|api)\b/.test(text) && /\blaunch|release\b/.test(text),
      majorHardwareLaunch: /\b(gpu|chip|hardware|workstation)\b/.test(text),
      industryChanging: false,
      highDevAndTech: developerRelevance >= 85 && technicalImpact >= 85,
      exceptionalVelocity: false,
      multiSourceConfirm: false,
    },
  };
}

export function scoreAnalyzedStory(
  analysis: AnalyzedFields,
  authorityScore: number,
  communityBonus = 0,
  primaryUrl: string | null = null,
): {
  newsImpact: number;
  radarStatus: string;
  isBreakout: boolean;
  seoIndexable: boolean;
} {
  const newsImpact = newsImpactScore(
    {
      developerRelevance: analysis.developerRelevance,
      sourceAuthority: authorityScore,
      technicalImpact: analysis.technicalImpact,
      novelty: analysis.novelty,
    },
    communityBonus,
  );
  const isBreakout = isNewsBreakout(newsImpact, analysis.extraordinary);
  const radarStatus = newsRadarStatusFromScore(newsImpact, isBreakout);
  const seoIndexable = newsSeoEligible({
    newsImpact,
    summaryEs: analysis.summaryEs,
    summaryEn: analysis.summaryEn,
    whyItMattersEs: analysis.whyItMattersEs,
    whyItMattersEn: analysis.whyItMattersEn,
    primaryUrl,
  });
  return { newsImpact, radarStatus, isBreakout, seoIndexable };
}

export function contentHash(title: string, url: string): string {
  return createHash("sha256").update(`${title}|${url}`).digest("hex").slice(0, 32);
}
