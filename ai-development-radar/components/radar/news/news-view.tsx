"use client";

import { SectionTitle } from "@/components/radar/item-table";
import { NewsFilters } from "@/components/radar/news/news-filters";
import { NewsRadarCard } from "@/components/radar/news/news-radar-card";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { NewsDirectoryQuery } from "@/lib/news/filters";
import { newsDirectoryHref } from "@/lib/news/filters";
import type { NewsCategoryRow, NewsStoryCard } from "@/lib/radar/types";

export function NewsView({
  topStory,
  mustKnow,
  breakout,
  latest,
  latestTotal,
  categories,
  query,
}: {
  topStory: NewsStoryCard | null;
  mustKnow: NewsStoryCard[];
  breakout: NewsStoryCard[];
  latest: NewsStoryCard[];
  latestTotal: number;
  categories: NewsCategoryRow[];
  query: NewsDirectoryQuery;
}) {
  const { t } = useI18n();
  const pageCount = Math.max(1, Math.ceil(latestTotal / query.pageSize));
  const empty =
    !topStory && !mustKnow.length && !breakout.length && !latest.length;

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-medium tracking-tight text-zinc-50">{t("news.title")}</h1>
        <p className="mt-3 text-base text-zinc-400">{t("news.lead")}</p>
      </header>

      <div className="mt-8">
        <NewsFilters categories={categories} query={query} />
      </div>

      {empty ? (
        <p className="mt-12 text-sm text-zinc-500">
          {query.category ? t("news.emptyFilter") : t("news.empty")}
        </p>
      ) : null}

      {topStory ? (
        <section className="mt-10">
          <SectionTitle kicker={t("news.topStory")} title={t("news.topStory")} />
          <NewsRadarCard story={topStory} featured />
        </section>
      ) : null}

      {mustKnow.length ? (
        <section className="mt-12">
          <SectionTitle kicker={t("news.mustKnow")} title={t("news.mustKnow")} />
          <div>
            {mustKnow.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      ) : null}

      {breakout.length ? (
        <section className="mt-12">
          <SectionTitle kicker={t("news.breakout")} title={t("news.breakout")} />
          <div>
            {breakout.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      ) : null}

      {latest.length || latestTotal > 0 ? (
        <section className="mt-12">
          <SectionTitle kicker={t("news.latest")} title={t("news.latest")} />
          <div>
            {latest.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
          {pageCount > 1 ? (
            <nav className="mt-8 flex flex-wrap gap-2" aria-label="Pagination">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
                <LocaleLink
                  key={page}
                  href={newsDirectoryHref(query, { page })}
                  className={
                    page === query.page
                      ? "rounded-sm border border-signal/50 px-3 py-1 text-sm text-zinc-50"
                      : "rounded-sm border border-white/10 px-3 py-1 text-sm text-zinc-400 hover:text-zinc-200"
                  }
                >
                  {page}
                </LocaleLink>
              ))}
            </nav>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
