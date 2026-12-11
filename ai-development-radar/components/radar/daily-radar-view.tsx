"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { RadarBreadcrumbs } from "@/components/radar/radar-breadcrumbs";
import { RadarHeader } from "@/components/radar/radar-header";
import { RadarDailySummary } from "@/components/radar/radar-daily-summary";
import { WorthTrying } from "@/components/radar/worth-trying";
import { SectionHeader } from "@/components/radar/section-header";
import { RepositoryRadarTable } from "@/components/radar/repository-radar-table";
import { RepositoryRadarCard } from "@/components/radar/repository-radar-card";
import { SkillRadarCard } from "@/components/radar/skill-radar-card";
import { McpRadarCard } from "@/components/radar/mcp-radar-card";
import { ModelRadarCard } from "@/components/radar/model-radar-card";
import { PriceChangeCard } from "@/components/radar/price-change-card";
import { ToolDailyCard } from "@/components/radar/tools/tool-daily-card";
import { RadarNav } from "@/components/radar/radar-nav";
import { RadarLevelLegend } from "@/components/radar/radar-level-legend";
import { VideoSection } from "@/components/radar/videos/VideoSection";
import { toRadarVideo } from "@/lib/radar/video-map";
import { useI18n } from "@/components/radar/language-provider";
import { radarMessageKey } from "@/lib/i18n";
import type { DailyRadarEdition, RadarNeighbor, TrendStatus } from "@/lib/radar/types";
import { formatRadarDate, formatDelta } from "@/lib/radar/utils";
import { resolveDailySummary } from "@/lib/radar/compose-signal";
import { localizeEdition } from "@/lib/radar/localize";
import { formatCompact, formatContext, formatPct, formatUsd } from "@/lib/site";

function scoreText(value: number | null | undefined): string {
  return value == null ? "—" : String(Math.round(Number(value)));
}

export function DailyRadarView({
  edition: rawEdition,
  previous,
  next,
  canonicalUrl,
}: {
  edition: DailyRadarEdition;
  previous: RadarNeighbor | null;
  next: RadarNeighbor | null;
  canonicalUrl: string;
}) {
  const { t, locale } = useI18n();
  // Surface the English editorial variants on /en, falling back to Spanish.
  const edition = localizeEdition(rawEdition, locale);
  const dateLabel = formatRadarDate(edition.radar_date, locale);
  const badgeFor = (priority?: string | null, score?: number | null) =>
    t(radarMessageKey(priority, score));
  const trendLabel = (status?: TrendStatus | null) => {
    if (!status) return null;
    return t(`daily.${status}`);
  };

  return (
    <article className="mx-auto max-w-6xl px-5 py-10">
      <RadarBreadcrumbs
        homeLabel={t("daily.crumbHome")}
        radarLabel={t("daily.crumbRadar")}
        dateLabel={dateLabel}
      />
      <RadarHeader
        kicker={t("home.kicker")}
        title={t("home.h1")}
        dateLabel={dateLabel}
        lead={t("daily.lead")}
        counts={[
          { label: t("daily.countRepos"), value: edition.counts.repos },
          { label: t("daily.countSkills"), value: edition.counts.skills },
          { label: t("daily.countMcps"), value: edition.counts.mcps },
          { label: t("daily.countModels"), value: edition.counts.llms },
          { label: t("daily.countVideos"), value: edition.counts.videos },
          { label: t("daily.countTools"), value: edition.counts.tools },
        ]}
        copyUrl={canonicalUrl}
        copyLabel={t("daily.copy")}
        copiedLabel={t("daily.copied")}
      />
      <RadarDailySummary
        kicker={t("daily.signalKicker")}
        title={t("daily.signalTitle")}
        summary={resolveDailySummary(edition, locale, edition.daily_summary)}
        empty={t("daily.signalEmpty")}
      />
      {(edition.price_changes.length > 0 || edition.tools.some((tool) => tool.latest_change)) && (
        <p className="mt-4 text-sm text-on-surface-variant">
          <LocaleLink href="/changes" className="font-medium text-signal hover:underline">
            {t("daily.changesFeedLink")} →
          </LocaleLink>
        </p>
      )}
      <WorthTrying
        kicker={t("daily.worthKicker")}
        title={t("daily.worthTitle")}
        empty={t("daily.worthEmpty")}
        items={edition.try_this_week}
      />

      {edition.videos.length ? (
        <VideoSection
          kicker={t("daily.videosKicker")}
          title={t("daily.videosTitle")}
          items={edition.videos.map(toRadarVideo).filter((item): item is NonNullable<typeof item> => item != null)}
        />
      ) : null}

      {edition.repos.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.reposKicker")} title={t("daily.reposTitle")} />
          <div className="hidden md:block">
            <RepositoryRadarTable
              items={edition.repos}
              labels={{
                repository: t("daily.repository"),
                stars: t("table.stars"),
                plus24h: "+24h",
                plus7d: t("daily.plus7d"),
                growth: t("entity.growth"),
                trend: t("scores.trend"),
                value: t("daily.value"),
                radar: t("table.radar"),
              }}
              rowLabels={edition.repos.map((item) => ({
                badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                trendStatus: trendLabel(item.trend_status),
                stars: formatCompact(item.stars, locale),
                plus24h: formatDelta(item.stars_gained_24h, locale),
                plus7d: formatDelta(item.stars_gained_7d, locale),
                growth: formatPct(item.growth_percentage),
                trend: scoreText(item.trend_score),
                value: scoreText(item.developer_value),
              }))}
            />
          </div>
          <div className="space-y-3 md:hidden">
            {edition.repos.map((item, index) => (
              <RepositoryRadarCard
                key={item.id ?? item.name}
                item={item}
                rank={index + 1}
                labels={{
                  stars: t("table.stars"),
                  plus24h: "+24h",
                  plus7d: t("daily.plus7d"),
                  growth: t("entity.growth"),
                  trend: t("scores.trend"),
                  value: t("daily.value"),
                  radar: t("table.radar"),
                  why: t("daily.why"),
                  badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                  trendStatus: trendLabel(item.trend_status),
                  starsValue: formatCompact(item.stars, locale),
                  plus24hValue: formatDelta(item.stars_gained_24h, locale),
                  plus7dValue: formatDelta(item.stars_gained_7d, locale),
                  growthValue: formatPct(item.growth_percentage),
                  trendValue: scoreText(item.trend_score),
                  valueScore: scoreText(item.developer_value),
                }}
              />
            ))}
          </div>
          <RadarLevelLegend />
        </section>
      ) : null}

      {edition.skills.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.skillsKicker")} title={t("daily.skillsTitle")} />
          <div className="grid gap-3 lg:grid-cols-2">
            {edition.skills.map((item) => (
              <SkillRadarCard
                key={item.id ?? item.name}
                item={item}
                labels={{
                  badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                  installs: t("daily.installsToday", { value: formatCompact(item.installs, locale) }),
                  gained: formatDelta(item.installs_gained, locale),
                  growth: formatPct(item.growth_percentage),
                  value: `${t("daily.value")}: ${scoreText(item.developer_value)}`,
                  radarCaption: t(radarMessageKey(item.radar_priority ?? item.recommendation, item.radar_score)),
                  why: t("daily.why"),
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      {edition.mcps.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.mcpKicker")} title={t("daily.mcpTitle")} />
          <div className="grid gap-3 lg:grid-cols-1">
            {edition.mcps.map((item) => (
              <McpRadarCard
                key={item.id ?? item.name}
                item={item}
                labels={{
                  badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                  remote: item.is_remote === true ? t("daily.remote") : undefined,
                  local: item.is_remote === false ? t("daily.local") : undefined,
                  registry: item.package_registry ?? undefined,
                  openSource: item.is_open_source ? t("daily.openSource") : undefined,
                  credentials: item.requires_credentials ? t("daily.credentials") : undefined,
                  install:
                    item.install_difficulty === "easy"
                      ? t("daily.installEasy")
                      : item.install_difficulty === "medium"
                        ? t("daily.installMedium")
                        : item.install_difficulty === "advanced"
                          ? t("daily.installAdvanced")
                          : undefined,
                  trend: t("scores.trend"),
                  trendValue: scoreText(item.trend_score),
                  value: t("daily.value"),
                  valueScore: scoreText(item.developer_value),
                  hype: t("scores.hype"),
                  hypeValue: scoreText(item.hype_risk),
                  radarCaption: t(radarMessageKey(item.radar_priority ?? item.recommendation, item.radar_score)),
                  why: t("daily.why"),
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      {edition.llms.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.modelsKicker")} title={t("daily.modelsTitle")} />
          <div className="grid gap-3 lg:grid-cols-1">
            {edition.llms.map((item) => (
              <ModelRadarCard
                key={item.id ?? item.name}
                item={item}
                labels={{
                  badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                  input: t("entity.inputPerM"),
                  inputValue: formatUsd(item.price_input),
                  output: t("entity.outputPerM"),
                  outputValue: formatUsd(item.price_output),
                  context: t("entity.context"),
                  contextValue: formatContext(item.context_window),
                  rank: t("daily.rank"),
                  rankValue: item.weekly_rank ? `#${item.weekly_rank}` : "—",
                  pricing: t("daily.freePaid"),
                  pricingValue:
                    item.is_free === true ? t("daily.free") : item.is_free === false ? t("daily.paid") : t("daily.unknown"),
                  tools: t("entity.tools"),
                  reasoning: t("entity.reasoning"),
                  structured: t("entity.structured"),
                  radarCaption: t(radarMessageKey(item.radar_priority ?? item.recommendation, item.radar_score)),
                  why: t("daily.why"),
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      {edition.tools.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.toolsKicker")} title={t("daily.toolsTitle")} />
          <div className="grid gap-3 lg:grid-cols-1">
            {edition.tools.map((item) => (
              <ToolDailyCard
                key={item.id ?? item.slug ?? item.name}
                item={item}
                labels={{
                  badge: badgeFor(item.radar_priority ?? item.recommendation, item.radar_score),
                  radarCaption: t(radarMessageKey(item.radar_priority ?? item.recommendation, item.radar_score)),
                  why: t("daily.why"),
                  pricing: t("daily.toolPricing"),
                  latest: t("daily.toolLatest"),
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      {edition.price_changes.length ? (
        <section className="mt-12">
          <SectionHeader kicker={t("daily.pricesKicker")} title={t("daily.pricesTitle")} />
          <div className="grid gap-3 md:grid-cols-2">
            {edition.price_changes.map((item) => (
              <PriceChangeCard
                key={item.id ?? item.model}
                item={item}
                labels={{
                  input: t("pages.dropsInput"),
                  output: t("pages.dropsOutput"),
                  why: t("daily.why"),
                }}
              />
            ))}
          </div>
        </section>
      ) : null}

      <RadarNav
        previous={previous}
        next={next}
        previousLabel={t("daily.previous")}
        nextLabel={t("daily.next")}
        archiveLabel={t("daily.archive")}
        formatDate={(date) => formatRadarDate(date, locale)}
      />
    </article>
  );
}
