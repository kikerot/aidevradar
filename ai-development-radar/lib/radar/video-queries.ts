import "server-only";

import { cache } from "react";
import { getSql, withDbTimeout } from "@/lib/db";
import {
  YOUTUBE_HOME_VIDEO_LIMIT,
  YOUTUBE_MIN_CONTENT_SECONDS,
  YOUTUBE_MIN_PUBLIC_RELEVANCE,
  YOUTUBE_RECENT_WINDOW_HOURS,
  YOUTUBE_TRENDING_MIN_RADAR,
} from "@/lib/youtube/constants";
import type { RadarVideo } from "@/lib/youtube/types";
import { mapVideoRows, parseDailyRadarVideos } from "@/lib/radar/video-map";
import { isHomepageEligibleVideo } from "@/lib/radar/trust/publication-gate";
import { VIDEO_HOME_MIN_RELEVANCE } from "@/lib/radar/trust/constants";

export {
  toRadarVideo,
  parseDailyRadarVideos,
  mapVideo,
  mapVideoRows,
} from "@/lib/radar/video-map";

type VideoRow = Record<string, unknown>;

const VIDEO_COLUMNS = `
  id, video_id, slug, title, url, channel_id, channel_name, language, thumbnail_url, published_at,
  duration_seconds, views, likes, comments, views_per_hour, views_gained, growth_velocity,
  acceleration, engagement_rate, channel_subscribers, channel_baseline_views,
  channel_relative_performance, youtube_impact_score, developer_relevance_score,
  radar_score, radar_priority, video_recommendation, is_breakout, best_explanation,
  summary, why_it_matters, video_content_type, video_format, hours_since_publish
`;

/** Público: no shorts, duración mínima, no marcados ignore, solo contenido en/es. */
const PUBLIC_VIDEO_WHERE = `
  developer_relevance_score >= $1
  and coalesce(video_format, 'video') <> 'short'
  and coalesce(duration_seconds, 0) >= ${YOUTUBE_MIN_CONTENT_SECONDS}
  and coalesce(video_recommendation, 'watch') <> 'ignore'
  and (language is null or language in ('en', 'es'))
`;

export const getBreakoutVideos = cache(async (limit = 6): Promise<RadarVideo[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql.unsafe(
      `select ${VIDEO_COLUMNS}
       from public.youtube_video_radar
       where ${PUBLIC_VIDEO_WHERE}
         and is_breakout = true
       order by radar_score desc nulls last
       limit $2`,
      [YOUTUBE_MIN_PUBLIC_RELEVANCE, limit],
    );
    return mapVideoRows(rows as VideoRow[]);
  }, []);
});

export const getBestExplanationVideos = cache(async (limit = 6): Promise<RadarVideo[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql.unsafe(
      `select ${VIDEO_COLUMNS}
       from public.youtube_video_radar
       where ${PUBLIC_VIDEO_WHERE}
         and best_explanation = true
       order by developer_relevance_score desc nulls last
       limit $2`,
      [YOUTUBE_MIN_PUBLIC_RELEVANCE, limit],
    );
    return mapVideoRows(rows as VideoRow[]);
  }, []);
});

export const getTrendingVideos = cache(async (limit = 8): Promise<RadarVideo[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const high = await sql.unsafe(
      `select ${VIDEO_COLUMNS}
       from public.youtube_video_radar
       where ${PUBLIC_VIDEO_WHERE}
         and radar_score >= $2
       order by views_per_hour desc nulls last
       limit $3`,
      [YOUTUBE_MIN_PUBLIC_RELEVANCE, YOUTUBE_TRENDING_MIN_RADAR, limit],
    );
    if ((high as VideoRow[]).length > 0) {
      return mapVideoRows(high as VideoRow[]);
    }
    const fallback = await sql.unsafe(
      `select ${VIDEO_COLUMNS}
       from public.youtube_video_radar
       where ${PUBLIC_VIDEO_WHERE}
       order by youtube_impact_score desc nulls last, views_per_hour desc nulls last
       limit $2`,
      [YOUTUBE_MIN_PUBLIC_RELEVANCE, limit],
    );
    return mapVideoRows(fallback as VideoRow[]);
  }, []);
});

export const getRecentVideos = cache(async (limit = 8): Promise<RadarVideo[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const since = new Date(Date.now() - YOUTUBE_RECENT_WINDOW_HOURS * 3_600_000).toISOString();
    const rows = await sql.unsafe(
      `select ${VIDEO_COLUMNS}
       from public.youtube_video_radar
       where ${PUBLIC_VIDEO_WHERE}
         and published_at >= $2::timestamptz
       order by published_at desc nulls last
       limit $3`,
      [YOUTUBE_MIN_PUBLIC_RELEVANCE, since, limit],
    );
    return mapVideoRows(rows as VideoRow[]);
  }, []);
});

export const getHomeVideos = cache(async (limit = YOUTUBE_HOME_VIDEO_LIMIT): Promise<RadarVideo[]> => {
  const [breakout, explanation, trending, recent] = await Promise.all([
    getBreakoutVideos(2),
    getBestExplanationVideos(2),
    getTrendingVideos(4),
    getRecentVideos(limit),
  ]);
  const picked: RadarVideo[] = [];
  const seen = new Set<string>();
  for (const item of [
    ...breakout.slice(0, 1),
    ...explanation.slice(0, 1),
    ...trending,
    ...recent,
  ]) {
    if (seen.has(item.video_id)) continue;
    if (!isHomepageEligibleVideo(item)) continue;
    if ((item.developer_relevance_score ?? 0) < VIDEO_HOME_MIN_RELEVANCE) continue;
    seen.add(item.video_id);
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
});

export const getDailyRadarVideos = cache(async (date: string): Promise<RadarVideo[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select videos from public.radar_daily
      where radar_date = ${date}::date
      limit 1
    `;
    return parseDailyRadarVideos(rows[0]?.videos);
  }, []);
});
