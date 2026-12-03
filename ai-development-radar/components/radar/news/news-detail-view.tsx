"use client";

import { NewsImpactBadge } from "@/components/radar/news/news-radar-card";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { newsCategoryLabel, newsEditorial } from "@/lib/radar/news-map";
import type { NewsStoryDetail } from "@/lib/radar/types";
import { itemPath } from "@/lib/site";
import { NEWS_SCORE_WEIGHTS } from "@/lib/news/constants";

const ROLE_KEY: Record<string, string> = {
  PRIMARY: "news.primary",
  DISCOVERY: "news.discovery",
  ANALYSIS: "news.analysisRole",
  COMMUNITY: "news.community",
};

export function NewsDetailView({ story }: { story: NewsStoryDetail }) {
  const { t, locale } = useI18n();
  const { summary, whyItMatters, headline } = newsEditorial(story, locale);
  const category = newsCategoryLabel(story, locale);
  const published = new Date(story.publishedAt);

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <p className="text-xs uppercase tracking-wider text-zinc-500">
        <LocaleLink href="/news" className="hover:text-zinc-300">
          {t("news.title")}
        </LocaleLink>
        {category ? ` · ${category}` : ""}
      </p>
      <h1 className="mt-3 text-3xl font-medium tracking-tight text-zinc-50">{headline}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-zinc-500">
        <time dateTime={published.toISOString()}>
          {published.toLocaleString(locale === "en" ? "en-GB" : "es-ES", {
            dateStyle: "long",
            timeStyle: "short",
          })}
        </time>
        {story.primarySourceName ? <span>{story.primarySourceName}</span> : null}
        <NewsImpactBadge
          impact={story.newsImpact}
          status={story.radarStatus}
          isBreakout={story.isBreakout}
        />
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          {t("news.analysis")}
        </h2>
        {summary ? <p className="mt-3 text-base leading-relaxed text-zinc-300">{summary}</p> : null}
        {whyItMatters ? (
          <p className="mt-4 text-base leading-relaxed text-zinc-300">
            <span className="text-zinc-500">{t("home.newsWhy")}: </span>
            {whyItMatters}
          </p>
        ) : null}
      </section>

      {story.affectedAreas?.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
            {t("news.affected")}
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-400">
            {story.affectedAreas.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          {t("news.scoreExplain")}
        </h2>
        <ul className="mt-3 space-y-1 text-sm text-zinc-400">
          <li>
            R {NEWS_SCORE_WEIGHTS.developerRelevance}%: {story.developerRelevance ?? "—"}
          </li>
          <li>
            A {NEWS_SCORE_WEIGHTS.sourceAuthority}%: {story.sourceAuthority ?? "—"}
          </li>
          <li>
            T {NEWS_SCORE_WEIGHTS.technicalImpact}%: {story.technicalImpact ?? "—"}
          </li>
          <li>
            N {NEWS_SCORE_WEIGHTS.novelty}%: {story.novelty ?? "—"}
          </li>
          <li>
            Community bonus: {story.communityBonus ?? 0} / 10
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          {t("news.primary")}
        </h2>
        <ul className="mt-3 space-y-3 text-sm">
          {story.mentions.map((m) => (
            <li key={m.id} className="text-zinc-400">
              <span className="text-zinc-500">
                {t(ROLE_KEY[m.sourceRole] ?? "news.analysisRole")}:{" "}
              </span>
              <a
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-200 hover:text-signal"
              >
                {m.sourceName}
                {m.title ? ` — ${m.title}` : ""}
              </a>
            </li>
          ))}
        </ul>
        {story.primaryUrl ? (
          <p className="mt-4">
            <a
              href={story.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-signal hover:underline"
            >
              {t("news.originalSource")} →
            </a>
          </p>
        ) : null}
      </section>

      {story.related.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
            {t("news.related")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {story.related.map((r) =>
              r.slug ? (
                <li key={r.itemId}>
                  <LocaleLink
                    href={itemPath(r.type, r.slug)}
                    className="text-zinc-300 hover:text-signal"
                  >
                    {r.name}
                  </LocaleLink>
                </li>
              ) : (
                <li key={r.itemId} className="text-zinc-500">
                  {r.name}
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}

      <footer className="mt-10 border-t border-white/10 pt-4 text-xs leading-relaxed text-zinc-500">
        <p>
          {locale === "en"
            ? "Verified against the primary source. See how we verify, fund the site and correct mistakes in "
            : "Verificado contra la fuente primaria. Cómo verificamos, nos financiamos y corregimos errores en "}
          <LocaleLink href="/about" className="text-signal hover:underline">
            {locale === "en" ? "our editorial policy" : "nuestra política editorial"}
          </LocaleLink>
          .
        </p>
      </footer>
    </main>
  );
}
