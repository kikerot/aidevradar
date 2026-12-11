"use client";

import { ExternalLink, Github, Tag } from "lucide-react";
import { LocaleLink } from "@/components/radar/locale-link";
import { JsonLd } from "@/components/radar/item-table";
import { MetricTrendChart } from "@/components/radar/metric-trend-chart";
import { SystemBadges } from "@/components/radar/system-badges";
import { skillCategoryLabel } from "@/lib/radar/skills";
import { TryModelCta } from "@/components/radar/try-model-cta";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem, RadarMetric, SkillProfile } from "@/lib/radar/types";
import type { FrontierModelNote } from "@/lib/radar/frontier-models";
import { recommendationMessageKey, typeMessageKey } from "@/lib/i18n";
import {
  formatCompact,
  formatContext,
  formatPct,
  formatUsd,
  getSiteUrl,
  itemPath,
  itemUrl,
  TYPE_SECTION,
  type RadarType,
} from "@/lib/site";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-outline-variant pt-2">
      <p className="font-mono text-mono-sm uppercase text-on-surface-variant">{label}</p>
      <p className="mt-1 font-mono text-mono-lg text-on-surface tabular-nums">{value}</p>
    </div>
  );
}

export function EntityView({
  type,
  item,
  metrics,
  alternatives,
  frontierNote,
  comparisons = [],
  comparisonSlug = null,
  skillProfile = null,
}: {
  type: RadarType;
  item: RadarCatalogItem;
  metrics: RadarMetric[];
  alternatives: RadarCatalogItem[];
  frontierNote?: FrontierModelNote | null;
  comparisons?: RadarCatalogItem[];
  comparisonSlug?: string | null;
  skillProfile?: SkillProfile | null;
}) {
  const { t, locale } = useI18n();
  const isSkill = type === "skill";
  const localizedSummaryEs = skillProfile?.ai_summary_es || item.ai_summary_es;
  const localizedWhyEs = skillProfile?.why_it_matters_es || item.why_it_matters_es;
  const localizedUseCasesEs = skillProfile?.main_use_cases_es || item.main_use_cases_es;
  const useCases = ((isSkill && locale === "es" && localizedUseCasesEs?.length
    ? localizedUseCasesEs
    : item.main_use_cases) ?? []).flatMap((useCase) =>
    typeof useCase === "string" && useCase.trim() ? [useCase] : [],
  );
  const repoUrl = isSkill && item.install_url && /^https?:\/\//.test(item.install_url) ? item.install_url : null;
  const summary =
    (isSkill && locale === "es" && localizedSummaryEs?.trim() && localizedSummaryEs) ||
    (typeof item.ai_summary === "string" && item.ai_summary.trim() && item.ai_summary) ||
    (typeof item.description === "string" && item.description.trim() && item.description) ||
    t("entity.noAnalysis");
  const why =
    (isSkill && locale === "es" && localizedWhyEs?.trim() && localizedWhyEs) ||
    (typeof item.why_it_matters === "string" && item.why_it_matters.trim()
      ? item.why_it_matters
      : null);
  const categoryLabel = isSkill ? skillCategoryLabel(item.category, locale) : item.category;
  const displayName = item.name.replace(/^[^:]+:\s*/, "").replace(/\s*\(batch\)$/i, "");
  const site = getSiteUrl();
  const recKey = recommendationMessageKey(item.recommendation);
  const section = TYPE_SECTION[type];
  const updated = item.content_updated_at
    ? new Date(item.content_updated_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("entity.homeCrumb"), item: locale === "en" ? `${site}/en` : site },
      {
        "@type": "ListItem",
        position: 2,
        name: t(typeMessageKey(type)),
        item: `${site}${locale === "en" ? "/en" : ""}/${section}`,
      },
      { "@type": "ListItem", position: 3, name: item.name, item: itemUrl(type, item.slug!, locale) },
    ],
  };
  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: item.seo_title ?? item.name,
    description: item.seo_description ?? summary,
    inLanguage: locale === "en" ? "en" : "es",
    url: itemUrl(type, item.slug!, locale),
    mainEntityOfPage: itemUrl(type, item.slug!, locale),
    datePublished: item.first_seen ?? item.content_updated_at ?? undefined,
    dateModified: item.content_updated_at ?? item.first_seen ?? undefined,
    author: { "@type": "Organization", name: "AI Development Radar", url: site },
    publisher: {
      "@type": "Organization",
      name: "AI Development Radar",
      url: site,
      logo: { "@type": "ImageObject", url: `${site}/icon.png` },
    },
  };

  const capabilities = [
    [t("entity.reasoning"), item.supports_reasoning],
    [t("entity.tools"), item.supports_tools],
    [t("entity.structured"), item.supports_structured_outputs],
    [t("entity.free"), item.is_free],
  ];

  return (
    <article className="mx-auto max-w-[1440px] px-4 py-8 md:px-page-margin">
      <JsonLd data={breadcrumb} />
      {item.seo_indexable ? <JsonLd data={article} /> : null}

      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
        <LocaleLink
          href={`/${section}`}
          className="inline-flex items-center gap-1.5 font-sans text-label-md text-on-surface-variant hover:text-primary"
        >
          <span aria-hidden>←</span>
          {locale === "en" ? "Back to archive" : "Volver al archivo"}
        </LocaleLink>
        <span className="font-mono text-mono-sm text-on-surface-variant">{t(typeMessageKey(type))}</span>
      </div>

      <div className="mt-gutter-xl grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg lg:col-span-7">
          <header className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-sm text-on-surface-variant">
              <span className="uppercase text-primary">{t(typeMessageKey(type))}</span>
              {item.provider ? (
                <>
                  <span aria-hidden className="text-outline">
                    ·
                  </span>
                  <span>{item.provider}</span>
                </>
              ) : null}
              {isSkill && categoryLabel ? (
                <>
                  <span aria-hidden className="text-outline">
                    ·
                  </span>
                  <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-primary">
                    {categoryLabel}
                  </span>
                </>
              ) : null}
              {updated ? (
                <>
                  <span aria-hidden className="text-outline">
                    ·
                  </span>
                  <time dateTime={item.content_updated_at ?? undefined}>
                    {locale === "en" ? "Updated" : "Actualizado"} {updated}
                  </time>
                </>
              ) : null}
            </div>
            <h1 className="text-balance font-display text-display-lg-mobile text-on-surface md:text-display-lg">
              {displayName}
            </h1>
            {type === "llm" ? <TryModelCta url={item.url} /> : null}
            {isSkill ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded bg-primary px-3 py-1.5 font-sans text-label-md text-on-primary transition-colors hover:bg-on-primary-container"
                  >
                    <Github className="size-4" aria-hidden />
                    {locale === "en" ? "View repository" : "Ver repositorio"}
                  </a>
                ) : null}
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface-variant transition-colors hover:text-primary"
                  >
                    {locale === "en" ? "Open on skills.sh" : "Abrir en skills.sh"}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                ) : null}
              </div>
            ) : null}
          </header>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {isSkill
                ? locale === "en"
                  ? "What it does"
                  : "Qué hace"
                : locale === "en"
                  ? "What changed"
                  : "Qué cambió"}
            </h2>
            <p className="max-w-prose text-pretty font-sans text-body-lg text-on-surface">{summary}</p>
          </section>

          {why ? (
            <section className="flex flex-col gap-gutter-xs">
              <h2 className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Why it matters" : "Por qué importa"}
              </h2>
              <p className="max-w-prose text-pretty font-sans text-body-lg text-on-surface-variant">{why}</p>
            </section>
          ) : null}

          {useCases.length ? (
            <section className="flex flex-col gap-gutter-xs">
              <h2 className="font-mono text-mono-sm uppercase text-primary">
                {isSkill
                  ? locale === "en"
                    ? "What it includes"
                    : "Qué incluye"
                  : locale === "en"
                    ? "When to test it"
                    : "Cuándo probarlo"}
              </h2>
              <ul className="flex flex-col gap-2">
                {useCases.map((useCase) => (
                  <li key={useCase} className="flex gap-2 font-sans text-body-md text-on-surface-variant">
                    <span className="text-primary" aria-hidden>
                      +
                    </span>
                    <span>{useCase}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {frontierNote ? (
            <section className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-lg">
              <span className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Editorial note" : "Nota editorial"}
              </span>
              <p className="max-w-prose text-pretty font-sans text-body-md text-on-surface-variant">
                {frontierNote.pitch}
              </p>
              <div className="flex flex-wrap gap-2">
                {frontierNote.bestFor.map((tag) => (
                  <span key={tag} className="rounded border border-outline-variant px-2 py-0.5 font-mono text-mono-sm text-on-surface-variant">
                    {tag}
                  </span>
                ))}
              </div>
              {comparisonSlug ? (
                <LocaleLink
                  href={`/compare/${comparisonSlug}`}
                  className="font-sans text-label-md text-primary hover:text-on-primary-container"
                >
                  {locale === "en" ? "Read the full comparison →" : "Leer la comparativa completa →"}
                </LocaleLink>
              ) : null}
            </section>
          ) : null}

          {alternatives.length ? (
            <section className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">{t("entity.alternatives")}</h2>
              <ul className="divide-y divide-outline-variant border-y border-outline-variant">
                {alternatives.map((alt) => (
                  <li key={alt.id} className="flex items-center justify-between gap-4 py-3">
                    <LocaleLink
                      href={itemPath(alt.type, alt.slug!)}
                      className="font-sans text-title-sm text-on-surface hover:text-primary"
                    >
                      {alt.name}
                    </LocaleLink>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {alt.radar_score == null ? "—" : Math.round(Number(alt.radar_score))} pts
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-gutter-lg lg:col-span-5 lg:border-l lg:border-outline-variant lg:pl-gutter-xl">
          <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {locale === "en" ? "Observed data" : "Datos observados"}
            </h2>
            <div className="mt-gutter-md grid grid-cols-2 gap-gutter-md">
              {type === "repo" ? (
                <>
                  <Metric label={t("entity.stars")} value={formatCompact(item.stars, locale)} />
                  <Metric label="+24h" value={formatCompact(item.stars_gained, locale)} />
                  <Metric label={t("entity.growth")} value={formatPct(item.stars_growth_percentage)} />
                  <Metric label={t("entity.language")} value={item.language ?? "—"} />
                </>
              ) : null}
              {type === "skill" ? (
                <>
                  <Metric label={t("entity.installs")} value={formatCompact(item.installs, locale)} />
                  <Metric label="+24h" value={formatCompact(item.installs_gained, locale)} />
                  <Metric label={t("entity.growth")} value={formatPct(item.installs_growth_percentage)} />
                  <Metric label={t("entity.install")} value={item.install_url ? "npx skills add" : "—"} />
                </>
              ) : null}
              {type === "llm" ? (
                <>
                  <Metric label={t("entity.weeklyRank")} value={item.weekly_rank ? `#${item.weekly_rank}` : "—"} />
                  <Metric label={t("entity.inputPerM")} value={formatUsd(item.price_input)} />
                  <Metric label={t("entity.outputPerM")} value={formatUsd(item.price_output)} />
                  <Metric label={t("entity.context")} value={formatContext(item.context_length)} />
                </>
              ) : null}
              {type === "mcp" ? (
                <>
                  <Metric label={t("table.stars")} value={formatCompact(item.stars, locale)} />
                  <Metric label={t("entity.version")} value={item.version ?? "—"} />
                  <Metric label={t("entity.remote")} value={item.is_remote ? t("entity.yes") : t("entity.no")} />
                  <Metric label={t("entity.recommendation")} value={recKey ? t(recKey) : (item.recommendation ?? "—")} />
                </>
              ) : null}
              {type === "tool" ? (
                <>
                  <Metric label={t("tools.tablePricing")} value={item.pricing_labels?.[0] ?? "—"} />
                  <Metric label={t("tools.tableFree")} value={item.free_available ? t("entity.yes") : t("entity.no")} />
                  <Metric label={t("table.radar")} value={item.radar_score == null ? "—" : String(Math.round(Number(item.radar_score)))} />
                  <Metric label={t("entity.recommendation")} value={recKey ? t(recKey) : (item.recommendation ?? "—")} />
                </>
              ) : null}
            </div>
          </section>

          {isSkill ? (
            <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Skill card" : "Ficha del skill"}
              </h2>
              <div className="mt-gutter-md flex flex-col gap-gutter-md">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">
                    {locale === "en" ? "What it is for" : "Para qué sirve"}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                    <Tag className="size-3.5" aria-hidden />
                    {categoryLabel ?? (locale === "en" ? "Agent skill" : "Skill para agentes")}
                  </span>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">
                    {locale === "en" ? "Compatible with" : "Compatible con"}
                  </p>
                  <SystemBadges
                    systems={skillProfile?.skill_systems}
                    className="mt-1.5"
                  />
                </div>
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-sans text-label-md text-primary hover:underline"
                  >
                    <Github className="size-4" aria-hidden />
                    {locale === "en" ? "Repository on GitHub" : "Repositorio en GitHub"}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                ) : null}
              </div>
            </section>
          ) : null}

          <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {locale === "en" ? "Radar reading" : "Lectura del radar"}
            </h2>
            <div className="mt-gutter-md grid grid-cols-2 gap-gutter-md">
              <Metric label={t("scores.radar")} value={item.radar_score == null ? "—" : String(Math.round(Number(item.radar_score)))} />
              <Metric label={t("scores.trend")} value={item.trend_score == null ? "—" : String(Math.round(Number(item.trend_score)))} />
              <Metric label={t("scores.value")} value={item.developer_value_score == null ? "—" : String(Math.round(Number(item.developer_value_score)))} />
              <Metric label={t("scores.hype")} value={item.hype_risk == null ? "—" : String(Math.round(Number(item.hype_risk)))} />
            </div>
            {item.radar_priority ? (
              <p className="mt-gutter-md border-t border-outline-variant pt-gutter-sm font-mono text-mono-sm text-on-surface-variant">
                {t(`radar.${item.radar_priority}` as never)}
              </p>
            ) : null}
          </section>

          {type === "llm" ? (
            <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">{t("entity.capabilities")}</h2>
              <ul className="mt-gutter-md grid grid-cols-2 gap-2">
                {capabilities.map(([label, ok]) => (
                  <li key={String(label)} className="flex items-center gap-2 font-mono text-mono-sm text-on-surface-variant">
                    <span className={ok ? "text-success" : "text-outline"}>{ok ? "✓" : "–"}</span>
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {metrics.length ? (
            <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">{t("entity.history")}</h2>
              {(() => {
                const points = metrics
                  .map((row) => ({
                    date: row.metric_date,
                    value: Number(
                      type === "llm"
                        ? row.price_input_per_million
                        : type === "skill"
                          ? row.installs
                          : row.stars,
                    ),
                  }))
                  .filter((point) => Number.isFinite(point.value) && point.value > 0);
                if (points.length < 2) return null;
                return (
                  <MetricTrendChart
                    points={points}
                    label={
                      type === "skill"
                        ? locale === "en"
                          ? "Installs"
                          : "Instalaciones"
                        : type === "llm"
                          ? locale === "en"
                            ? "Input price per 1M"
                            : "Precio de entrada / 1M"
                          : locale === "en"
                            ? "Stars"
                            : "Estrellas"
                    }
                    locale={locale}
                    formatValue={(value) =>
                      type === "llm" ? formatUsd(value) : formatCompact(value, locale)
                    }
                    className="mt-gutter-md"
                  />
                );
              })()}
              <ul className="mt-gutter-md space-y-1.5 font-mono text-mono-sm text-on-surface-variant">
                {metrics
                  .slice()
                  .reverse()
                  .slice(0, 5)
                  .map((row) => (
                    <li key={`log-${row.metric_date}`} className="flex justify-between border-b border-outline-variant pb-1.5">
                      <span>{row.metric_date}</span>
                      <span className="text-on-surface">
                        {type === "llm"
                          ? `${formatUsd(row.price_input_per_million)} / ${formatUsd(row.price_output_per_million)}`
                          : type === "skill"
                            ? formatCompact(row.installs, locale)
                            : formatCompact(row.stars, locale)}
                      </span>
                    </li>
                  ))}
              </ul>
            </section>
          ) : null}

          {comparisons.length ? (
            <section className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
              <h2 className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Compare with" : "Compáralo con"}
              </h2>
              <ul className="mt-gutter-md divide-y divide-outline-variant border-y border-outline-variant">
                {comparisons.map((other) => (
                  <li key={other.id} className="py-2.5">
                    <LocaleLink href={itemPath("llm", other.slug!)} className="font-sans text-body-sm text-on-surface hover:text-primary">
                      {other.name}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </article>
  );
}
