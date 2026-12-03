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
    "@type": "NewsArticle",
    headline,
    description: summary,
    datePublished: story.publishedAt,
    dateModified: story.publishedAt,
    inLanguage: locale === "en" ? "en" : "es",
    mainEntityOfPage: canonical,
    url: canonical,
    articleSection: locale === "en" ? story.categoryLabelEn : story.categoryLabelEs,
    image: [`${site}/news/${story.slug}/opengraph-image`],
    author: {
      "@type": "Organization",
      name: "AI Dev Radar",
      url: `${site}${withLocalePath("/about", locale)}`,
    },
    publisher: {
      "@type": "Organization",
      name: "AI Dev Radar",
      url: site,
      logo: { "@type": "ImageObject", url: `${site}/icon.png` },
    },
    isBasedOn: story.primaryUrl ?? undefined,
    ...(story.primarySourceName
      ? {
          citation: {
            "@type": "CreativeWork",
            name: story.primarySourceName,
            url: story.primaryUrl ?? undefined,
          },
        }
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
