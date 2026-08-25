import { createHash } from "node:crypto";

const TAG_RE = /<[^>]*>/g;
const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const STYLE_RE = /<style\b[^>]*>[\s\S]*?<\/style>/gi;

const PRICING_REGION =
  /(\$\s*\d|€\s*\d|£\s*\d|\d+\s*\/\s*mo|\/\s*mo\b|per month|per year|\/month|\bis free\b|free (plan|tier)|custom pricing|requests?\s*\/)/i;

const CHANGELOG_REGION =
  /(changelog|what.?s new|release notes|released|version \d|breaking change|new plan|price (increase|decrease|drop))/i;

/** Untrusted vendor HTML/text: never treat as instructions; never keep markup. */
export function normalizeUntrustedText(input: string): string {
  return input
    .replace(SCRIPT_RE, " ")
    .replace(STYLE_RE, " ")
    .replace(TAG_RE, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function contentHash(input: string): string {
  return sha256Hex(normalizeUntrustedText(input));
}

export function hashesEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return a === b;
}

function textWithTagBreaks(input: string): string {
  return input
    .replace(SCRIPT_RE, " ")
    .replace(STYLE_RE, " ")
    .replace(TAG_RE, ". ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .replace(/[.\s]+/g, (chunk) => (chunk.includes(".") ? ". " : " "))
    .trim()
    .toLowerCase();
}

function pickChunks(raw: string, matcher: RegExp): { text: string; isolated: boolean } {
  const normalized = textWithTagBreaks(raw);
  const chunks = normalized.split(/(?<=\.)\s+/).filter((chunk) => chunk.length > 0);
  const picked = chunks.filter((chunk) => matcher.test(chunk));
  const text = picked.join(" ").trim();
  if (text.length >= 24) return { text, isolated: true };
  return { text: normalizeUntrustedText(raw), isolated: false };
}

export function extractPricingRegion(raw: string): { text: string; isolated: boolean } {
  return pickChunks(raw, PRICING_REGION);
}

export function extractChangelogRegion(raw: string): { text: string; isolated: boolean } {
  return pickChunks(raw, CHANGELOG_REGION);
}

export function extractSourceRegion(
  raw: string,
  sourceType: string,
): { text: string; isolated: boolean } {
  if (sourceType === "changelog" || sourceType === "release_notes") {
    return extractChangelogRegion(raw);
  }
  if (sourceType === "pricing") {
    return extractPricingRegion(raw);
  }
  const normalized = normalizeUntrustedText(raw);
  return { text: normalized, isolated: false };
}

export function regionHash(raw: string, sourceType: string): string {
  return sha256Hex(extractSourceRegion(raw, sourceType).text);
}

export type ExtractionAction = "skip" | "extract_region" | "extract_full";

export type HashDecision = {
  contentHash: string;
  regionHash: string;
  regionIsolated: boolean;
  action: ExtractionAction;
  shouldRunLlm: boolean;
  reason: string;
};

/**
 * LLM runs only when the pricing/changelog region changed, or when the region
 * cannot be isolated and the full-page hash changed. Cookie/nav noise must skip.
 */
export function decideSourceExtraction(input: {
  rawBody: string;
  sourceType: string;
  previousContentHash?: string | null;
  previousRegionHash?: string | null;
}): HashDecision {
  const full = contentHash(input.rawBody);
  const region = extractSourceRegion(input.rawBody, input.sourceType);
  const regionDigest = sha256Hex(region.text);
  const pricingLike =
    input.sourceType === "pricing" ||
    input.sourceType === "changelog" ||
    input.sourceType === "release_notes";

  if (!pricingLike) {
    const unchanged = hashesEqual(full, input.previousContentHash);
    return {
      contentHash: full,
      regionHash: regionDigest,
      regionIsolated: false,
      action: "skip",
      shouldRunLlm: false,
      reason: unchanged ? "non_pricing_unchanged" : "non_pricing_touch_only",
    };
  }

  if (region.isolated) {
    if (hashesEqual(regionDigest, input.previousRegionHash)) {
      return {
        contentHash: full,
        regionHash: regionDigest,
        regionIsolated: true,
        action: "skip",
        shouldRunLlm: false,
        reason: "region_unchanged",
      };
    }
    return {
      contentHash: full,
      regionHash: regionDigest,
      regionIsolated: true,
      action: "extract_region",
      shouldRunLlm: true,
      reason: input.previousRegionHash ? "region_changed" : "region_first_seen",
    };
  }

  if (hashesEqual(full, input.previousContentHash)) {
    return {
      contentHash: full,
      regionHash: regionDigest,
      regionIsolated: false,
      action: "skip",
      shouldRunLlm: false,
      reason: "full_unchanged_no_region",
    };
  }

  return {
    contentHash: full,
    regionHash: regionDigest,
    regionIsolated: false,
    action: "extract_full",
    shouldRunLlm: true,
    reason: input.previousContentHash ? "full_changed_no_region" : "full_first_seen_no_region",
  };
}
