import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DailyRadarView } from "@/components/radar/daily-radar-view";
import { JsonLd } from "@/components/radar/json-ld";
import {
  getDailyRadar,
  getNextRadar,
  getPreviousRadar,
  getRadarHistory,
} from "@/lib/radar/server";
import { formatRadarDate, isValidRadarDate } from "@/lib/radar/utils";
import { localizeEdition } from "@/lib/radar/localize";
import { resolveDailySummary } from "@/lib/radar/compose-signal";
import { BRAND_NAME } from "@/lib/brand";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { breadcrumbJsonLd, localizedUrl, pageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 3600;
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ date: string }> };

export async function generateStaticParams() {
  try {
    const history = await getRadarHistory(90);
    return history.map((row) => ({ date: row.radar_date }));
  } catch (error) {
    console.warn("radar generateStaticParams failed:", error instanceof Error ? error.message : error);
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  const locale = await getRequestLocale();
  if (!isValidRadarDate(date)) {
    return { title: "Radar", robots: { index: false, follow: true } };
  }
  const edition = await getDailyRadar(date);
  if (!edition) {
    return { title: locale === "en" ? "Daily radar" : "Radar diario", robots: { index: false, follow: true } };
  }
  const display = formatRadarDate(date, locale);
  const title =
    locale === "en" ? `AI news for developers — ${display}` : `Novedades IA para developers — ${display}`;
  // English edition: compose the summary from the localized item text instead of
  // leaking the stored Spanish daily_summary into the meta/og description.
  const composedEn = locale === "en"
    ? resolveDailySummary(localizeEdition(edition, "en"), "en", edition.daily_summary)
    : null;
  const description =
    (locale === "en" ? composedEn : edition.daily_summary) ||
    (locale === "en"
      ? edition.tools.length
        ? "Today's AI news for developers: repositories, agent skills, MCP servers, LLM releases, AI tools and model price changes."
        : "Today's AI news for developers: repositories, agent skills, MCP servers, LLM releases and model price changes."
      : edition.tools.length
        ? "Novedades de IA para desarrolladores hoy: repositorios, skills, servidores MCP, modelos LLM, AI Tools y cambios de precio."
        : "Novedades de IA para desarrolladores hoy: repositorios, skills, servidores MCP, modelos LLM y cambios de precio.");
  return pageMetadata({
    locale,
    path: `/radar/${date}`,
    title,
    description,
    absoluteTitle: true,
    ogType: "article",
    publishedTime: edition.created_at ?? `${date}T00:00:00+02:00`,
    modifiedTime: edition.created_at ?? undefined,
  });
}

export default async function DailyRadarPage({ params }: Props) {
  const { date } = await params;
  const locale = await getRequestLocale();
  if (!isValidRadarDate(date)) notFound();

  const [edition, previous, next] = await Promise.all([
    getDailyRadar(date),
    getPreviousRadar(date),
    getNextRadar(date),
  ]);
  if (!edition) notFound();

  const url = localizedUrl(`/radar/${date}`, locale);
  const display = formatRadarDate(date, locale);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: edition.title || `${BRAND_NAME} — ${display}`,
      description: edition.daily_summary || undefined,
      datePublished: edition.created_at ?? `${date}T00:00:00+02:00`,
      dateModified: edition.created_at ?? `${date}T00:00:00+02:00`,
      url,
      mainEntityOfPage: url,
      inLanguage: locale === "en" ? "en" : "es",
      publisher: {
        "@type": "Organization",
        name: BRAND_NAME,
        url: getSiteUrl(),
        logo: { "@type": "ImageObject", url: `${getSiteUrl()}/opengraph-image` },
      },
    },
    breadcrumbJsonLd([
      { name: locale === "en" ? "Home" : "Inicio", url: localizedUrl("/", locale) },
      { name: "Radar", url: localizedUrl("/radar", locale) },
      { name: display, url },
    ]),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <DailyRadarView edition={edition} previous={previous} next={next} canonicalUrl={url} />
    </>
  );
}
