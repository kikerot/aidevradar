import type { Metadata } from "next";
import { RadarArchiveView } from "@/components/radar/radar-archive-view";
import { JsonLd } from "@/components/radar/json-ld";
import { getRadarHistory } from "@/lib/radar/server";
import { BRAND_NAME } from "@/lib/brand";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, localizedUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/radar", ...PAGE_COPY.radar[locale] });
}

export default async function RadarArchivePage() {
  const locale = await getRequestLocale();
  const editions = await getRadarHistory(90);
  const url = localizedUrl("/radar", locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: PAGE_COPY.radar[locale].title,
    url,
    inLanguage: locale === "en" ? "en" : "es",
    isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: localizedUrl("/", locale) },
    hasPart: editions.map((edition) => ({
      "@type": "NewsArticle",
      headline: edition.title || `${BRAND_NAME} — ${edition.radar_date}`,
      datePublished: edition.radar_date,
      url: localizedUrl(`/radar/${edition.radar_date}`, locale),
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <RadarArchiveView editions={editions} />
    </>
  );
}
