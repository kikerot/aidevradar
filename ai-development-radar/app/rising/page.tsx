import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/rising", ...PAGE_COPY.rising[locale] });
}

export default async function RisingPage() {
  // Always show top scores — low scores still render (IGNORE labels); never empty the section.
  const items = await getCatalog({ limit: 30 });
  return (
    <CatalogView
      items={items}
      columns="home"
      kickerKey="pages.risingKicker"
      titleKey="pages.risingTitle"
    />
  );
}
