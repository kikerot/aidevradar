"use client";

import Image from "next/image";
import { LocaleLink } from "@/components/radar/locale-link";
import { BinarySilhouette } from "@/components/radar/editorial/binary-silhouette";
import { NewsRadarCard } from "@/components/radar/news/news-radar-card";
import { SiempreAMano } from "@/components/radar/home/siempre-a-mano";
import { useI18n } from "@/components/radar/language-provider";
import { newsEditorial } from "@/lib/radar/news-map";
import { displayRadarScore } from "@/lib/radar/trust/display-score";
import type { DesignResource, HomeExecutive } from "@/lib/radar/types";
import { typeMessageKey } from "@/lib/i18n";
import { getSiteUrl, itemPath } from "@/lib/site";
import { faqJsonLd, itemListJsonLd } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";
import { youtubeThumbnailUrl } from "@/lib/youtube/scores";

function editionLabel(date: string | null, locale: "es" | "en") {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const formatted = parsed.toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return locale === "en" ? `Edition ${formatted}` : `Edición ${formatted}`;
}

function score(item: { radar_score?: number | null }) {
  return displayRadarScore(item as never) ?? item.radar_score ?? null;
}

export function HomeView({
  data,
  handyResources,
}: {
  data: HomeExecutive;
  handyResources: DesignResource[];
}) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
  const story = data.topNews ?? data.bigStory;
  const editorial = story ? newsEditorial(story, locale) : null;
  const headline = editorial?.headline || t("home.h1");
  const summary = editorial?.whyItMatters || editorial?.summary || t("home.lead");
  const heroHref = story ? `/news/${story.slug}` : data.dailyHref;
  const edition = editionLabel(data.radarDate, locale);
  const video = data.video ?? data.videoOfDay;
  const editor = data.editorPickCard ?? data.editorPick;
  const breakout = data.breakout;
  const drop = data.priceDrop;
  const signalCount = [editor, breakout, drop].filter(Boolean).length;
  const signalSpan = (isEditor: boolean) =>
    signalCount === 1
      ? "md:col-span-12"
      : signalCount === 2
        ? "md:col-span-6"
        : isEditor
          ? "md:col-span-6"
          : "md:col-span-3";

  const radarJsonLd = itemListJsonLd(
    t("home.jsonLd"),
    data.topRadar.slice(0, 6).map((item) => ({
      name: item.name,
      url: item.slug ? `${site}${withLocalePath(itemPath(item.type, item.slug), locale)}` : site,
    })),
  );
  const faq = [
    { q: t("home.faq1q"), a: t("home.faq1a") },
    { q: t("home.faq2q"), a: t("home.faq2a") },
    { q: t("home.faq3q"), a: t("home.faq3a") },
  ];

  return (
    <main className="mx-auto flex max-w-[1440px] flex-col gap-section px-4 py-gutter-xl md:px-page-margin">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(radarJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faq)) }} />

      <section className="grid grid-cols-1 items-stretch gap-gutter-lg border-b border-outline-variant pb-gutter-xl md:grid-cols-12">
        <div className="flex flex-col justify-between gap-gutter-lg md:col-span-7 md:pr-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-md font-mono text-mono-sm">
              <span className="uppercase text-primary">
                {locale === "en" ? "Today's radar" : "Radar de hoy"}
              </span>
              {edition ? (
                <>
                  <span aria-hidden className="text-outline">
                    ·
                  </span>
                  <time dateTime={data.radarDate ?? undefined} className="text-on-surface-variant tabular-nums">
                    {edition}
                  </time>
                </>
              ) : null}
            </div>

            <h1 className="max-w-[18ch] text-balance font-display text-display-lg-mobile text-on-surface md:text-display-lg">
              {headline}
            </h1>
            <p className="max-w-[55ch] text-pretty font-sans text-body-lg text-on-surface-variant">{summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm">
            <LocaleLink
              href={heroHref}
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 font-sans text-label-lg text-on-primary transition-colors duration-state-change hover:bg-on-primary-container"
            >
              {story ? (locale === "en" ? "Read the story" : "Leer la noticia") : t("home.dailyCtaButton")}
              <span aria-hidden>→</span>
            </LocaleLink>
            <LocaleLink
              href="/trending"
              className="font-mono text-mono-md text-on-surface-variant transition-colors duration-state-change hover:text-primary"
            >
              {locale === "en" ? "Explore the full archive →" : "Explorar archivo completo →"}
            </LocaleLink>
          </div>
        </div>

        <div className="md:col-span-5">
          <BinarySilhouette />
        </div>
      </section>

      {video ? (
        <section
          aria-labelledby="video-day-heading"
          className="grid grid-cols-1 items-center gap-gutter-lg border-b border-outline-variant pb-gutter-xl md:grid-cols-12"
        >
          <div className="md:col-span-4">
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block overflow-hidden rounded border border-outline-variant"
            >
              <Image
                src={video.thumbnail_url || youtubeThumbnailUrl(video.video_id)}
                alt={video.title}
                width={640}
                height={360}
                className="aspect-video w-full object-cover"
              />
              <span className="absolute bottom-2.5 right-2.5 rounded border border-outline-variant bg-surface px-2 py-0.5 font-mono text-mono-sm text-on-surface tabular-nums">
                {video.duration_seconds
                  ? `${Math.floor(video.duration_seconds / 60)}:${String(video.duration_seconds % 60).padStart(2, "0")}`
                  : "—"}
              </span>
            </a>
          </div>

          <div className="flex flex-col gap-gutter-sm md:col-span-8 md:pl-gutter-md">
            <div className="flex items-center gap-gutter-sm font-mono text-mono-sm">
              <span id="video-day-heading" className="uppercase text-primary">
                {t("home.videosKicker")}
              </span>
              <span aria-hidden className="text-outline">
                ·
              </span>
              <span className="text-on-surface-variant">{video.channel_name}</span>
            </div>
            <h2 className="text-balance font-sans text-title-lg text-on-surface">
              <a href={video.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                {video.title}
              </a>
            </h2>
            <p className="max-w-[55ch] text-pretty font-sans text-body-md text-on-surface-variant">
              {video.why_it_matters || video.summary || ""}
            </p>
          </div>
        </section>
      ) : null}

      {editor || breakout || drop ? (
        <section
          aria-label={locale === "en" ? "Featured signals" : "Señales destacadas del día"}
          className="grid grid-cols-1 gap-gutter-lg md:grid-cols-12"
        >
          {editor ? (
            <article className={`flex flex-col justify-between gap-gutter-md rounded border border-outline-variant bg-surface-container-low p-gutter-lg ${signalSpan(true)}`}>
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm uppercase text-primary">{t("home.editorsPick")}</span>
                  {editor.radar_score != null ? (
                    <span className="font-mono text-mono-md text-primary tabular-nums">
                      {Math.round(Number(editor.radar_score))} pts
                    </span>
                  ) : null}
                </div>
                <h3 className="font-sans text-title-lg text-on-surface">
                  {editor.href ? (
                    <LocaleLink href={editor.href} className="hover:text-primary">
                      {editor.name}
                    </LocaleLink>
                  ) : (
                    editor.name
                  )}
                </h3>
                <p className="text-pretty font-sans text-body-md text-on-surface-variant">
                  {editor.why_picked || editor.reason || editor.summary || ""}
                </p>
                {editor.recommended_action ? (
                  <div className="mt-gutter-xs border-t border-outline-variant pt-gutter-sm">
                    <span className="mb-1 block font-mono text-mono-sm text-on-surface-variant">
                      {locale === "en" ? "Concrete use case" : "Caso de uso concreto"}
                    </span>
                    <p className="text-pretty font-sans text-body-sm text-on-surface">{editor.recommended_action}</p>
                  </div>
                ) : null}
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {locale === "en" ? "Editorial selection" : "Selección editorial"}
                </span>
                {editor.href ? (
                  <LocaleLink href={editor.href} className="inline-flex items-center gap-1 font-sans text-label-md text-primary hover:text-on-primary-container">
                    {locale === "en" ? "View analysis and data" : "Ver análisis y datos"} →
                  </LocaleLink>
                ) : null}
              </div>
            </article>
          ) : null}

          {breakout ? (
            <article className={`flex flex-col justify-between gap-gutter-md rounded border border-outline-variant bg-surface-container-low p-gutter-lg ${signalSpan(false)}`}>
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-mono text-mono-sm uppercase text-primary">Breakout</span>
                <h3 className="font-sans text-title-md text-on-surface">
                  {breakout.slug ? (
                    <LocaleLink href={itemPath(breakout.type, breakout.slug)} className="hover:text-primary">
                      {breakout.name}
                    </LocaleLink>
                  ) : (
                    breakout.name
                  )}
                </h3>
                <p className="font-mono text-mono-lg text-on-surface tabular-nums">
                  {breakout.type === "skill"
                    ? `${breakout.installs_growth_percentage ?? 0}%`
                    : `${breakout.stars_growth_percentage ?? 0}%`}
                </p>
                <p className="text-pretty font-sans text-body-sm text-on-surface-variant">
                  {breakout.why_it_matters || breakout.ai_summary || breakout.description || ""}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm">
                <span className="font-mono text-mono-sm text-on-surface-variant">{t(typeMessageKey(breakout.type))}</span>
                {score(breakout) != null ? (
                  <span className="font-mono text-mono-md text-primary tabular-nums">
                    {Math.round(Number(score(breakout)))} pts
                  </span>
                ) : null}
              </div>
            </article>
          ) : null}

          {drop ? (
            <article className={`flex flex-col justify-between gap-gutter-md rounded border border-outline-variant bg-surface-container-low p-gutter-lg ${signalSpan(false)}`}>
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-mono text-mono-sm uppercase text-success">{t("home.biggestDrop")}</span>
                <h3 className="font-sans text-title-md text-on-surface">
                  {drop.href ? (
                    <LocaleLink href={drop.href} className="hover:text-primary">
                      {drop.name}
                    </LocaleLink>
                  ) : (
                    drop.name
                  )}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-mono-lg text-success tabular-nums">
                    -{Math.abs(drop.percentage).toFixed(Math.abs(drop.percentage) >= 10 ? 0 : 1)}%
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {locale === "en" ? "Price per million tokens" : "Precio por millón de tokens"}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-y-1.5 border-t border-outline-variant pt-gutter-xs font-sans text-body-sm">
                  <dt className="text-on-surface-variant">{locale === "en" ? "Previous" : "Anterior"}</dt>
                  <dd className="text-right font-mono text-mono-md text-on-surface-variant line-through tabular-nums">
                    ${drop.previous.toFixed(2)}
                  </dd>
                  <dt className="text-on-surface-variant">{locale === "en" ? "Current" : "Actual"}</dt>
                  <dd className="text-right font-mono text-mono-md text-on-surface tabular-nums">
                    ${drop.current.toFixed(2)}
                  </dd>
                </dl>
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm">
                <span className="font-mono text-mono-sm text-on-surface-variant">{drop.dimension}</span>
                {drop.effectiveDate ? (
                  <span className="font-mono text-mono-sm text-on-surface-variant">{drop.effectiveDate}</span>
                ) : null}
              </div>
            </article>
          ) : null}
        </section>
      ) : null}

      {data.news?.length ? (
        <section aria-labelledby="home-news-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <h2 id="home-news-heading" className="font-sans text-title-lg text-on-surface">
                {locale === "en" ? "AI news" : "Noticias de IA"}
              </h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {locale === "en" ? "Latest verified" : "Últimas verificadas"}
              </span>
            </div>
            <LocaleLink href="/news" className="font-sans text-label-md text-primary hover:text-on-primary-container">
              {locale === "en" ? "View all →" : "Ver todas →"}
            </LocaleLink>
          </div>
          <div>
            {data.news.map((story) => (
              <NewsRadarCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="ranking-heading" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h2 id="ranking-heading" className="font-sans text-title-lg text-on-surface">
              {locale === "en" ? "Today's compact ranking" : "Ranking compacto de hoy"}
            </h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {locale === "en" ? "Radar score (0–100)" : "Puntuación del radar (0–100)"}
            </span>
          </div>
          <LocaleLink href="/trending" className="font-sans text-label-md text-primary hover:text-on-primary-container">
            {locale === "en" ? "Explore the full archive →" : "Explorar archivo completo →"}
          </LocaleLink>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant">
                <th scope="col" className="py-2.5 pr-4 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {t("table.name")}
                </th>
                <th scope="col" className="px-4 py-2.5 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {t("table.type")}
                </th>
                <th scope="col" className="px-4 py-2.5 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {locale === "en" ? "Main signal" : "Señal principal"}
                </th>
                <th scope="col" className="py-2.5 pl-4 text-right font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {t("table.radar")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {data.topRadar.slice(0, 6).map((item) => {
                const itemScore = score(item);
                const signal = item.why_it_matters || item.ai_summary || item.description || "—";
                return (
                  <tr key={item.id} className="transition-colors duration-state-change hover:bg-surface-container-low">
                    <td className="py-3 pr-4 font-sans text-title-sm text-on-surface">
                      {item.slug ? (
                        <LocaleLink href={itemPath(item.type, item.slug)} className="hover:text-primary">
                          {item.name}
                        </LocaleLink>
                      ) : (
                        item.name
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {t(typeMessageKey(item.type))}
                    </td>
                    <td className="max-w-[42ch] px-4 py-3">
                      <span className="line-clamp-1 font-sans text-body-sm text-on-surface-variant">{signal}</span>
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-mono-md text-primary tabular-nums">
                      {itemScore != null ? Math.round(Number(itemScore)) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <SiempreAMano resources={handyResources} />

      <section className="max-w-3xl border-t border-outline-variant pt-gutter-lg">
        <h2 className="text-balance font-sans text-title-lg text-on-surface">{t("home.faqTitle")}</h2>
        <dl className="mt-gutter-md max-w-[65ch] space-y-gutter-md">
          {faq.map((item) => (
            <div key={item.q}>
              <dt className="font-sans text-title-sm text-on-surface">{item.q}</dt>
              <dd className="mt-1 max-w-[62ch] text-pretty font-sans text-body-sm text-on-surface-variant">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
