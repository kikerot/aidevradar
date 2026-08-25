import {
  YOUTUBE_BEST_EXPLANATION,
  YOUTUBE_BREAKOUT,
  YOUTUBE_COMMENT_WEIGHT,
  YOUTUBE_IMPACT_WEIGHTS,
  YOUTUBE_RADAR_WEIGHTS,
  YOUTUBE_SCORE_CAPS,
  YOUTUBE_SHORT_MAX_SECONDS,
} from "@/lib/youtube/constants";
import type {
  YouTubeImpactComponents,
  YouTubeImpactScore,
  YouTubeVideoMetrics,
  VideoFormat,
} from "@/lib/youtube/types";

function clamp(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function hoursBetween(later: Date | null, earlier: Date | null): number | null {
  if (!later || !earlier) return null;
  const hours = (later.getTime() - earlier.getTime()) / 3_600_000;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return Math.max(hours, 0.25);
}

function logScore(value: number | null | undefined, cap: number): number {
  if (value == null || value <= 0 || cap <= 0) return 0;
  return clamp((Math.log(1 + value) / Math.log(1 + cap)) * 100);
}

export function hoursSincePublish(
  publishedAt: string | Date | null | undefined,
  now: Date = new Date(),
): number | null {
  return hoursBetween(now, toDate(publishedAt ?? null));
}

export function viewsPerHour(views: number | null | undefined, hours: number | null): number | null {
  if (views == null || hours == null || hours <= 0) return null;
  return round2(views / hours);
}

export function engagementRate(
  likes: number | null | undefined,
  comments: number | null | undefined,
  views: number | null | undefined,
  commentWeight = YOUTUBE_COMMENT_WEIGHT,
): number | null {
  if (views == null || views <= 0) return null;
  return round2(((likes ?? 0) + (comments ?? 0) * commentWeight) / views * 1_000_000) / 1_000_000;
}

export function channelRelativePerformance(
  views: number | null | undefined,
  baseline: number | null | undefined,
): number | null {
  if (views == null || baseline == null || baseline <= 0) return null;
  return round2(views / baseline);
}

export function median(values: number[]): number | null {
  const clean = values.filter((n) => Number.isFinite(n) && n >= 0).sort((a, b) => a - b);
  if (!clean.length) return null;
  const mid = Math.floor(clean.length / 2);
  if (clean.length % 2 === 0) return (clean[mid - 1] + clean[mid]) / 2;
  return clean[mid];
}

export function parseIsoDurationSeconds(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso.trim());
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export function detectVideoFormat(
  durationSeconds: number | null | undefined,
  title?: string | null,
  description?: string | null,
): VideoFormat {
  const taggedShort = Boolean(
    (title && /#shorts?\b/i.test(title)) ||
      (description && /#shorts?\b/i.test(description)) ||
      (title && /\bshorts\b/i.test(title)),
  );
  if (taggedShort) return "short";
  if (durationSeconds != null && durationSeconds < YOUTUBE_SHORT_MAX_SECONDS) {
    return "short";
  }
  return "video";
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function youtubeThumbnailUrl(videoId: string): string {
  // maxres cuando existe; la tarjeta usa object-contain para no recortar.
  return `https://i.ytimg.com/vi/${videoId}/hq720.jpg`;
}

export function calculateVideoRadarScore(
  impactScore: number,
  relevanceScore: number | null | undefined,
): number {
  const impact = clamp(impactScore);
  const relevance = clamp(relevanceScore ?? 50);
  return round2(impact * YOUTUBE_RADAR_WEIGHTS.impact + relevance * YOUTUBE_RADAR_WEIGHTS.relevance);
}

function recencyScore(hours: number | null): number {
  if (hours == null) return 40;
  const cap = YOUTUBE_SCORE_CAPS.recencyHours;
  return clamp(((cap - hours) / cap) * 100);
}

function growthComponent(
  velocity: number | null,
  acceleration: number | null,
  fallbackVph: number | null,
): number {
  if (velocity == null) {
    return logScore(fallbackVph, YOUTUBE_SCORE_CAPS.viewsPerHour) * 0.5;
  }
  const velocityScore = logScore(Math.max(velocity, 0), YOUTUBE_SCORE_CAPS.growthVelocity);
  if (acceleration == null) return velocityScore;
  const accelScore = clamp(50 + Math.tanh(acceleration / 4_000) * 50);
  return clamp(velocityScore * 0.65 + accelScore * 0.35);
}

function channelComponent(multiplier: number | null): number {
  if (multiplier == null) return 35;
  return logScore(multiplier, YOUTUBE_SCORE_CAPS.channelMultiplier);
}

export function breakoutReasons(input: {
  radarScore: number;
  viewsPerHour: number | null;
  acceleration: number | null;
  channelRelativePerformance: number | null;
  engagementRate: number | null;
}): string[] {
  if (input.radarScore < YOUTUBE_BREAKOUT.minRadarScore) return [];
  const reasons: string[] = [];
  if ((input.viewsPerHour ?? 0) >= YOUTUBE_BREAKOUT.viewsPerHour) reasons.push("views_per_hour");
  if ((input.acceleration ?? 0) >= YOUTUBE_BREAKOUT.acceleration) reasons.push("acceleration");
  if ((input.channelRelativePerformance ?? 0) >= YOUTUBE_BREAKOUT.channelMultiplier) {
    reasons.push("channel_relative");
  }
  if ((input.engagementRate ?? 0) >= YOUTUBE_BREAKOUT.engagementRate) reasons.push("engagement");
  return reasons;
}

export function isBreakoutVideo(input: {
  radarScore: number;
  viewsPerHour: number | null;
  acceleration: number | null;
  channelRelativePerformance: number | null;
  engagementRate: number | null;
}): boolean {
  return breakoutReasons(input).length > 0;
}

export function isBestExplanationVideo(input: {
  relevance: number | null | undefined;
  impact: number | null | undefined;
  radarScore: number | null | undefined;
  isBreakout: boolean;
  recommendation?: string | null;
}): boolean {
  if (input.isBreakout) return false;
  const relevance = input.relevance ?? 0;
  const impact = input.impact ?? 0;
  const radar = input.radarScore ?? 0;
  if (relevance < YOUTUBE_BEST_EXPLANATION.minRelevance) return false;
  if (impact > YOUTUBE_BEST_EXPLANATION.maxImpact) return false;
  if (radar < YOUTUBE_BEST_EXPLANATION.minRadarScore) return false;
  if (input.recommendation === "ignore") return false;
  return true;
}

export function calculateYoutubeImpactScore(
  metrics: YouTubeVideoMetrics,
  now: Date = new Date(),
): YouTubeImpactScore {
  const capturedAt = toDate(metrics.capturedAt) ?? now;
  const hours = hoursSincePublish(metrics.publishedAt, capturedAt);
  const vph = viewsPerHour(metrics.views, hours);
  const viewsGained =
    metrics.previousViews != null && metrics.views != null
      ? metrics.views - metrics.previousViews
      : null;
  const growthHours = hoursBetween(capturedAt, toDate(metrics.previousCapturedAt ?? null));
  const growthVelocity =
    viewsGained != null && growthHours != null ? round2(viewsGained / growthHours) : null;
  const prevVelocityHours = hoursBetween(
    toDate(metrics.previousCapturedAt ?? null),
    toDate(metrics.previous2CapturedAt ?? null),
  );
  const prevVelocity =
    metrics.previousViews != null &&
    metrics.previous2Views != null &&
    prevVelocityHours != null
      ? (metrics.previousViews - metrics.previous2Views) / prevVelocityHours
      : null;
  const acceleration =
    growthVelocity != null && prevVelocity != null ? round2(growthVelocity - prevVelocity) : null;
  const engagement = engagementRate(metrics.likes, metrics.comments, metrics.views);
  const channelX = channelRelativePerformance(metrics.views, metrics.channelBaselineViews);
  const relevance = metrics.developerRelevanceScore ?? 50;

  const components: YouTubeImpactComponents = {
    viewsPerHour: logScore(vph, YOUTUBE_SCORE_CAPS.viewsPerHour),
    growth: growthComponent(growthVelocity, acceleration, vph),
    engagement: logScore(
      engagement == null ? null : engagement * 100,
      YOUTUBE_SCORE_CAPS.engagementRate * 100,
    ),
    channel: channelComponent(channelX),
    recency: recencyScore(hours),
    relevance: clamp(relevance),
  };

  const impactScore = round2(
    components.viewsPerHour * YOUTUBE_IMPACT_WEIGHTS.viewsPerHour +
      components.growth * YOUTUBE_IMPACT_WEIGHTS.growth +
      components.engagement * YOUTUBE_IMPACT_WEIGHTS.engagement +
      components.channel * YOUTUBE_IMPACT_WEIGHTS.channel +
      components.recency * YOUTUBE_IMPACT_WEIGHTS.recency +
      components.relevance * YOUTUBE_IMPACT_WEIGHTS.relevance,
  );
  const radarScore = calculateVideoRadarScore(impactScore, metrics.developerRelevanceScore ?? relevance);
  const reasons = breakoutReasons({
    radarScore,
    viewsPerHour: vph,
    acceleration,
    channelRelativePerformance: channelX,
    engagementRate: engagement,
  });

  return {
    viewsPerHour: vph,
    hoursSincePublish: hours == null ? null : round2(hours),
    viewsGained,
    growthVelocity,
    acceleration,
    engagementRate: engagement,
    channelRelativePerformance: channelX,
    components,
    impactScore,
    radarScore,
    isBreakout: reasons.length > 0,
    breakoutReasons: reasons,
    isBestExplanation: isBestExplanationVideo({
      relevance: metrics.developerRelevanceScore ?? relevance,
      impact: impactScore,
      radarScore,
      isBreakout: reasons.length > 0,
    }),
  };
}
