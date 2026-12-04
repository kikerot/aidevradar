"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { RadarLevelPopover } from "@/components/radar/radar-level-popover";
import { RadarLevelLegend } from "@/components/radar/radar-level-legend";
import { TrustedRadarMark } from "@/components/radar/trust/trusted-radar-mark";
import { TrendBadge } from "@/components/radar/trend-badge";
import { ProviderMark } from "@/components/radar/provider-mark";
import { itemPath, formatCompact, formatPct } from "@/lib/site";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { canShowAuthoritativeBand, displayRadarScore } from "@/lib/radar/trust/display-score";
import { radarLevelFrom } from "@/lib/radar/levels";
import { trendFromScore } from "@/lib/radar/utils";
import { radarMessageKey, trendMessageKey, typeMessageKey } from "@/lib/i18n";
import { useI18n } from "@/components/radar/language-provider";
import { JsonLd } from "@/components/radar/json-ld";
import { cn } from "@/lib/utils";

export { JsonLd };

export function SectionTitle({
  kicker,
  title,
  href,
  as = "h2",
}: {
  kicker: string;
  title: string;
  href?: string;
  as?: "h1" | "h2";
}) {
  const { t } = useI18n();
  const Heading = as;
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
          {kicker}
        </p>
        <Heading className="text-xl font-semibold text-on-surface">{title}</Heading>
      </div>
      {href ? (
        <LocaleLink href={href} className="text-sm text-on-surface-variant hover:text-on-surface">
          {t("common.viewAll")}
        </LocaleLink>
      ) : null}
    </div>
  );
}

export function RankingTable({
  items,
  columns,
  showLegend = false,
}: {
  items: RadarCatalogItem[];
  columns: "home" | "homeTop5" | "repos" | "skills" | "models" | "generic";
  showLegend?: boolean;
}) {
  const { t, locale } = useI18n();

  if (!items.length) {
    return <p className="text-sm text-on-surface-variant">{t("common.empty")}</p>;
  }

  if (columns === "homeTop5") {
    return (
      <ol className="space-y-2">
        {items.map((item, index) => {
          const change =
            item.type === "skill" ? item.installs_growth_percentage : item.stars_growth_percentage;
          return (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5"
            >
              <span className="w-5 shrink-0 font-mono text-xs text-on-surface-variant">{index + 1}</span>
              <div className="min-w-0 flex-1">
                {item.slug ? (
                  <LocaleLink
                    href={itemPath(item.type, item.slug)}
                    className="block truncate font-medium text-on-surface hover:text-signal"
                  >
                    {item.name}
                  </LocaleLink>
                ) : (
                  <p className="truncate text-on-surface">{item.name}</p>
                )}
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">
                  {t(typeMessageKey(item.type))}
                  <span className="ml-2 font-mono normal-case tracking-normal text-success">
                    {formatPct(change)}
                  </span>
                </p>
              </div>
              <TrustedRadarMark
                item={item}
                size="xs"
              />
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-outline-variant">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider text-on-surface-variant">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">{t("table.name")}</th>
              {columns === "home" ? <th className="px-4 py-3 font-medium">{t("table.type")}</th> : null}
              {columns === "repos" || columns === "home" ? (
                <th className="px-4 py-3 font-medium">{t("table.stars")}</th>
              ) : null}
              {columns === "skills" ? <th className="px-4 py-3 font-medium">{t("table.installs")}</th> : null}
              {columns === "models" ? (
                <>
                  <th className="px-4 py-3 font-medium">{t("table.provider")}</th>
                  <th className="px-4 py-3 font-medium">{t("table.input")}</th>
                  <th className="px-4 py-3 font-medium">{t("table.output")}</th>
                  <th className="px-4 py-3 font-medium">{t("table.context")}</th>
                </>
              ) : null}
              <th className="px-4 py-3 font-medium">+24h</th>
              <th className="px-4 py-3 font-medium">{t("table.trend")}</th>
              <th className="px-4 py-3 font-medium">{t("table.radar")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const displayScore = displayRadarScore(item);
              const showBand = canShowAuthoritativeBand(item);
              const level = showBand
                ? radarLevelFrom(displayScore, item.radar_priority)
                : radarLevelFrom(null, item.radar_priority);
              const trend = trendFromScore(item.trend_score);
              const trendKey = trendMessageKey(trend);
              return (
                <tr
                  key={item.id}
                  className={cn(
                    "border-t border-outline-variant/60 hover:bg-surface-container-low",
                    level === "breakout" && "bg-beam/[0.12] hover:bg-beam/[0.16]",
                    level === "must_try" && "bg-signal/[0.06]",
                  )}
                >
                  <td className="px-4 py-3 font-mono text-on-surface-variant">{index + 1}</td>
                  <td className="px-4 py-3">
                    <div className={columns === "models" ? "flex items-center gap-2" : undefined}>
                      {columns === "models" ? (
                        <ProviderMark provider={item.provider} name={item.name} />
                      ) : null}
                      {item.slug ? (
                        <LocaleLink href={itemPath(item.type, item.slug)} className="font-medium text-on-surface hover:text-signal">
                          {item.name}
                        </LocaleLink>
                      ) : (
                        <span className="text-on-surface">{item.name}</span>
                      )}
                    </div>
                  </td>
                  {columns === "home" ? (
                    <td className="px-4 py-3 text-on-surface-variant">{t(typeMessageKey(item.type))}</td>
                  ) : null}
                  {columns === "repos" || columns === "home" ? (
                    <td className="px-4 py-3 font-mono text-on-surface-variant">{formatCompact(item.stars, locale)}</td>
                  ) : null}
                  {columns === "skills" ? (
                    <td className="px-4 py-3 font-mono text-on-surface-variant">{formatCompact(item.installs, locale)}</td>
                  ) : null}
                  {columns === "models" ? (
                    <>
                      <td className="px-4 py-3 text-on-surface-variant">{item.provider ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-on-surface-variant">
                        {item.price_input == null ? "—" : `$${Number(item.price_input).toFixed(2)}`}
                      </td>
                      <td className="px-4 py-3 font-mono text-on-surface-variant">
                        {item.price_output == null ? "—" : `$${Number(item.price_output).toFixed(2)}`}
                      </td>
                      <td className="px-4 py-3 font-mono text-on-surface-variant">
                        {item.context_length
                          ? item.context_length >= 1_000_000
                            ? `${item.context_length / 1_000_000}M`
                            : `${Math.round(item.context_length / 1000)}K`
                          : "—"}
                      </td>
                    </>
                  ) : null}
                  <td className="px-4 py-3 font-mono text-success">
                    {formatPct(
                      item.type === "skill"
                        ? item.installs_growth_percentage
                        : item.stars_growth_percentage,
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {trend && trendKey ? <TrendBadge status={trend} label={t(trendKey)} /> : <span className="text-on-surface-variant">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    {!showBand && displayScore == null && !item.radar_priority ? (
                      <span className="text-on-surface-variant">—</span>
                    ) : showBand ? (
                      <RadarLevelPopover
                        level={level}
                        label={t(radarMessageKey(item.radar_priority, displayScore))}
                      />
                    ) : (
                      <span className="text-xs text-on-surface-variant">{t("trust.analysisPending")}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showLegend ? <RadarLevelLegend /> : null}
    </div>
  );
}
