"use client";

import { JsonLd } from "@/components/radar/item-table";
import { SectionHeader } from "@/components/radar/section-header";
import { VideoSection } from "@/components/radar/videos/VideoSection";
import { useI18n } from "@/components/radar/language-provider";
import { getSiteUrl } from "@/lib/site";
import { localizedUrl } from "@/lib/seo";
import type { RadarVideo } from "@/lib/youtube/types";

export function VideosView({
  breakout,
  trending,
  explainer,
  recent,
}: {
  breakout: RadarVideo[];
  trending: RadarVideo[];
  explainer: RadarVideo[];
  recent: RadarVideo[];
}) {
  const { t, locale } = useI18n();
  const all = [...breakout, ...trending, ...explainer, ...recent];
  const unique = all.filter(
    (item, index, list) => list.findIndex((row) => row.video_id === item.video_id) === index,
  );
  const site = getSiteUrl();
  const jsonLd =
    unique.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t("pages.videosTitle"),
          url: localizedUrl("/videos", locale),
          itemListElement: unique.slice(0, 20).map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.title,
            url: item.url || `${site}/videos`,
          })),
        }
      : null;

  const empty = t("pages.videosEmpty");

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <SectionHeader
        kicker={t("pages.videosKicker")}
        title={t("pages.videosTitle")}
        description={t("pages.videosLead")}
        as="h1"
      />
      {!unique.length ? (
        <p className="mt-8 text-sm text-on-surface-variant">{empty}</p>
      ) : (
        <>
          {breakout.length ? (
            <VideoSection kicker="🔥 Breakout" title={t("pages.videosBreakout")} items={breakout} />
          ) : null}
          {trending.length ? (
            <VideoSection kicker="👀 Trending" title={t("pages.videosTrending")} items={trending} />
          ) : null}
          {explainer.length ? (
            <VideoSection
              kicker="🏆 Best Explanation"
              title={t("pages.videosExplainer")}
              items={explainer}
            />
          ) : null}
          {recent.length ? (
            <VideoSection kicker="🆕 New" title={t("pages.videosNew")} items={recent} />
          ) : null}
        </>
      )}
    </main>
  );
}
