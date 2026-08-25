import type { Metadata } from "next";
import { HomeView } from "@/components/radar/home-view";
import { getHomeExecutive } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/", ...PAGE_COPY.home[locale], absoluteTitle: true });
}

export default async function HomePage() {
  const data = await getHomeExecutive();
  return <HomeView data={data} />;
}
