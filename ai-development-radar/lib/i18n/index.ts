import { DEFAULT_LOCALE, type Locale } from "./config";
import type { Messages } from "./messages";
import { radarLevelMessageKey, videoLevelMessageKey } from "@/lib/radar/levels";

export {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  persistLocale,
  readStoredLocale,
  parseLocale,
  isLocale,
} from "./config";
export type { Locale } from "./config";
export {
  LOCALE_HEADER,
  splitLocalePath,
  withLocalePath,
  shouldHandleLocale,
  ogLocale,
  htmlLang,
} from "./routing";
export type { Messages } from "./messages";
export { getMessages } from "./messages";

export function translate(
  dict: Messages,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const value = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in acc) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, dict);

  if (typeof value !== "string") return key;
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] == null ? `{${name}}` : String(vars[name]),
  );
}

export function typeMessageKey(type: string): string {
  switch (type) {
    case "repo":
    case "repository":
      return "types.repo";
    case "skill":
    case "skills":
      return "types.skill";
    case "mcp":
      return "types.mcp";
    case "llm":
    case "model":
    case "models":
      return "types.llm";
    case "video":
    case "videos":
    case "youtube":
      return "types.video";
    case "tool":
    case "tools":
      return "types.tool";
    case "news":
      return "types.news";
    default:
      return "common.item";
  }
}

export function radarMessageKey(priority: string | null | undefined, score?: number | null): string {
  return radarLevelMessageKey(priority, score);
}

export function videoMessageKey(
  priority: string | null | undefined,
  score?: number | null,
  isBreakoutVideo?: boolean | null,
): string {
  return videoLevelMessageKey(priority, score, isBreakoutVideo);
}

export function dailyToolKindMessageKey(kind: string): string {
  switch (kind) {
    case "NEW_TOOL":
      return "tools.kindNew";
    case "MAJOR_UPDATE":
      return "tools.kindUpdate";
    case "PRICE_DROP":
      return "tools.kindPriceDrop";
    case "PRICE_INCREASE":
      return "tools.kindPriceIncrease";
    case "FREE_PLAN_CHANGE":
      return "tools.kindFreeChange";
    case "BREAKOUT_TOOL":
      return "tools.kindBreakout";
    default:
      return "tools.kindUpdate";
  }
}

export function trendMessageKey(status: string | null | undefined): string | null {
  switch (status) {
    case "exploding":
    case "trending":
    case "rising":
    case "stable":
      return `daily.${status}`;
    default:
      return null;
  }
}

export function recommendationMessageKey(value: string | null | undefined): string | null {
  if (value === "try" || value === "watch" || value === "ignore") {
    return `recommendation.${value}`;
  }
  return null;
}

export function numberLocale(locale: Locale = DEFAULT_LOCALE) {
  return locale === "en" ? "en-US" : "es-ES";
}
