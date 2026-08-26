import { createHash } from "node:crypto";
import { NEWS_CLUSTER_WINDOW_HOURS } from "@/lib/news/constants";
import { normalizeArticleUrl } from "@/lib/news/url";

export function normalizeTitle(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function madridDateKey(value: Date | string | null | undefined): string {
  if (value == null) return "";
  const date =
    typeof value === "string"
      ? /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
        ? new Date(`${value.trim()}T12:00:00Z`)
        : new Date(value)
      : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(date);
}

export function storyFingerprint(
  title: string | null | undefined,
  publishedAt: Date | string | null | undefined,
): string | null {
  const normalized = normalizeTitle(title);
  const day = madridDateKey(publishedAt);
  if (!normalized || !day) return null;
  return createHash("sha256").update(`${normalized}|${day}`).digest("hex");
}

function hoursBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / 3_600_000;
}

export type ClusterCandidate = {
  normalizedUrl?: string | null;
  primaryUrl?: string | null;
  originalUrl?: string | null;
  fingerprint?: string | null;
  publishedAt?: Date | string | null;
};

export type ExistingStoryMatch = {
  id: string;
  normalizedUrls: string[];
  primaryUrl?: string | null;
  fingerprint?: string | null;
  publishedAt?: Date | string | null;
};

function asDate(value: Date | string | null | undefined): Date | null {
  if (value == null) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Deterministic merge: same normalized/canonical/original URL, or same fingerprint
 * within 12h. Never merge on loose title alone.
 */
export function findClusterMatch(
  candidate: ClusterCandidate,
  existing: ExistingStoryMatch[],
): ExistingStoryMatch | null {
  const urls = new Set<string>();
  for (const raw of [candidate.normalizedUrl, candidate.primaryUrl, candidate.originalUrl]) {
    if (!raw) continue;
    const n = normalizeArticleUrl(raw) ?? raw;
    urls.add(n);
  }

  for (const story of existing) {
    const storyUrls = new Set<string>();
    for (const raw of [story.primaryUrl, ...story.normalizedUrls]) {
      if (!raw) continue;
      storyUrls.add(normalizeArticleUrl(raw) ?? raw);
    }
    for (const u of urls) {
      if (storyUrls.has(u)) return story;
    }
  }

  if (!candidate.fingerprint) return null;
  const candPub = asDate(candidate.publishedAt);
  for (const story of existing) {
    if (!story.fingerprint || story.fingerprint !== candidate.fingerprint) continue;
    const storyPub = asDate(story.publishedAt);
    if (!candPub || !storyPub) continue;
    if (hoursBetween(candPub, storyPub) <= NEWS_CLUSTER_WINDOW_HOURS) return story;
  }
  return null;
}
