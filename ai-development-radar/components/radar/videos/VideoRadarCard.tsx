"use client";

import Image from "next/image";
import { VideoStatusBadge } from "@/components/radar/videos/VideoStatusBadge";
import { VideoMetrics } from "@/components/radar/videos/VideoMetrics";
import { VideoImpactScore } from "@/components/radar/videos/VideoImpactScore";
import { useI18n } from "@/components/radar/language-provider";
import { videoMessageKey } from "@/lib/i18n";
import { formatRelativeHours } from "@/lib/youtube/format";
import { youtubeThumbnailUrl } from "@/lib/youtube/scores";
import type { RadarVideo } from "@/lib/youtube/types";
import { cn } from "@/lib/utils";

export function VideoRadarCard({ item }: { item: RadarVideo }) {
  const { t, locale } = useI18n();
  const thumb = item.thumbnail_url || youtubeThumbnailUrl(item.video_id);
  const when = formatRelativeHours(item.published_at, locale);
  const badge = t(videoMessageKey(item.radar_priority ?? item.recommendation, item.radar_score, item.breakout));
  const visualPriority = item.breakout
    ? "breakout"
    : item.radar_score != null && item.radar_score >= 95
      ? "must_try"
      : item.radar_priority ?? item.recommendation;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-low",
        item.breakout && "border-beam/40 bg-beam/[0.08]",
      )}
    >
      <div className="flex flex-col md:flex-row">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="relative aspect-video w-full shrink-0 overflow-hidden bg-surface-container-high md:w-80 md:self-center lg:w-[22rem]"
          aria-label={item.title}
        >
          <Image
            src={thumb}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 352px"
            className="object-cover"
          />
        </a>
        <div className="min-w-0 flex-1 p-5">
          <VideoStatusBadge
            score={
              item.breakout || item.radar_score == null || item.radar_score < 95
                ? item.radar_score
                : 94
            }
            priority={visualPriority}
            label={badge}
            bestExplanation={item.best_explanation}
            bestExplanationLabel={t("radar.bestExplanation")}
          />
          <h3 className="mt-3 text-lg font-semibold tracking-tight text-on-surface">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-signal">
              {item.title}
            </a>
          </h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            {item.channel_name}
            <span className="text-on-surface-variant"> · {when}</span>
          </p>
          {item.why_it_matters ? (
            <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
              <span className="text-on-surface-variant">{t("daily.why")} </span>
              {item.why_it_matters}
            </p>
          ) : item.summary ? (
            <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{item.summary}</p>
          ) : null}
          <VideoMetrics
            views={item.views}
            viewsPerHour={item.views_per_hour}
            viewsGained={item.views_gained}
            engagementRate={item.engagement_rate}
            channelMultiplier={item.channel_baseline_multiplier}
            locale={locale}
            labels={{
              views: t("pages.videosViews"),
              perHour: t("pages.videosPerHour"),
              growth: t("pages.videosGrowth"),
              engagement: t("pages.videosEngagement"),
              channel: t("pages.videosChannel"),
            }}
          />
          <div className="mt-4">
            <VideoImpactScore
              impact={item.youtube_impact_score}
              relevance={item.developer_relevance_score}
              radar={item.radar_score}
              impactLabel={t("pages.videosImpact")}
              relevanceLabel={t("pages.videosRelevance")}
              radarLabel={badge}
            />
          </div>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex rounded-full border border-outline-variant px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-on-surface hover:border-signal/50 hover:text-signal"
          >
            {t("pages.videosWatch")}
          </a>
        </div>
      </div>
    </article>
  );
}
