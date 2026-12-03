"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { LocaleLink } from "@/components/radar/locale-link";
import { SectionTitle } from "@/components/radar/item-table";
import { VideoStatusBadge } from "@/components/radar/videos/VideoStatusBadge";
import { useI18n } from "@/components/radar/language-provider";
import { videoMessageKey } from "@/lib/i18n";
import { formatDurationMinutes, formatRelativeHours } from "@/lib/youtube/format";
import { youtubeThumbnailUrl } from "@/lib/youtube/scores";
import type { RadarVideo } from "@/lib/youtube/types";

export function FeaturedVideo({
  item,
  titleKey = "home.videoOfTheDay",
}: {
  item: RadarVideo;
  titleKey?: string;
}) {
  const { t, locale } = useI18n();

  const thumb = item.thumbnail_url || youtubeThumbnailUrl(item.video_id);
  const when = formatRelativeHours(item.published_at, locale);
  const duration = formatDurationMinutes(item.duration_seconds, locale);
  const badge = t(videoMessageKey(item.radar_priority ?? item.recommendation, item.radar_score, item.breakout));
  const visualPriority = item.breakout
    ? "breakout"
    : item.radar_score != null && item.radar_score >= 95
      ? "must_try"
      : item.radar_priority ?? item.recommendation;
  const alt = `${item.title} — ${item.channel_name}`;
  const why = item.why_it_matters || item.summary;

  return (
    <section className="mt-10">
      <SectionTitle kicker={t("home.videosKicker")} title={t(titleKey)} href="/videos" />
      <article className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="flex flex-col lg:flex-row">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative aspect-video w-full shrink-0 bg-zinc-950 lg:w-[28rem]"
            aria-label={t("home.playVideo")}
          >
            <Image
              src={thumb}
              alt={alt}
              fill
              sizes="(max-width: 1024px) 100vw, 448px"
              className="object-cover"
              priority
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="flex size-14 items-center justify-center rounded-full bg-ink/80 text-zinc-50">
                <Play className="ml-0.5 size-6 fill-current" aria-hidden />
              </span>
            </span>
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
            <h3 className="mt-3 text-lg font-semibold tracking-tight text-zinc-50">
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-signal">
                {item.title}
              </a>
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              {item.channel_name}
              <span className="text-zinc-600">
                {" "}
                · {when}
                {duration !== "—" ? ` · ${duration}` : ""}
              </span>
            </p>
            {why ? <p className="mt-3 text-sm leading-relaxed text-zinc-400">{why}</p> : null}
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200 hover:border-signal/50 hover:text-signal"
              >
                {t("home.watchOnYoutube")}
              </a>
              <LocaleLink href="/videos" className="text-sm text-zinc-400 hover:text-zinc-100">
                {t("common.viewAll")}
              </LocaleLink>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
