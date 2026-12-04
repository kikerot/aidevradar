"use client";

import { NewsFilters } from "@/components/radar/news/news-filters";
import { NewsRadarCard } from "@/components/radar/news/news-radar-card";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { NewsDirectoryQuery } from "@/lib/news/filters";
import { newsDirectoryHref } from "@/lib/news/filters";
import type { NewsCategoryRow, NewsStoryCard } from "@/lib/radar/types";

function NewsSectionTitle({ title }: { title: string }) {
  return (
    <div className="mb-gutter-md flex items-end justify-between border-b border-outline-variant pb-gutter-sm">
      <h2 className="font-sans text-title-lg text-on-surface">{title}</h2>
    </div>
  );
}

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
  const empty = !topStory && !mustKnow.length && !breakout.length && !latest.length;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-gutter-xl md:px-page-margin">
      <header className="max-w-3xl border-b border-outline-variant pb-gutter-lg">
        <span className="font-mono text-mono-sm uppercase text-primary">{t("news.title")}</span>
        <h1 className="mt-gutter-sm text-balance font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
          {t("news.title")}
        </h1>
        <p className="mt-gutter-sm max-w-prose text-pretty font-sans text-body-lg text-on-surface-variant">
          {t("news.lead")}
        </p>
      </header>

      <div className="mt-gutter-lg">
        <NewsFilters categories={categories} query={query} />
      </div>

      {empty ? (
        <p className="mt-section font-sans text-body-sm text-on-surface-variant">
          {query.category ? t("news.emptyFilter") : t("news.empty")}
        </p>
      ) : null}

      {topStory ? (
        <section className="mt-section">
          <NewsSectionTitle title={t("news.topStory")} />
          <NewsRadarCard story={topStory} featured />
        </section>
      ) : null}

      {mustKnow.length ? (
        <section className="mt-section">
          <NewsSectionTitle title={t("news.mustKnow")} />
          <div>
            {mustKnow.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      ) : null}

      {breakout.length ? (
        <section className="mt-section">
          <NewsSectionTitle title={t("news.breakout")} />
          <div>
            {breakout.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      ) : null}

      {latest.length || latestTotal > 0 ? (
        <section className="mt-section">
          <NewsSectionTitle title={t("news.latest")} />
          <div>
            {latest.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
          {pageCount > 1 ? (
            <nav className="mt-gutter-lg flex flex-wrap gap-1.5" aria-label="Pagination">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
                <LocaleLink
                  key={page}
                  href={newsDirectoryHref(query, { page })}
                  className={
                    page === query.page
                      ? "rounded border border-primary bg-primary-container px-3 py-1 font-mono text-mono-sm text-on-primary-container"
                      : "rounded border border-outline-variant px-3 py-1 font-mono text-mono-sm text-on-surface-variant hover:text-on-surface"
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
