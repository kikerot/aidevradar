import type { Metadata } from "next";
import { HemerotecaView } from "@/components/radar/hemeroteca-view";
import { JsonLd } from "@/components/radar/json-ld";
import { getDailyRadar, getRadarHistory } from "@/lib/radar/server";
import { isValidRadarDate } from "@/lib/radar/utils";
import { getMessages, translate } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { BRAND_NAME } from "@/lib/brand";
import { localizedUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    path: "/hemeroteca",
    title: translate(messages, "hemeroteca.title"),
    description: translate(messages, "hemeroteca.lead"),
  });
}

export default async function HemerotecaPage({ searchParams }: Props) {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const params = await searchParams;
  const requested = typeof params.fecha === "string" ? params.fecha : null;

  const history = await getRadarHistory(365);
  const editions = history
    .filter((row) => !row.status || row.status === "published")
    .map((row) => ({ radar_date: row.radar_date, title: row.title }));

  const fallback = editions[0]?.radar_date ?? null;
  const date = requested && isValidRadarDate(requested) ? requested : fallback;
  const selected = date ? await getDailyRadar(date) : null;

  const url = localizedUrl("/hemeroteca", locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: translate(messages, "hemeroteca.title"),
    description: translate(messages, "hemeroteca.lead"),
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
      <HemerotecaView editions={editions} selected={selected} />
    </>
  );
}
