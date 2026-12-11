"use client";

import { JsonLd } from "@/components/radar/json-ld";
import { LocaleLink } from "@/components/radar/locale-link";
import { ScorePills } from "@/components/radar/score-pills";
import { CheapestPaidText, PricingBadges, VerificationBadge } from "@/components/radar/tools/badges";
import { ToolPricingSections } from "@/components/radar/tools/tool-pricing-sections";
import { ToolRelations } from "@/components/radar/tools/tool-relations";
import { useI18n } from "@/components/radar/language-provider";
import { typeMessageKey } from "@/lib/i18n";
import type {
  RadarCatalogItem,
  ToolEventRow,
  ToolPlanRow,
  ToolRelationRow,
  ToolSnapshotRow,
  ToolSourceRow,
} from "@/lib/radar/types";
import { getSiteUrl, itemUrl } from "@/lib/site";
import { toolLogoUrl } from "@/lib/tools/logo";
import {
  eventTypeMessageKey,
  formatBillingPeriod,
  formatToolDate,
  formatToolMoney,
} from "@/lib/tools/display";

export function ToolDetailView({
  item,
  plans,
  sources,
  snapshots,
  events,
  relations,
}: {
  item: RadarCatalogItem;
  plans: ToolPlanRow[];
  sources: ToolSourceRow[];
  snapshots: ToolSnapshotRow[];
  events: ToolEventRow[];
  relations: ToolRelationRow[];
}) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
  const logo = toolLogoUrl(item.logo_url, item.official_domain);
  const pickLocalized = (en?: string | null, es?: string | null) =>
    (locale === "es" ? es?.trim() || en?.trim() : en?.trim() || es?.trim()) || "";
  const summary =
    pickLocalized(item.ai_summary, item.ai_summary_es) ||
    (typeof item.short_description === "string" && item.short_description.trim() && item.short_description) ||
    (typeof item.description === "string" && item.description.trim() && item.description) ||
    t("entity.noAnalysis");
  const why =
    pickLocalized(item.why_it_matters, item.why_it_matters_es) || t("entity.whyFallback");
  const useCaseSource = locale === "es"
    ? (item.main_use_cases_es?.length ? item.main_use_cases_es : item.main_use_cases)
    : (item.main_use_cases?.length ? item.main_use_cases : item.main_use_cases_es);
  const useCases = (Array.isArray(useCaseSource) ? useCaseSource : []).flatMap((useCase) =>
    typeof useCase === "string" && useCase.trim() ? [useCase] : [],
  );
  const pageUrl = itemUrl("tool", item.slug!, locale);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("entity.homeCrumb"), item: locale === "en" ? `${site}/en` : site },
      {
        "@type": "ListItem",
        position: 2,
        name: t("types.tool"),
        item: `${site}${locale === "en" ? "/en" : ""}/tools`,
      },
      { "@type": "ListItem", position: 3, name: item.name, item: pageUrl },
    ],
  };
  const software: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: item.name,
    url: pageUrl,
    description: summary,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
  };
  if (item.cheapest_paid_price != null && item.cheapest_paid_currency) {
    software.offers = {
      "@type": "Offer",
      price: Number(item.cheapest_paid_price),
      priceCurrency: item.cheapest_paid_currency,
    };
  }

  return (
    <>
      <JsonLd data={breadcrumb} />
      <JsonLd data={software} />
      <section
        className="relative isolate h-[220px] w-full overflow-hidden border-b border-outline-variant bg-surface-container-high md:h-[320px] lg:h-[400px]"
        style={item.hero_image_url && item.hero_color ? { backgroundColor: item.hero_color } : undefined}
      >
        {item.hero_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.hero_image_url}
            alt=""
            className="relative z-10 h-full w-full object-contain"
            loading="eager"
          />
        ) : (
          <>
            <div
              className="absolute inset-0 bg-gradient-to-br from-surface-container-high via-surface-container-low to-primary/15"
              aria-hidden
            />
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="absolute inset-0 m-auto size-28 opacity-60" aria-hidden />
            ) : null}
          </>
        )}
      </section>

      <article className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex items-center gap-3">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt=""
              width={48}
              height={48}
              className="size-12 shrink-0 rounded-xl border border-outline-variant bg-surface object-contain p-1.5"
            />
          ) : null}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
              {t(typeMessageKey("tool"))}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-on-surface md:text-4xl">{item.name}</h1>
            {item.provider ? (
              <p className="mt-1 text-sm text-on-surface-variant">{t("entity.provider", { name: item.provider })}</p>
            ) : null}
          </div>
        </div>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        {item.url ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            {t("tools.official")}
          </a>
        ) : null}
        {item.github_url ? (
          <a href={item.github_url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            {t("tools.github")}
          </a>
        ) : null}
        {item.docs_url ? (
          <a href={item.docs_url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            {t("tools.docs")}
          </a>
        ) : null}
        {item.pricing_url ? (
          <a href={item.pricing_url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            {t("tools.pricingPage")}
          </a>
        ) : null}
        {item.changelog_url ? (
          <a href={item.changelog_url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            {t("tools.changelog")}
          </a>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
        <PricingBadges labels={item.pricing_labels} />
        <CheapestPaidText item={item} />
        <VerificationBadge verifiedAt={item.pricing_verified_at} />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <ScorePills
          trend={item.trend_score}
          value={item.developer_value_score}
          hype={item.hype_risk}
          radar={item.radar_score}
          priority={item.radar_priority}
        />
      </div>

      <ToolPricingSections item={item} plans={plans} sources={sources} />

      <section className="mt-10 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-on-surface">{t("entity.whatIs", { name: item.name })}</h2>
          <p className="mt-3 max-w-3xl text-on-surface-variant leading-relaxed">{summary}</p>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-on-surface">{t("entity.why")}</h2>
          <p className="mt-3 max-w-3xl text-on-surface-variant leading-relaxed">{why}</p>
        </div>
        {useCases.length ? (
          <div>
            <h2 className="text-lg font-semibold text-on-surface">{t("entity.useCases")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {useCases.map((useCase) => (
                <li key={useCase} className="rounded-full border border-outline-variant px-3 py-1 text-sm text-on-surface-variant">
                  {useCase}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-on-surface">{t("tools.history")}</h2>
        {snapshots.length ? (
          <ul className="mt-4 space-y-2 text-sm text-on-surface-variant">
            {snapshots.map((row) => {
              const money = formatToolMoney(row.price, row.currency, locale);
              const when = formatToolDate(row.captured_at, locale);
              return (
                <li key={row.id} className="flex flex-wrap justify-between gap-2 border-b border-outline-variant/60 py-2">
                  <span>
                    {when ?? t("tools.snapshotAt")} · {row.plan_slug}
                  </span>
                  <span className="font-mono text-on-surface">
                    {money ?? "—"}
                    {formatBillingPeriod(row.billing_period, locale)
                      ? ` ${formatBillingPeriod(row.billing_period, locale)}`
                      : ""}
                    {row.free_limit_value != null ? ` · ${row.free_limit_value}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-on-surface-variant">{t("tools.noHistory")}</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-on-surface">{t("tools.events")}</h2>
        {events.length ? (
          <ul className="mt-4 space-y-3">
            {events.map((event) => (
              <li key={event.id} className="rounded-2xl border border-outline-variant p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-signal">
                  {t(eventTypeMessageKey(event.event_type))}
                </p>
                <p className="mt-1 font-medium text-on-surface">{event.title ?? t(eventTypeMessageKey(event.event_type))}</p>
                {event.summary ? <p className="mt-2 text-sm text-on-surface-variant">{event.summary}</p> : null}
                {event.previous_value || event.new_value ? (
                  <p className="mt-2 font-mono text-sm text-on-surface-variant">
                    {event.previous_value ?? "—"} → {event.new_value ?? "—"}
                    {event.percentage_change != null ? ` (${Number(event.percentage_change)}%)` : ""}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-on-surface-variant">{formatToolDate(event.detected_at, locale)}</p>
                {event.source_url ? (
                  <a
                    href={event.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm text-signal hover:underline"
                  >
                    {t("tools.officialSource")}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-on-surface-variant">{t("tools.noEvents")}</p>
        )}
      </section>

      {item.github_url ? (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-on-surface">{t("tools.adoption")}</h2>
          <a
            href={item.github_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm text-signal hover:underline"
          >
            {t("tools.github")}
          </a>
        </section>
      ) : null}

      <ToolRelations relations={relations} />

      <p className="mt-10 text-sm">
        <LocaleLink href="/tools" className="text-on-surface-variant hover:text-on-surface">
          {t("types.tool")}
        </LocaleLink>
      </p>
    </article>
    </>
  );
}
