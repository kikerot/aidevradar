import type { Metadata } from "next";
import { VideosView } from "@/components/radar/videos-view";
import {
  getBestExplanationVideos,
  getBreakoutVideos,
  getRecentVideos,
  getTrendingVideos,
} from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/videos", ...PAGE_COPY.videos[locale] });
}

export default async function VideosPage() {
  const [breakout, trending, explainer, recent] = await Promise.all([
    getBreakoutVideos(6),
    getTrendingVideos(8),
    getBestExplanationVideos(6),
    getRecentVideos(8),
  ]);

  const used = new Set<string>();
  const take = (items: typeof breakout) =>
    items.filter((item) => {
      if (used.has(item.video_id)) return false;
      used.add(item.video_id);
      return true;
    });

  const uniqueBreakout = take(breakout);
  const uniqueTrending = take(trending);
  const uniqueExplainer = take(explainer);
  const uniqueRecent = take(recent);

  return (
    <VideosView
      breakout={uniqueBreakout}
      trending={uniqueTrending}
      explainer={uniqueExplainer}
      recent={uniqueRecent}
    />
  );
}
