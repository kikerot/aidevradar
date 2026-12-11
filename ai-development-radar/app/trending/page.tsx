import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getActiveDesignResources, getCatalog, searchCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const locale = await getRequestLocale();
  return pageMetadata({
    locale,
    path: "/trending",
    ...PAGE_COPY.trending[locale],
    index: !q,
  });
}

export default async function TrendingPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const term = (q ?? "").trim();
  const searching = term.length >= 2;

  let items = searching
    ? await searchCatalog({ q: term, limit: 60 })
    : await getCatalog({ indexable: true, limit: 25 });
  if (!searching && !items.length) {
    items = await getCatalog({ limit: 25 });
  }

  const resources = await getActiveDesignResources();
  return (
    <CatalogView
      items={items}
      columns="home"
      kickerKey="pages.trendingKicker"
      titleKey="pages.trendingTitle"
      jsonLdNameKey="home.jsonLd"
      resources={resources}
      initialQuery={searching ? term : undefined}
      searchTerm={searching ? term : undefined}
    />
  );
}
