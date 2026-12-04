"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import {
  NEWS_STATUS_MESSAGE_KEY,
  type NewsRadarStatus,
} from "@/lib/news/status";
import { newsCategoryLabel, newsEditorial } from "@/lib/radar/news-map";
import type { NewsStoryCard } from "@/lib/radar/types";
import { cn } from "@/lib/utils";

function asStatus(raw: string): NewsRadarStatus {
  if (
    raw === "ignore" ||
    raw === "low_priority" ||
    raw === "watch" ||
    raw === "important" ||
    raw === "must_know" ||
    raw === "breakout"
  ) {
    return raw;
  }
  return "watch";
}

export function NewsImpactBadge({
  status,
  isBreakout,
}: {
  status: string;
  isBreakout?: boolean;
}) {
  const { t } = useI18n();
  const resolved = isBreakout ? "breakout" : asStatus(status);
  const labelKey = NEWS_STATUS_MESSAGE_KEY[resolved];
  const hot = resolved === "breakout" || resolved === "must_know" || resolved === "important";
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm uppercase text-on-surface-variant">
      <span className={cn("size-1.5 rounded-full", hot ? "bg-primary" : "bg-on-surface-variant/60")} aria-hidden />
      <span>{t(labelKey)}</span>
    </span>
  );
}

export function NewsRadarCard({
  story,
  featured = false,
}: {
  story: NewsStoryCard;
  featured?: boolean;
}) {
  const { t, locale } = useI18n();
  const { summary, whyItMatters, headline } = newsEditorial(story, locale);
  const category = newsCategoryLabel(story, locale);
  const published = new Date(story.publishedAt);

  return (
    <article
      className={cn(
        "border-b border-outline-variant py-5 last:border-0",
        featured && "rounded border border-outline-variant bg-surface-container-low p-gutter-lg",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-sm uppercase text-on-surface-variant">
        {category ? <span className="text-primary">{category}</span> : null}
        <time dateTime={published.toISOString()}>
          {published.toLocaleString(locale === "en" ? "en-GB" : "es-ES", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
        {story.primarySourceName ? <span>{story.primarySourceName}</span> : null}
        {story.mentionCount > 1 ? (
          <span>{t("home.newsSources", { count: story.mentionCount })}</span>
        ) : null}
      </div>
      <h3 className={cn("mt-2 font-sans text-on-surface", featured ? "text-title-lg" : "text-title-md")}>
        <LocaleLink href={`/news/${story.slug}`} className="hover:text-primary">
          {headline}
        </LocaleLink>
      </h3>
      {summary ? <p className="mt-2 max-w-[70ch] font-sans text-body-sm text-on-surface-variant">{summary}</p> : null}
      {featured && whyItMatters ? (
        <p className="mt-2 max-w-[70ch] font-sans text-body-sm text-on-surface-variant">
          <span className="font-mono text-mono-sm uppercase text-primary">{t("home.newsWhy")} · </span>
          {whyItMatters}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <NewsImpactBadge
          status={story.radarStatus}
          isBreakout={story.isBreakout}
        />
        {story.hnPoints != null ? (
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {t("news.hnPoints", { points: story.hnPoints })}
            {story.hnComments != null
              ? ` · ${t("news.hnComments", { comments: story.hnComments })}`
              : ""}
          </span>
        ) : null}
      </div>
    </article>
  );
}
