import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsDetailView } from "@/components/radar/news/news-detail-view";
import { getNewsBySlug } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { pageMetadata } from "@/lib/seo";
import { newsEditorial } from "@/lib/radar/news-map";
import { getSiteUrl } from "@/lib/site";
import { withLocalePath } from "@/lib/i18n/routing";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

type Props = {
  params: Promise<{ slug: string }>;
};

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const story = await getNewsBySlug(slug);
  if (!story) {
    return pageMetadata({
      locale,
      path: `/news/${slug}`,
      title: "News",
      description: "",
      index: false,
    });
  }
  const { summary, headline } = newsEditorial(story, locale);
  return pageMetadata({
    locale,
    path: `/news/${story.slug}`,
    title: headline,
    description: summary.slice(0, 160),
    index: story.seoIndexable,
  });
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const story = await getNewsBySlug(slug);
  if (!story) notFound();

  const site = getSiteUrl();
  const canonical = `${site}${withLocalePath(`/news/${story.slug}`, locale)}`;
  const { headline, summary } = newsEditorial(story, locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    datePublished: story.publishedAt,
    inLanguage: locale === "en" ? "en" : "es",
    description: summary,
    mainEntityOfPage: canonical,
    publisher: {
      "@type": "Organization",
      name: "AI Development Radar",
      url: site,
    },
    ...(story.primaryUrl
      ? { citation: story.primaryUrl, sameAs: story.primaryUrl }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <NewsDetailView story={toClientData(story)} />
    </>
  );
}
