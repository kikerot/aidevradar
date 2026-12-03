"use client";

import { JsonLd } from "@/components/radar/item-table";
import { HomeContext } from "@/components/radar/home/home-context";
import { HomeRadarCta } from "@/components/radar/home/home-radar-cta";
import { EditorPickSpotlight } from "@/components/radar/home/editor-pick-spotlight";
import { BiggestChangeSpotlight } from "@/components/radar/home/biggest-change-spotlight";
import { FeaturedVideo } from "@/components/radar/home/featured-video";
import { TodaysBigStory } from "@/components/radar/home/todays-big-story";
import { TopSignals } from "@/components/radar/home/top-signals";
import { CostOpportunityCard } from "@/components/radar/home/cost-opportunity";
import { CompactRows } from "@/components/radar/home/compact-rows";
import { BreakoutFeature } from "@/components/radar/breakout-feature";
import { useI18n } from "@/components/radar/language-provider";
import type { HomeExecutive } from "@/lib/radar/types";
import { getSiteUrl } from "@/lib/site";
import { faqJsonLd, itemListJsonLd, localizedUrl } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";

export function HomeIntelligenceView({ data }: { data: HomeExecutive }) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();

  const signalJsonLd = data.topSignals.length
    ? itemListJsonLd(
        t("home.v2.signalsTitle"),
        data.topSignals.map((signal) => ({
          name: signal.name,
          url: signal.href
            ? `${site}${withLocalePath(signal.href, locale)}`
            : localizedUrl("/", locale),
        })),
      )
    : null;

  const faq = [
    { q: t("home.faq1q"), a: t("home.faq1a") },
    { q: t("home.faq2q"), a: t("home.faq2a") },
    { q: t("home.faq3q"), a: t("home.faq3a") },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-5">
      {signalJsonLd ? <JsonLd data={signalJsonLd} /> : null}
      <JsonLd data={faqJsonLd(faq)} />

      <HomeContext radarDate={data.radarDate} variant="v2" />

      {data.editorPickCard ? (
        <section className="mt-8">
          <EditorPickSpotlight pick={data.editorPickCard} />
        </section>
      ) : null}

      {data.biggestChange ? (
        <section className="mt-8">
          <BiggestChangeSpotlight change={data.biggestChange} />
        </section>
      ) : null}

      {data.bigStory ? <TodaysBigStory story={data.bigStory} /> : null}

      {data.videoOfDay ? (
        <FeaturedVideo item={data.videoOfDay} titleKey="home.v2.videoTitle" />
      ) : (
        <section className="mt-10 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
            {t("home.videosKicker")}
          </p>
          <p className="mt-2 text-sm text-zinc-500">{t("trust.videoHomeEmpty")}</p>
        </section>
      )}

      <TopSignals signals={data.topSignals} />

      {data.costOpportunity ? (
        <section className="mt-12">
          <CostOpportunityCard opportunity={data.costOpportunity} />
        </section>
      ) : null}

      {data.breakout ? (
        <section className="mt-12">
          <BreakoutFeature item={data.breakout} variant="card" />
        </section>
      ) : null}

      <CompactRows tools={data.topTools} compact={data.compact} />

      <HomeRadarCta href={data.dailyRadarCta.href} />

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
