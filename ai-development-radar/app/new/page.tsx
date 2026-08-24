import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { createPublicClient } from "@/lib/supabase/public";
import type { RadarCatalogItem } from "@/lib/radar";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/new", ...PAGE_COPY.new[locale] });
}

export default async function NewPage() {
  const supabase = createPublicClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const { data } = await supabase
    .from("radar_catalog")
    .select("*")
    .gte("first_seen", `${today}T00:00:00+02:00`)
    .not("slug", "is", null)
    .order("radar_score", { ascending: false, nullsFirst: false })
    .limit(40);

  return (
    <CatalogView
      items={(data ?? []) as RadarCatalogItem[]}
      columns="home"
      kickerKey="pages.newKicker"
      titleKey="pages.newTitle"
      titleValues={{ date: today }}
    />
  );
}
