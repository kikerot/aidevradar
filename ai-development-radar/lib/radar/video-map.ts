import { isAllowedContentLanguage } from "@/lib/youtube/language";
import { youtubeWatchUrl } from "@/lib/youtube/scores";
import type { RadarVideo } from "@/lib/youtube/types";

type VideoRow = Record<string, unknown>;

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

export function mapVideo(row: VideoRow): RadarVideo | null {
  const videoId = asString(row.video_id);
  const title = asString(row.title);
  if (!videoId || !title) return null;
  const url = asString(row.url) ?? youtubeWatchUrl(videoId);
  const published = asString(row.published_at) ?? "";
  return {
    id: asString(row.id) ?? undefined,
    video_id: videoId,
    slug: asString(row.slug),
    title,
    channel_name: asString(row.channel_name) ?? "YouTube",
    channel_id: asString(row.channel_id),
    thumbnail_url: asString(row.thumbnail_url),
    published_at: published,
    duration_seconds: asNumber(row.duration_seconds),
    views: asNumber(row.views),
    likes: asNumber(row.likes),
    comments: asNumber(row.comments),
    views_per_hour: asNumber(row.views_per_hour),
    views_gained: asNumber(row.views_gained),
    growth_velocity: asNumber(row.growth_velocity),
    growth_percentage: (() => {
      const views = asNumber(row.views);
      const gained = asNumber(row.views_gained);
      if (views == null || gained == null) return null;
      const previous = views - gained;
      if (previous <= 0) return null;
      return Math.round((gained / previous) * 1000) / 10;
    })(),
    acceleration: asNumber(row.acceleration),
    engagement_rate: asNumber(row.engagement_rate),
    channel_subscribers: asNumber(row.channel_subscribers),
    channel_baseline_views: asNumber(row.channel_baseline_views),
    channel_baseline_multiplier: asNumber(row.channel_relative_performance),
    youtube_impact_score: asNumber(row.youtube_impact_score),
    developer_relevance_score: asNumber(row.developer_relevance_score),
    radar_score: asNumber(row.radar_score),
    radar_priority: asString(row.radar_priority),
    recommendation: asString(row.video_recommendation),
    breakout: asBoolean(row.is_breakout),
    best_explanation: asBoolean(row.best_explanation),
    summary: asString(row.summary),
    why_it_matters: asString(row.why_it_matters),
    content_type: asString(row.video_content_type),
    video_format: asString(row.video_format) === "short" ? "short" : "video",
    language: asString(row.language),
    url,
  };
}

export function mapVideoRows(data: VideoRow[] | null): RadarVideo[] {
  return (data ?? []).map(mapVideo).filter((row): row is RadarVideo => row != null);
}

export function toRadarVideo(item: {
  id?: string;
  video_id?: string | null;
  slug?: string | null;
  name?: string;
  title?: string;
  channel_name?: string | null;
  thumbnail_url?: string | null;
  published_at?: string | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  views_per_hour?: number | null;
  views_gained?: number | null;
  growth_percentage?: number | null;
  channel_baseline_multiplier?: number | null;
  youtube_impact_score?: number | null;
  developer_relevance_score?: number | null;
  radar_score?: number | null;
  radar_priority?: string | null;
  recommendation?: string | null;
  breakout?: boolean;
  best_explanation?: boolean;
  summary?: string | null;
  why_it_matters?: string | null;
  url?: string | null;
}): RadarVideo | null {
  return mapVideo({
    id: item.id,
    video_id: item.video_id,
    slug: item.slug,
    title: item.title ?? item.name,
    channel_name: item.channel_name,
    thumbnail_url: item.thumbnail_url,
    published_at: item.published_at,
    views: item.views,
    likes: item.likes,
    comments: item.comments,
    views_per_hour: item.views_per_hour,
    views_gained: item.views_gained,
    growth_percentage: item.growth_percentage,
    channel_relative_performance: item.channel_baseline_multiplier,
    youtube_impact_score: item.youtube_impact_score,
    developer_relevance_score: item.developer_relevance_score,
    radar_score: item.radar_score,
    radar_priority: item.radar_priority,
    video_recommendation: item.recommendation,
    is_breakout: item.breakout,
    best_explanation: item.best_explanation,
    summary: item.summary,
    why_it_matters: item.why_it_matters,
    url: item.url,
  });
}

export function parseDailyRadarVideos(value: unknown): RadarVideo[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => (row && typeof row === "object" ? mapVideo(row as VideoRow) : null))
    .filter((row): row is RadarVideo => row != null && (row.language == null || isAllowedContentLanguage(row.language)))
    .slice(0, 3);
}
