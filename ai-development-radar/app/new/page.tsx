import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getSql, withDbTimeout } from "@/lib/db";
import type { RadarCatalogItem } from "@/lib/radar";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/new", ...PAGE_COPY.new[locale] });
}

export default async function NewPage() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const items = await withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select * from public.radar_catalog
      where type <> 'video'
        and first_seen >= (${today} || 'T00:00:00+02:00')::timestamptz
        and slug is not null
      order by radar_score desc nulls last
      limit 40
    `) as RadarCatalogItem[];
  }, [] as RadarCatalogItem[]);

  return (
    <CatalogView
      items={items}
      columns="home"
      kickerKey="pages.newKicker"
      titleKey="pages.newTitle"
      titleValues={{ date: today }}
    />
  );
}
