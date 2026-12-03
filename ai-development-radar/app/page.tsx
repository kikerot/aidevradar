import type { Metadata } from "next";
import { HomeView } from "@/components/radar/home-view";
import { HomeIntelligenceView } from "@/components/radar/home-intelligence-view";
import { getHomeExecutive } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

// The home aggregates many live queries; render it on request instead of blocking the build.
export const dynamic = "force-dynamic";
export const revalidate = 3600;
// Keep serverless functions close to the Supabase project (eu-west-3 / Paris).
export const preferredRegion = "cdg1";
export const maxDuration = 60;

const homeV2Enabled = process.env.HOME_INTELLIGENCE_V2 === "1";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = homeV2Enabled ? PAGE_COPY.homeV2[locale] : PAGE_COPY.home[locale];
  return pageMetadata({ locale, path: "/", ...copy, absoluteTitle: true });
}

export default async function HomePage() {
  const data = await getHomeExecutive();
  if (homeV2Enabled) {
    return <HomeIntelligenceView data={data} />;
  }
  return <HomeView data={data} />;
}
