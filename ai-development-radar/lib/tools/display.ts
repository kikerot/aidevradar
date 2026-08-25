import type { PricingLabel } from "@/lib/tools/constants";
import type { VerificationStatus } from "@/lib/tools/constants";
import { uniquePricingLabels } from "@/lib/tools/pricing";

export function pricingLabelMessageKey(label: string): string {
  switch (label) {
    case "FREE":
      return "tools.free";
    case "FREE_WITH_LIMITS":
      return "tools.freeWithLimits";
    case "FREE_TRIAL":
      return "tools.freeTrial";
    case "OPEN_SOURCE":
      return "tools.openSource";
    case "SELF_HOSTED_FREE":
      return "tools.selfHosted";
    case "BYOK":
      return "tools.byok";
    case "PAID_ONLY":
      return "tools.paidOnly";
    case "ENTERPRISE":
      return "tools.enterprise";
    default:
      return "tools.unknownPricing";
  }
}

export function verificationMessageKey(status: VerificationStatus): string {
  switch (status) {
    case "VERIFIED":
      return "tools.verified";
    case "RECENTLY_VERIFIED":
      return "tools.recentlyVerified";
    case "STALE":
      return "tools.stale";
    case "SOURCE_UNAVAILABLE":
      return "tools.sourceUnavailable";
    default:
      return "tools.unverified";
  }
}

export function verificationHintKey(status: VerificationStatus): string {
  switch (status) {
    case "VERIFIED":
      return "tools.verifiedHint";
    case "RECENTLY_VERIFIED":
      return "tools.recentlyVerifiedHint";
    case "STALE":
      return "tools.staleHint";
    case "SOURCE_UNAVAILABLE":
      return "tools.sourceUnavailableHint";
    default:
      return "tools.unverifiedHint";
  }
}

export function listingPricingLabels(labels: readonly string[] | null | undefined): PricingLabel[] {
  return uniquePricingLabels(labels ?? []);
}

export function formatToolMoney(
  price: number | null | undefined,
  currency: string | null | undefined,
  locale: "es" | "en",
): string | null {
  if (price == null || Number.isNaN(Number(price))) return null;
  const n = Number(price);
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-ES", {
      style: "currency",
      currency: code,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${code} ${n}`;
  }
}

export function formatToolDate(
  value: string | null | undefined,
  locale: "es" | "en",
): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function eventTypeMessageKey(eventType: string): string {
  switch (eventType) {
    case "PRICE_INCREASE":
      return "tools.eventPriceIncrease";
    case "PRICE_DECREASE":
      return "tools.eventPriceDecrease";
    case "FREE_LIMIT_INCREASE":
      return "tools.eventFreeLimitIncrease";
    case "FREE_LIMIT_DECREASE":
      return "tools.eventFreeLimitDecrease";
    case "NEW_FREE_PLAN":
      return "tools.eventNewFreePlan";
    case "FREE_PLAN_REMOVED":
      return "tools.eventFreePlanRemoved";
    case "NEW_PAID_PLAN":
      return "tools.eventNewPaidPlan";
    case "PLAN_REMOVED":
      return "tools.eventPlanRemoved";
    case "FEATURE_RELEASE":
      return "tools.eventFeatureRelease";
    case "MAJOR_RELEASE":
      return "tools.eventMajorRelease";
    case "LICENSING_CHANGE":
      return "tools.eventLicensing";
    case "OPEN_SOURCE_CHANGE":
      return "tools.eventOpenSource";
    case "SELF_HOSTING_CHANGE":
      return "tools.eventSelfHost";
    case "BYOK_CHANGE":
      return "tools.eventByok";
    case "PRODUCT_RENAME":
      return "tools.eventRename";
    case "ACQUISITION":
      return "tools.eventAcquisition";
    case "DEPRECATION":
      return "tools.eventDeprecation";
    default:
      return "tools.eventOther";
  }
}

export function sourceTypeMessageKey(sourceType: string): string {
  switch (sourceType) {
    case "homepage":
      return "tools.official";
    case "pricing":
      return "tools.pricingPage";
    case "docs":
      return "tools.docs";
    case "changelog":
      return "tools.changelog";
    case "github":
      return "tools.github";
    default:
      return "tools.officialSource";
  }
}

export function relationTypeMessageKey(relationType: string): string {
  switch (relationType) {
    case "alternative":
      return "tools.alternatives";
    case "related_repo":
      return "tools.relatedRepo";
    case "related_model":
      return "tools.relatedModel";
    case "related_mcp":
      return "tools.relatedMcp";
    case "related_skill":
      return "tools.relatedSkill";
    case "related_video":
      return "tools.relatedVideo";
    default:
      return "tools.related";
  }
}

export function sourceLooksFailed(source: {
  status?: string | null;
  parse_status?: string | null;
}): boolean {
  const status = (source.status ?? "").toLowerCase();
  const parse = (source.parse_status ?? "").toLowerCase();
  if (!status && !parse) return false;
  if (status === "ok" || status === "success") return parse === "error" || parse === "failed";
  return status === "error" || status === "failed" || status === "unavailable";
}

export function formatBillingPeriod(period: string | null | undefined, locale: "es" | "en"): string {
  const key = (period || "unknown").toLowerCase();
  const es: Record<string, string> = {
    monthly: "/mes",
    annual: "/año",
    usage: "uso",
    custom: "a medida",
    free: "",
    unknown: "",
  };
  const en: Record<string, string> = {
    monthly: "/mo",
    annual: "/yr",
    usage: "usage",
    custom: "custom",
    free: "",
    unknown: "",
  };
  return (locale === "en" ? en : es)[key] ?? "";
}
