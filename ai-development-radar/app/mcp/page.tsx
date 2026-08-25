import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/mcp", ...PAGE_COPY.mcp[locale] });
}

export default async function McpPage() {
  const items = await getCatalog({ type: "mcp", limit: 40 });
  return (
    <CatalogView
      items={items}
      columns="generic"
      kickerKey="pages.mcpKicker"
      titleKey="pages.mcpTitle"
    />
  );
}
