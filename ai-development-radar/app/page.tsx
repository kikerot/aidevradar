import type { Metadata } from "next";
import { HomeView } from "@/components/radar/home-view";
import {
  getCatalog,
  getLatestDaily,
  getNewTodayCounts,
  getPriceDrops,
} from "@/lib/radar";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/", ...PAGE_COPY.home[locale], absoluteTitle: true });
}

export default async function HomePage() {
  const [trending, repos, skills, models, counts, drops, daily] = await Promise.all([
    getCatalog({ indexable: true, limit: 10 }),
    getCatalog({ type: "repo", limit: 8 }),
    getCatalog({ type: "skill", limit: 8 }),
    getCatalog({ type: "llm", indexable: true, limit: 8 }),
    getNewTodayCounts(),
    getPriceDrops(5),
    getLatestDaily(),
  ]);

  const tryThis = Array.isArray(daily?.try_this_week) ? daily.try_this_week : [];

  return (
    <HomeView
      trending={trending}
      repos={repos}
      skills={skills}
      models={models}
      counts={counts}
      drops={drops as Record<string, unknown>[]}
      tryThis={tryThis as { name?: string; type?: string; reason?: string }[]}
    />
  );
}
