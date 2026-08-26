import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getNewFromLastSeenBatch } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/new", ...PAGE_COPY.new[locale] });
}

export default async function NewPage() {
  const { items, batchDate } = await getNewFromLastSeenBatch(40);
  return (
    <CatalogView
      items={items}
      columns="home"
      kickerKey="pages.newKicker"
      titleKey="pages.newTitle"
      titleValues={{ date: batchDate ?? "—" }}
    />
  );
}
