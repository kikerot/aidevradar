"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { NewsImpactBadge } from "@/components/radar/news/news-radar-card";
import { SectionTitle } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import { newsCategoryLabel, newsEditorial } from "@/lib/radar/news-map";
import type { NewsStoryCard } from "@/lib/radar/types";

export function TodaysBigStory({ story }: { story: NewsStoryCard }) {
  const { t, locale } = useI18n();
  const { whyItMatters, headline } = newsEditorial(story, locale);
  const category = newsCategoryLabel(story, locale);
  const published = new Date(story.publishedAt);

  return (
    <section className="mt-12">
      <SectionTitle
        kicker={t("home.newsKicker")}
        title={t("home.newsTitle")}
        href="/news"
      />
      <article className="mt-4 border border-white/10 bg-white/[0.03] px-4 py-5 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
          {category ? <span className="uppercase tracking-wider text-zinc-400">{category}</span> : null}
          {story.primarySourceName ? <span>{story.primarySourceName}</span> : null}
          <time dateTime={published.toISOString()}>
            {published.toLocaleString(locale === "en" ? "en-GB" : "es-ES", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </div>
        <h3 className="mt-2 text-xl font-medium text-zinc-50">
          <LocaleLink href={`/news/${story.slug}`} className="hover:text-signal">
            {headline}
          </LocaleLink>
        </h3>
        {whyItMatters ? (
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            <span className="text-zinc-500">{t("home.newsWhy")}: </span>
            {whyItMatters}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <NewsImpactBadge
            impact={story.newsImpact}
            status={story.radarStatus}
            isBreakout={story.isBreakout}
          />
          {story.hnPoints != null ? (
            <span className="text-xs text-zinc-500">
              {t("news.hnPoints", { points: story.hnPoints })}
            </span>
          ) : null}
          <LocaleLink href="/news" className="text-xs text-signal hover:underline">
            {t("home.newsViewAll")}
          </LocaleLink>
        </div>
      </article>
    </section>
  );
}
