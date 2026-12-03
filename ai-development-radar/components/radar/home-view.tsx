"use client";

import { JsonLd, RankingTable, SectionTitle } from "@/components/radar/item-table";
import { CompactRanking } from "@/components/radar/home/compact-ranking";
import { FeaturedVideo } from "@/components/radar/home/featured-video";
import { HighImpactRow } from "@/components/radar/home/high-impact-row";
import { TodaysBigStory } from "@/components/radar/home/todays-big-story";
import { HomeContext } from "@/components/radar/home/home-context";
import { HomeRadarCta } from "@/components/radar/home/home-radar-cta";
import { ToolHomeRow } from "@/components/radar/tools/tool-row";
import { useI18n } from "@/components/radar/language-provider";
import type { HomeExecutive } from "@/lib/radar/types";
import { getSiteUrl, itemPath } from "@/lib/site";
import { faqJsonLd, itemListJsonLd, localizedUrl } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";

export function HomeView({ data }: { data: HomeExecutive }) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
  const radarJsonLd = itemListJsonLd(
    t("home.jsonLd"),
    data.topRadar.map((item) => ({
      name: item.name,
      url: item.slug ? `${site}${withLocalePath(itemPath(item.type, item.slug), locale)}` : localizedUrl("/", locale),
    })),
  );
  const toolsJsonLd = data.topTools.length
    ? itemListJsonLd(
        t("home.toolsTitle"),
        data.topTools.map((item) => ({
          name: item.name,
          url: item.slug
            ? `${site}${withLocalePath(itemPath(item.type, item.slug), locale)}`
            : localizedUrl("/tools", locale),
        })),
      )
    : null;
  const faq = [
    { q: t("home.faq1q"), a: t("home.faq1a") },
    { q: t("home.faq2q"), a: t("home.faq2a") },
    { q: t("home.faq3q"), a: t("home.faq3a") },
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <JsonLd data={radarJsonLd} />
      {toolsJsonLd ? <JsonLd data={toolsJsonLd} /> : null}
      <JsonLd data={faqJsonLd(faq)} />
      <HomeContext radarDate={data.radarDate} />
      {data.video ? (
        <FeaturedVideo item={data.video} />
      ) : (
        <section className="mt-10 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
            {t("home.videosKicker")}
          </p>
          <p className="mt-2 text-sm text-zinc-500">{t("trust.videoHomeEmpty")}</p>
        </section>
      )}
      <HighImpactRow priceDrop={data.priceDrop} editorPick={data.editorPick} breakout={data.breakout} />
      {data.topNews ? <TodaysBigStory story={data.topNews} /> : null}

      <section className="mt-12">
        <SectionTitle kicker={t("home.top5Kicker")} title={t("home.top5Title")} href="/trending" />
        <RankingTable items={data.topRadar} columns="homeTop5" />
      </section>

      {data.topTools.length ? (
        <section className="mt-12">
          <SectionTitle kicker={t("home.topToolsKicker")} title={t("home.topToolsTitle")} href="/tools" />
          <ul className="space-y-2">
            {data.topTools.map((item, index) => (
              <li key={item.id}>
                <ToolHomeRow item={item} rank={index + 1} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-12 grid gap-10 lg:grid-cols-3">
        <CompactRanking kind="repos" items={data.topRepos} />
        <CompactRanking kind="skills" items={data.topSkills} />
        <CompactRanking kind="models" items={data.topModels} />
      </div>

      <HomeRadarCta href={data.dailyHref} />

      <section className="mt-16 max-w-3xl">
        <h2 className="text-lg font-medium text-zinc-300">{t("home.faqTitle")}</h2>
        <dl className="mt-5 space-y-5">
          {faq.map((item) => (
            <div key={item.q}>
              <dt className="text-sm font-medium text-zinc-400">{item.q}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-zinc-500">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
