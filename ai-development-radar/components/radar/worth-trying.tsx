"use client";

import { ItemLink } from "@/components/radar/item-link";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { RadarMark } from "@/components/radar/radar-mark";
import { TrendBadge } from "@/components/radar/trend-badge";
import { SectionHeader } from "@/components/radar/section-header";
import { EmptyRadarSection } from "@/components/radar/empty-radar-section";
import { useI18n } from "@/components/radar/language-provider";
import { radarMessageKey, trendMessageKey, typeMessageKey, videoMessageKey } from "@/lib/i18n";
import { hypeBand, radarLevelFrom } from "@/lib/radar/levels";
import { trendFromScore } from "@/lib/radar/utils";
import { formatCompact, formatPct } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { RadarRecommendation } from "@/lib/radar/types";

function scoreText(value: number | null | undefined): string {
  return value == null ? "—" : String(Math.round(Number(value)));
}

export function WorthTrying({
  kicker,
  title,
  empty,
  items,
}: {
  kicker: string;
  title: string;
  empty: string;
  items: RadarRecommendation[];
}) {
  const { t, locale } = useI18n();

  return (
    <section className="mt-12">
      <SectionHeader kicker={kicker} title={title} />
      {items.length ? (
        <ol className="space-y-4">
          {items.map((item, index) => {
            const isVideo = item.type === "video";
            const level = radarLevelFrom(item.radar_score, item.radar_priority ?? item.recommendation);
            const breakout = isVideo ? Boolean(item.breakout) : level === "breakout";
            const elevated = breakout || level === "must_try";
            const label = t(
              isVideo
                ? videoMessageKey(item.radar_priority ?? item.recommendation, item.radar_score, item.breakout)
                : radarMessageKey(item.radar_priority ?? item.recommendation, item.radar_score),
            );
            const trend = item.trend_status ?? trendFromScore(item.trend_score);
            const trendKey = trendMessageKey(trend);
            const band = hypeBand(item.hype_risk);
            const minutes =
              item.duration_seconds != null && Number.isFinite(item.duration_seconds)
                ? Math.max(1, Math.round(item.duration_seconds / 60))
                : null;
            const why =
              item.reason ||
              (isVideo && minutes ? t("daily.worthMinutes", { n: minutes }) : null) ||
              (breakout ? t("daily.strongest") : null);
            const meta = [
              item.growth_percentage != null ? formatPct(item.growth_percentage) : null,
              item.stars_gained_7d != null ? formatCompact(item.stars_gained_7d, locale) : null,
            ].filter(Boolean);

            return (
              <li
                key={`${item.name}-${index}`}
                className={cn(
                  "rounded-2xl border",
                  breakout && "border-beam/40 bg-beam/[0.12] p-6 md:p-8",
                  level === "must_try" && "border-signal/30 bg-surface-container-low p-5 md:p-6",
                  level === "try" && "border-outline-variant bg-surface-container-low p-5 md:p-6",
                  !elevated && level !== "try" && "border-outline-variant bg-transparent p-4 md:p-5",
                )}
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs text-on-surface-variant">#{index + 1}</p>
                      <p className="text-xs uppercase tracking-[0.14em] text-on-surface-variant">
                        {t(typeMessageKey(item.type ?? ""))}
                      </p>
                    </div>
                    {breakout ? (
                      <p className="mt-3 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-beam-glow">
                        <RadarLevelIcon score={item.radar_score} size="xs" alt="" />
                        {t("radar.breakout")}
                      </p>
                    ) : null}
                    <h3 className={cn("tracking-tight", breakout ? "mt-2 text-3xl md:text-4xl" : "mt-1 text-2xl")}>
                      <ItemLink name={item.name} type={item.type} slug={item.slug} href={item.url} />
                    </h3>
                    {item.summary ? (
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-on-surface-variant">{item.summary}</p>
                    ) : null}
                    <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{t("scores.trend")}</dt>
                        <dd className="mt-1">
                          {trend && trendKey ? (
                            <TrendBadge status={trend} label={t(trendKey)} />
                          ) : (
                            <span className="font-mono text-on-surface-variant">{scoreText(item.trend_score)}</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{t("scores.value")}</dt>
                        <dd className="mt-1 font-mono text-on-surface">{scoreText(item.developer_value)}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{t("scores.hypeRisk")}</dt>
                        <dd className="mt-1 font-mono text-on-surface">
                          {scoreText(item.hype_risk)}
                          {band ? (
                            <span className="ml-2 text-xs font-sans uppercase tracking-[0.12em] text-on-surface-variant">
                              {t(`daily.hype${band === "low" ? "Low" : band === "medium" ? "Medium" : "High"}`)}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    </dl>
                    {why ? (
                      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
                        <span className="text-on-surface-variant">{t("daily.why")} </span>
                        {why}
                      </p>
                    ) : null}
                    {meta.length ? <p className="mt-3 font-mono text-xs text-on-surface-variant">{meta.join(" · ")}</p> : null}
                  </div>
                  <div className="shrink-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-surface-variant">
                      {t("scores.radar")}
                    </p>
                    <RadarMark
                      score={item.radar_score}
                      label={label}
                      size={breakout ? "lg" : elevated ? "md" : "sm"}
                      layout="stack"
                      showRange
                      className="mt-2"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyRadarSection message={empty} />
      )}
    </section>
  );
}
