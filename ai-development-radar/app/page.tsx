import type { Metadata } from "next";
import { HomeView } from "@/components/radar/home-view";
import { emptyHomeExecutive, getHomeExecutive } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

// The home aggregates many live queries; render it on request instead of blocking the build.
export const dynamic = "force-dynamic";
export const revalidate = 3600;
// Keep serverless functions close to the Supabase project (eu-west-3 / Paris).
export const preferredRegion = "cdg1";
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/", ...PAGE_COPY.home[locale], absoluteTitle: true });
}

export default async function HomePage() {
  let data;
  try {
    data = await getHomeExecutive();
  } catch (error) {
    console.warn(
      "Home fallback rendered:",
      error instanceof Error ? error.message : String(error),
    );
    data = emptyHomeExecutive();
  }
  return <HomeView data={data} />;
}
