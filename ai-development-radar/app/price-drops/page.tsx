import type { Metadata } from "next";
import { PriceDropsView } from "@/components/radar/price-drops-view";
import { getPriceDrops } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/price-drops", ...PAGE_COPY.drops[locale] });
}

export default async function PriceDropsPage() {
  const drops = await getPriceDrops(30);
  return <PriceDropsView drops={drops as Record<string, unknown>[]} />;
}
