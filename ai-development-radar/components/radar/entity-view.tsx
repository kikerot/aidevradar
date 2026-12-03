"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { ScorePills } from "@/components/radar/score-pills";
import { JsonLd } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem, RadarMetric } from "@/lib/radar/types";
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
import { TryModelCta } from "@/components/radar/try-model-cta";
import { recommendationMessageKey, typeMessageKey } from "@/lib/i18n";
import type { FrontierModelNote } from "@/lib/radar/frontier-models";

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-[11px] uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-xl text-zinc-50">{value}</p>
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
      : t("entity.whyFallback");
  const site = getSiteUrl();
  const recKey = recommendationMessageKey(item.recommendation);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("entity.homeCrumb"), item: locale === "en" ? `${site}/en` : site },
      {
        "@type": "ListItem",
        position: 2,
        name: t(typeMessageKey(type)),
        item: `${site}${locale === "en" ? "/en" : ""}/${TYPE_SECTION[type]}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: item.name,
        item: itemUrl(type, item.slug!, locale),
      },
    ],
  };
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: item.seo_title ?? item.name,
    description: item.seo_description ?? summary,
    inLanguage: locale === "en" ? "en" : "es",
    url: itemUrl(type, item.slug!, locale),
    mainEntityOfPage: itemUrl(type, item.slug!, locale),
    datePublished: item.first_seen ?? item.content_updated_at ?? undefined,
    dateModified: item.content_updated_at ?? item.first_seen ?? undefined,
    author: { "@type": "Organization", name: "AI Dev Radar", url: site },
    publisher: {
      "@type": "Organization",
      name: "AI Dev Radar",
      url: site,
      logo: { "@type": "ImageObject", url: `${site}/icon.png` },
    },
  };

  const maxMetric = Math.max(
    ...metrics.map((row) => Number(row.stars ?? row.installs ?? 0)),
    1,
  );

  return (
    <article className="mx-auto max-w-6xl px-5 py-10">
      <JsonLd data={jsonLd} />
      {item.seo_indexable ? <JsonLd data={articleJsonLd} /> : null}
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
        {t(typeMessageKey(type))}
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-zinc-50">{item.name}</h1>
      {item.provider ? (
        <p className="mt-2 text-zinc-400">{t("entity.provider", { name: item.provider })}</p>
      ) : null}
      {item.content_updated_at ? (
        <p className="mt-1 text-xs text-zinc-500">
          {locale === "en" ? "Last updated" : "Actualizado"}:{" "}
          <time dateTime={item.content_updated_at}>
            {new Date(item.content_updated_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
              dateStyle: "long",
            })}
          </time>
        </p>
      ) : null}
      {type === "llm" ? (
        <TryModelCta url={item.url} />
      ) : item.url ? (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm text-signal hover:underline"
        >
          {item.url}
        </a>
      ) : null}

      <div className="mt-8">
        <ScorePills
          trend={item.trend_score}
          value={item.developer_value_score}
          hype={item.hype_risk}
          radar={item.radar_score}
          priority={item.radar_priority}
          item={item}
        />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {type === "repo" ? (
          <>
            <MetricCard label={t("entity.stars")} value={formatCompact(item.stars, locale)} />
            <MetricCard label="+24h" value={formatCompact(item.stars_gained, locale)} />
            <MetricCard label={t("entity.growth")} value={formatPct(item.stars_growth_percentage)} />
            <MetricCard label={t("entity.language")} value={item.language ?? "—"} />
          </>
        ) : null}
        {type === "skill" ? (
          <>
            <MetricCard label={t("entity.installs")} value={formatCompact(item.installs, locale)} />
            <MetricCard label="+24h" value={formatCompact(item.installs_gained, locale)} />
            <MetricCard label={t("entity.growth")} value={formatPct(item.installs_growth_percentage)} />
            <MetricCard label={t("entity.install")} value={item.install_url ? "npx skills add" : "—"} />
          </>
        ) : null}
        {type === "llm" ? (
          <>
            <MetricCard label={t("entity.weeklyRank")} value={item.weekly_rank ? `#${item.weekly_rank}` : "—"} />
            <MetricCard label={t("entity.inputPerM")} value={formatUsd(item.price_input)} />
            <MetricCard label={t("entity.outputPerM")} value={formatUsd(item.price_output)} />
            <MetricCard label={t("entity.context")} value={formatContext(item.context_length)} />
          </>
        ) : null}
        {type === "mcp" ? (
          <>
            <MetricCard label={t("table.stars")} value={formatCompact(item.stars, locale)} />
            <MetricCard label={t("entity.version")} value={item.version ?? "—"} />
            <MetricCard label={t("entity.remote")} value={item.is_remote ? t("entity.yes") : t("entity.no")} />
            <MetricCard
              label={t("entity.recommendation")}
              value={recKey ? t(recKey) : (item.recommendation ?? "—")}
            />
          </>
        ) : null}
      </div>

      {type === "llm" ? (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-zinc-50">{t("entity.capabilities")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {[
              [t("entity.reasoning"), item.supports_reasoning],
              [t("entity.tools"), item.supports_tools],
              [t("entity.structured"), item.supports_structured_outputs],
              [t("entity.free"), item.is_free],
            ].map(([label, ok]) => (
              <li
                key={String(label)}
                className={`rounded-full border px-3 py-1 ${ok ? "border-emerald-400/30 text-emerald-300" : "border-white/10 text-zinc-500"}`}
              >
                {ok ? "✓" : "–"} {label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="mt-10 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">{t("entity.whatIs", { name: item.name })}</h2>
          <p className="mt-3 max-w-3xl text-zinc-300 leading-relaxed">{summary}</p>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">{t("entity.why")}</h2>
          <p className="mt-3 max-w-3xl text-zinc-300 leading-relaxed">{why}</p>
        </div>
        {useCases.length ? (
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">{t("entity.useCases")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {useCases.map((useCase) => (
                <li key={useCase} className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-300">
                  {useCase}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {frontierNote ? (
        <section className="mt-10 rounded-3xl border border-signal/20 bg-signal/[0.06] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
            {locale === "en" ? "Our take" : "Nuestra lectura"}
          </p>
          <h2 className="mt-2 text-lg font-semibold text-zinc-50">
            {locale === "en"
              ? `Why ${item.name.replace(" (batch)", "")} is on the frontier list`
              : `Por qué ${item.name.replace(" (batch)", "")} está en la lista frontier`}
          </h2>
          <p className="mt-3 max-w-3xl text-zinc-300 leading-relaxed">{frontierNote.pitch}</p>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {locale === "en" ? "Best for" : "Mejor para"}
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {frontierNote.bestFor.map((tag) => (
                <li key={tag} className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-200">
                  {tag}
                </li>
              ))}
            </ul>
          </div>
          {comparisons.length ? (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {locale === "en" ? "Compare with" : "Compáralo con"}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {comparisons.map((other) => (
                  <li key={other.id}>
                    <LocaleLink
                      href={itemPath("llm", other.slug!)}
                      className="inline-block rounded-full border border-signal/30 px-3 py-1 text-sm text-signal hover:bg-signal/10"
                    >
                      {other.name.replace(" (batch)", "")}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {comparisonSlug ? (
            <LocaleLink
              href={`/compare/${comparisonSlug}`}
              className="mt-4 inline-block rounded-full bg-signal px-4 py-2 text-sm font-semibold text-ink hover:bg-signal/90"
            >
              {locale === "en" ? "Read the full comparison" : "Leer la comparativa completa"}
            </LocaleLink>
          ) : null}
        </section>
      ) : null}

      {metrics.length ? (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-zinc-50">{t("entity.history")}</h2>
          <div className="mt-4 flex h-32 items-end gap-1">
            {metrics.map((row) => {
              const value = Number(row.stars ?? row.installs ?? row.price_input_per_million ?? 0);
              const height = Math.max(8, Math.round((value / maxMetric) * 100));
              return (
                <div
                  key={row.metric_date}
                  title={`${row.metric_date}: ${value}`}
                  className="flex-1 rounded-t bg-signal/80"
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>
          <ul className="mt-6 space-y-2 text-sm text-zinc-400">
            {metrics.slice().reverse().map((row) => (
              <li key={`log-${row.metric_date}`} className="flex justify-between border-b border-white/5 py-2">
                <span>{row.metric_date}</span>
                <span className="font-mono text-zinc-200">
                  {type === "llm"
                    ? `${formatUsd(row.price_input_per_million)} / ${formatUsd(row.price_output_per_million)}`
                    : type === "skill"
                      ? t("entity.installsUnit", { value: formatCompact(row.installs, locale) })
                      : t("entity.starsUnit", { value: formatCompact(row.stars, locale) })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {alternatives.length ? (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-zinc-50">{t("entity.alternatives")}</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {alternatives.map((alt) => (
              <li key={alt.id} className="rounded-2xl border border-white/10 p-4">
                <LocaleLink href={itemPath(alt.type, alt.slug!)} className="font-medium text-zinc-100 hover:text-signal">
                  {alt.name}
                </LocaleLink>
                <p className="mt-2 text-sm text-zinc-500">
                  Radar {alt.radar_score == null ? "—" : Math.round(Number(alt.radar_score))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
