import { createHash } from "node:crypto";

const TAG_RE = /<[^>]*>/g;
const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const STYLE_RE = /<style\b[^>]*>[\s\S]*?<\/style>/gi;

const PRICING_REGION =
  /(\$\s*\d|€\s*\d|£\s*\d|\d+\s*€|\d+\s*\/\s*mo|\/\s*mo\b|per month|per year|\/month|\bis free\b|free (plan|tier)|custom pricing|requests?\s*\/)/i;

/** Money cores only — used for region hashing so nav chrome does not invalidate. */
const PRICING_HASH_CORE =
  /(\$\s*\d[\d.,]*|\d+\s*€|€\s*\d[\d.,]*|£\s*\d[\d.,]*|\d+\s*\/\s*mo)/gi;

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
    // Prefer spaces over periods so "$20 / mo" is not turned into "$20. / mo".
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

/**
 * Keep ±radius chars around each pricing hit so plan names (Pro, Hobby, …)
 * survive even when they sit in adjacent DOM nodes from the price.
 */
function pickWindows(
  raw: string,
  matcher: RegExp,
  radius = 220,
): { text: string; isolated: boolean } {
  const normalized = textWithTagBreaks(raw);
  const flags = matcher.flags.includes("g") ? matcher.flags : `${matcher.flags}g`;
  const re = new RegExp(matcher.source, flags);
  const windows: string[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = re.exec(normalized)) !== null) {
    const start = Math.max(0, match.index - radius);
    const end = Math.min(normalized.length, match.index + match[0].length + radius);
    const slice = normalized.slice(start, end).trim();
    if (slice.length < 12 || seen.has(slice)) continue;
    seen.add(slice);
    windows.push(slice);
    if (windows.join(" ").length > 18_000) break;
  }
  const text = windows.join(" … ").trim().slice(0, 20_000);
  if (text.length >= 24) return { text, isolated: true };
  return { text: normalizeUntrustedText(raw).slice(0, 20_000), isolated: false };
}

function pickMatchCores(raw: string, matcher: RegExp): string {
  const normalized = textWithTagBreaks(raw);
  const flags = matcher.flags.includes("g") ? matcher.flags : `${matcher.flags}g`;
  const re = new RegExp(matcher.source, flags);
  const cores = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = re.exec(normalized)) !== null) {
    const core = match[0].replace(/\s+/g, " ").trim();
    if (core) cores.add(core);
  }
  return [...cores].sort().join("|");
}

export function extractPricingRegion(raw: string): {
  text: string;
  isolated: boolean;
  hashText: string;
} {
  const wide = pickWindows(raw, PRICING_REGION, 220);
  const cores = pickMatchCores(raw, PRICING_HASH_CORE);
  return {
    text: wide.text,
    isolated: wide.isolated,
    hashText: cores || wide.text,
  };
}

export function extractChangelogRegion(raw: string): {
  text: string;
  isolated: boolean;
  hashText: string;
} {
  const wide = pickWindows(raw, CHANGELOG_REGION, 160);
  const cores = pickMatchCores(raw, CHANGELOG_REGION);
  return {
    text: wide.text,
    isolated: wide.isolated,
    hashText: cores || wide.text,
  };
}

export function extractSourceRegion(
  raw: string,
  sourceType: string,
): { text: string; isolated: boolean; hashText: string } {
  if (sourceType === "changelog" || sourceType === "release_notes") {
    return extractChangelogRegion(raw);
  }
  if (sourceType === "pricing") {
    return extractPricingRegion(raw);
  }
  const normalized = normalizeUntrustedText(raw);
  return { text: normalized, isolated: false, hashText: normalized };
}

export function regionHash(raw: string, sourceType: string): string {
  const region = extractSourceRegion(raw, sourceType);
  return sha256Hex(region.hashText);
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
 *
 * For `pricing` sources with no persisted plans yet (`hasExistingPlans === false`),
 * force a re-extract even if hashes match — otherwise a failed/empty first LLM
 * pass permanently locks the tool with zero plans.
 */
export function decideSourceExtraction(input: {
  rawBody: string;
  sourceType: string;
  previousContentHash?: string | null;
  previousRegionHash?: string | null;
  /** When false on a pricing source, unlock LLM despite unchanged hashes. */
  hasExistingPlans?: boolean;
}): HashDecision {
  const full = contentHash(input.rawBody);
  const region = extractSourceRegion(input.rawBody, input.sourceType);
  const regionDigest = sha256Hex(region.hashText);
  const pricingLike =
    input.sourceType === "pricing" ||
    input.sourceType === "changelog" ||
    input.sourceType === "release_notes";
  const emptyPricingUnlock =
    input.sourceType === "pricing" && input.hasExistingPlans === false;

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
      if (emptyPricingUnlock) {
        return {
          contentHash: full,
          regionHash: regionDigest,
          regionIsolated: true,
          action: "extract_region",
          shouldRunLlm: true,
          reason: "empty_plans_force",
        };
      }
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
    if (emptyPricingUnlock) {
      return {
        contentHash: full,
        regionHash: regionDigest,
        regionIsolated: false,
        action: "extract_full",
        shouldRunLlm: true,
        reason: "empty_plans_force",
      };
    }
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
