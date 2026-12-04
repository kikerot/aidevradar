"use client";

import { NewsImpactBadge } from "@/components/radar/news/news-radar-card";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { newsCategoryLabel, newsEditorial } from "@/lib/radar/news-map";
import type { NewsStoryDetail } from "@/lib/radar/types";
import { itemPath } from "@/lib/site";

const ROLE_KEY: Record<string, string> = {
  PRIMARY: "news.primary",
  DISCOVERY: "news.discovery",
  ANALYSIS: "news.analysisRole",
  COMMUNITY: "news.community",
};

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-outline-variant py-2 font-mono text-mono-sm">
      <span className="text-on-surface-variant">{label}</span>
      <span className="text-right text-on-surface tabular-nums">{value}</span>
    </div>
  );
}

export function NewsDetailView({ story }: { story: NewsStoryDetail }) {
  const { t, locale } = useI18n();
  const { summary, whyItMatters, headline } = newsEditorial(story, locale);
  const category = newsCategoryLabel(story, locale);
  const published = new Date(story.publishedAt);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-page-margin">
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
        <LocaleLink
          href="/news"
          className="inline-flex items-center gap-1.5 font-sans text-label-md text-on-surface-variant hover:text-primary"
        >
          <span aria-hidden>←</span>
          {t("news.title")}
        </LocaleLink>
        <span className="font-mono text-mono-sm text-on-surface-variant">{category}</span>
      </div>

      <div className="mt-gutter-xl grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        <article className="flex flex-col gap-gutter-lg lg:col-span-7">
          <header className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
              <span className="uppercase text-primary">{t("news.analysis")}</span>
              <span aria-hidden className="text-outline">
                ·
              </span>
              <time dateTime={published.toISOString()}>
                {published.toLocaleString(locale === "en" ? "en-GB" : "es-ES", {
                  dateStyle: "long",
                  timeStyle: "short",
                })}
              </time>
              <NewsImpactBadge status={story.radarStatus} isBreakout={story.isBreakout} />
            </div>
            <h1 className="text-balance font-display text-display-lg-mobile text-on-surface md:text-display-lg">
              {headline}
            </h1>
          </header>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {locale === "en" ? "What changed" : "Qué cambió"}
            </h2>
            {summary ? <p className="max-w-prose text-pretty font-sans text-body-lg text-on-surface">{summary}</p> : null}
          </section>

          {whyItMatters ? (
            <section className="flex flex-col gap-gutter-xs">
              <h2 className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Why it matters" : "Por qué importa"}
              </h2>
              <p className="max-w-prose text-pretty font-sans text-body-lg text-on-surface-variant">{whyItMatters}</p>
            </section>
          ) : null}

          {story.affectedAreas?.length ? (
            <section className="flex flex-col gap-gutter-xs">
              <h2 className="font-mono text-mono-sm uppercase text-primary">{t("news.affected")}</h2>
              <ul className="flex flex-wrap gap-2">
                {story.affectedAreas.map((area) => (
                  <li key={area} className="rounded border border-outline-variant px-2 py-0.5 font-mono text-mono-sm text-on-surface-variant">
                    {area}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {story.related.length ? (
            <section className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">{t("news.related")}</h2>
              <ul className="divide-y divide-outline-variant border-y border-outline-variant">
                {story.related.map((r) => (
                  <li key={r.itemId} className="py-2.5">
                    {r.slug ? (
                      <LocaleLink href={itemPath(r.type, r.slug)} className="font-sans text-body-sm text-on-surface hover:text-primary">
                        {r.name}
                      </LocaleLink>
                    ) : (
                      <span className="font-sans text-body-sm text-on-surface-variant">{r.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <footer className="border-t border-outline-variant pt-gutter-md font-sans text-body-sm text-on-surface-variant">
            {locale === "en"
              ? "Verified against the primary source. See how we verify, fund the site and correct mistakes in "
              : "Verificado contra la fuente primaria. Cómo verificamos, nos financiamos y corregimos errores en "}
            <LocaleLink href="/about" className="text-primary hover:text-on-primary-container">
              {locale === "en" ? "our editorial policy" : "nuestra política editorial"}
            </LocaleLink>
            .
          </footer>
        </article>

        <aside className="flex flex-col gap-gutter-lg lg:col-span-5 lg:border-l lg:border-outline-variant lg:pl-gutter-xl">
          <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {locale === "en" ? "Observed data" : "Datos observados"}
            </h2>
            <div className="mt-gutter-md">
              <DataRow label={locale === "en" ? "Primary source" : "Fuente primaria"} value={story.primarySourceName ?? "—"} />
              <DataRow label={locale === "en" ? "Mentions" : "Menciones"} value={String(story.mentionCount)} />
              {story.hnPoints != null ? <DataRow label="HN points" value={String(story.hnPoints)} /> : null}
              {story.hnComments != null ? <DataRow label="HN comments" value={String(story.hnComments)} /> : null}
              <DataRow
                label={locale === "en" ? "Published" : "Publicado"}
                value={published.toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              />
            </div>
            {story.primaryUrl ? (
              <a
                href={story.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-gutter-md inline-flex font-sans text-label-md text-primary hover:text-on-primary-container"
              >
                {t("news.originalSource")} →
              </a>
            ) : null}
          </section>

          <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
            <h2 className="font-mono text-mono-sm uppercase text-primary">{t("news.primary")}</h2>
            <ul className="mt-gutter-md divide-y divide-outline-variant border-y border-outline-variant">
              {story.mentions.map((m) => (
                <li key={m.id} className="py-3">
                  <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
                    {t(ROLE_KEY[m.sourceRole] ?? "news.analysisRole")}
                  </span>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block font-sans text-body-sm text-on-surface hover:text-primary"
                  >
                    {m.sourceName}
                    {m.title ? ` — ${m.title}` : ""}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
