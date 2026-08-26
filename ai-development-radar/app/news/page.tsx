import type { Metadata } from "next";
import { NewsView } from "@/components/radar/news/news-view";
import { getNewsCategories, getNewsListingSections } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";
import { parseNewsDirectoryQuery } from "@/lib/news/filters";

export const revalidate = 1800;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await getRequestLocale();
  const categories = await getNewsCategories();
  const query = parseNewsDirectoryQuery(
    await searchParams,
    categories.map((c) => c.slug),
  );
  return pageMetadata({
    locale,
    path: "/news",
    ...PAGE_COPY.news[locale],
    index: !query.noindex,
  });
}

export default async function NewsPage({ searchParams }: Props) {
  const categories = await getNewsCategories();
  const query = parseNewsDirectoryQuery(
    await searchParams,
    categories.map((c) => c.slug),
  );
  const sections = await getNewsListingSections(query);

  return (
    <NewsView
      topStory={toClientData(sections.topStory)}
      mustKnow={toClientData(sections.mustKnow)}
      breakout={toClientData(sections.breakout)}
      latest={toClientData(sections.latest)}
      latestTotal={sections.latestTotal}
      categories={toClientData(categories)}
      query={query}
    />
  );
}
