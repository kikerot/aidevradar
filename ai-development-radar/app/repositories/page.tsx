import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getCatalog, searchCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/repositories", ...PAGE_COPY.repositories[locale], index: !q });
}

export default async function RepositoriesPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const term = (q ?? "").trim();
  const searching = term.length >= 2;
  const items = searching
    ? await searchCatalog({ q: term, type: "repo", limit: 60 })
    : await getCatalog({ type: "repo", limit: 40 });
  return (
    <CatalogView
      items={items}
      columns="repos"
      kickerKey="pages.reposKicker"
      titleKey="pages.reposTitle"
      initialQuery={searching ? term : undefined}
      searchTerm={searching ? term : undefined}
    />
  );
}
