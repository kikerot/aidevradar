"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { RADAR_LEVEL_ICON } from "@/lib/radar/levels";
import {
  NEWS_STATUS_MESSAGE_KEY,
  newsStatusIconKey,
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
  impact,
  status,
  isBreakout,
}: {
  impact: number;
  status: string;
  isBreakout?: boolean;
}) {
  const { t } = useI18n();
  const resolved = isBreakout ? "breakout" : asStatus(status);
  const iconKey = newsStatusIconKey(resolved);
  const labelKey = NEWS_STATUS_MESSAGE_KEY[resolved];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={RADAR_LEVEL_ICON[iconKey]}
        alt=""
        width={18}
        height={18}
        className="size-[18px]"
      />
      <span className="uppercase tracking-wider">{t(labelKey)}</span>
      <span className="tabular-nums text-zinc-400">{Math.round(impact)}</span>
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
        "border-b border-white/10 py-5 last:border-0",
        featured && "border border-white/10 bg-white/[0.03] px-4 py-5 sm:px-5",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
        {category ? <span className="uppercase tracking-wider text-zinc-400">{category}</span> : null}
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
      <h3 className={cn("mt-2 font-medium text-zinc-50", featured ? "text-xl" : "text-base")}>
        <LocaleLink href={`/news/${story.slug}`} className="hover:text-signal">
          {headline}
        </LocaleLink>
      </h3>
      {summary ? <p className="mt-2 text-sm leading-relaxed text-zinc-400">{summary}</p> : null}
      {featured && whyItMatters ? (
        <p className="mt-2 text-sm text-zinc-300">
          <span className="text-zinc-500">{t("home.newsWhy")}: </span>
          {whyItMatters}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <NewsImpactBadge
          impact={story.newsImpact}
          status={story.radarStatus}
          isBreakout={story.isBreakout}
        />
        {story.hnPoints != null ? (
          <span className="text-xs text-zinc-500">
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
