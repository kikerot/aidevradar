import { NEWS_LISTING_DAYS, NEWS_TOP_STORY_HOURS } from "@/lib/news/constants";
import {
  pickTopNewsCandidate,
  type TopNewsCandidate,
} from "@/lib/news/rank";
import type { NewsStoryCard } from "@/lib/radar/types";
import type { Locale } from "@/lib/i18n/config";

export function toTopNewsCandidate(card: NewsStoryCard): TopNewsCandidate {
  return {
    id: card.id,
    newsImpact: card.newsImpact,
    publishedAt: card.publishedAt,
    isBreakout: card.isBreakout,
    summaryEs: card.summaryEs,
    summaryEn: card.summaryEn,
    whyItMattersEs: card.whyItMattersEs,
    whyItMattersEn: card.whyItMattersEn,
    primaryUrl: card.primaryUrl,
  };
}

/** Home: 48h Madrid window. Listing page: pass 7d hours. */
export function pickTopNews(
  cards: NewsStoryCard[],
  now: Date = new Date(),
  maxAgeHours: number = NEWS_TOP_STORY_HOURS,
): NewsStoryCard | null {
  const picked = pickTopNewsCandidate(
    cards.map(toTopNewsCandidate),
    now,
    maxAgeHours,
  );
  if (!picked) return null;
  return cards.find((c) => c.id === picked.id) ?? null;
}

export function pickTopNewsForListing(
  cards: NewsStoryCard[],
  now: Date = new Date(),
): NewsStoryCard | null {
  return pickTopNews(cards, now, NEWS_LISTING_DAYS * 24);
}

export function newsEditorial(
  card: Pick<
    NewsStoryCard,
    "summaryEs" | "summaryEn" | "whyItMattersEs" | "whyItMattersEn" | "displayTitle" | "originalTitle"
  >,
  locale: Locale,
): { summary: string; whyItMatters: string; headline: string } {
  const summary =
    locale === "en"
      ? card.summaryEn?.trim() || card.summaryEs?.trim() || ""
      : card.summaryEs?.trim() || card.summaryEn?.trim() || "";
  const whyItMatters =
    locale === "en"
      ? card.whyItMattersEn?.trim() || card.whyItMattersEs?.trim() || ""
      : card.whyItMattersEs?.trim() || card.whyItMattersEn?.trim() || "";
  const headline = card.displayTitle?.trim() || card.originalTitle?.trim() || "";
  return { summary, whyItMatters, headline };
}

export function newsCategoryLabel(
  card: Pick<NewsStoryCard, "categoryLabelEn" | "categoryLabelEs" | "categorySlug">,
  locale: Locale,
): string {
  if (locale === "en") return card.categoryLabelEn || card.categoryLabelEs || card.categorySlug || "";
  return card.categoryLabelEs || card.categoryLabelEn || card.categorySlug || "";
}
