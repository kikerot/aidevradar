import type { Metadata } from "next";
import { HomeView } from "@/components/radar/home-view";
import {
  getCatalog,
  getHomeTools,
  getHomeVideos,
  getLatestDaily,
  getNewTodayCounts,
  getPriceDrops,
} from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/", ...PAGE_COPY.home[locale], absoluteTitle: true });
}

const EMPTY_COUNTS = { repo: 0, skill: 0, mcp: 0, llm: 0, video: 0, tool: 0 };

export default async function HomePage() {
  let trending: Awaited<ReturnType<typeof getCatalog>> = [];
  let repos: Awaited<ReturnType<typeof getCatalog>> = [];
  let skills: Awaited<ReturnType<typeof getCatalog>> = [];
  let models: Awaited<ReturnType<typeof getCatalog>> = [];
  let videos: Awaited<ReturnType<typeof getHomeVideos>> = [];
  let tools: Awaited<ReturnType<typeof getHomeTools>> = [];
  let counts = EMPTY_COUNTS;
  let drops: Awaited<ReturnType<typeof getPriceDrops>> = [];
  let tryThis: { name?: string; type?: string; reason?: string }[] = [];

  try {
    const [nextTrending, nextRepos, nextSkills, nextModels, nextVideos, nextTools, nextCounts, nextDrops, daily] =
      await Promise.all([
        getCatalog({ indexable: true, limit: 10 }),
        getCatalog({ type: "repo", limit: 8 }),
        getCatalog({ type: "skill", limit: 8 }),
        getCatalog({ type: "llm", indexable: true, limit: 8 }),
        getHomeVideos(3),
        getHomeTools(),
        getNewTodayCounts(),
        getPriceDrops(5),
        getLatestDaily(),
      ]);
    trending = nextTrending;
    repos = nextRepos;
    skills = nextSkills;
    models = nextModels;
    videos = nextVideos;
    tools = nextTools;
    counts = nextCounts;
    drops = nextDrops;
    tryThis = Array.isArray(daily?.try_this_week) ? daily.try_this_week : [];
  } catch (error) {
    console.warn("Home page data unavailable:", error instanceof Error ? error.message : error);
  }

  return (
    <HomeView
      trending={trending}
      repos={repos}
      skills={skills}
      models={models}
      videos={videos}
      tools={tools}
      counts={counts}
      drops={drops as Record<string, unknown>[]}
      tryThis={tryThis as { name?: string; type?: string; reason?: string }[]}
    />
  );
}
