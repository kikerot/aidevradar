"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { JsonLd } from "@/components/radar/item-table";
import { TryModelCta } from "@/components/radar/try-model-cta";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem, RadarMetric } from "@/lib/radar/types";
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
}: {
  type: RadarType;
  item: RadarCatalogItem;
  metrics: RadarMetric[];
  alternatives: RadarCatalogItem[];
  frontierNote?: FrontierModelNote | null;
  comparisons?: RadarCatalogItem[];
  comparisonSlug?: string | null;
}) {
  const { t, locale } = useI18n();
  const useCases = (Array.isArray(item.main_use_cases) ? item.main_use_cases : []).flatMap((useCase) =>
    typeof useCase === "string" && useCase.trim() ? [useCase] : [],
  );
  const summary =
    (typeof item.ai_summary === "string" && item.ai_summary.trim() && item.ai_summary) ||
    (typeof item.description === "string" && item.description.trim() && item.description) ||
    t("entity.noAnalysis");
  const why =
    typeof item.why_it_matters === "string" && item.why_it_matters.trim()
      ? item.why_it_matters
      : null;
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

  const maxMetric = Math.max(
    ...metrics.map((row) => Number(row.stars ?? row.installs ?? row.price_input_per_million ?? 0)),
    1,
  );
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
          </header>

          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-mono text-mono-sm uppercase text-primary">
              {locale === "en" ? "What changed" : "Qué cambió"}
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
                {locale === "en" ? "When to test it" : "Cuándo probarlo"}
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
              {metrics.length >= 3 ? (
                <div className="mt-gutter-md flex h-24 items-end gap-1">
                  {metrics.map((row) => {
                    const value = Number(row.stars ?? row.installs ?? row.price_input_per_million ?? 0);
                    const height = Math.max(6, Math.min(100, Math.round((value / maxMetric) * 100)));
                    return (
                      <div
                        key={row.metric_date}
                        title={`${row.metric_date}: ${value}`}
                        className="flex-1 rounded-sm bg-primary/70"
                        style={{ height: `${height}%` }}
                      />
                    );
                  })}
                </div>
              ) : null}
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
