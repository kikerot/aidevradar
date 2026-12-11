"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LocaleLink } from "@/components/radar/locale-link";
import { JsonLd } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import { displayRadarScore } from "@/lib/radar/trust/display-score";
import { skillCategoryLabel } from "@/lib/radar/skills";
import { ResourceLogo } from "@/components/radar/resources/resource-logo";
import { ResourceVoteButton } from "@/components/radar/resources/resource-vote-button";
import {
  resourcePricingBadgeClass,
  resourcePricingLabel,
  resourceTagLabel,
} from "@/lib/radar/resource-labels";
import type { DesignResource, RadarCatalogItem } from "@/lib/radar/types";
import { withLocalePath } from "@/lib/i18n/routing";
import { typeMessageKey } from "@/lib/i18n";
import { formatCompact, formatContext, formatPct, formatUsd, getSiteUrl, itemPath, itemUrl } from "@/lib/site";

function metricFor(item: RadarCatalogItem, locale: "es" | "en") {
  switch (item.type) {
    case "repo":
      return `${formatCompact(item.stars, locale)} stars · ${formatPct(item.stars_growth_percentage)}`;
    case "skill":
      return `${formatCompact(item.installs, locale)} installs · ${formatPct(item.installs_growth_percentage)}`;
    case "llm":
      return `${formatUsd(item.price_input)} /1M · ${formatContext(item.context_length)}`;
    case "mcp":
      return `${formatCompact(item.stars, locale)} stars · ${item.is_remote ? "remote" : "local"}`;
    case "tool":
      return item.pricing_labels?.[0] ?? item.free_plan_name ?? "—";
    case "video":
      return `${formatCompact(item.views, locale)} views${item.duration_seconds ? ` · ${Math.floor(item.duration_seconds / 60)}:${String(item.duration_seconds % 60).padStart(2, "0")}` : ""}`;
    default:
      return "—";
  }
}

function dateFor(item: RadarCatalogItem) {
  const raw = item.content_updated_at || item.first_seen || item.published_at;
  if (!raw) return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }).replace(".", "");
}

function scoreFor(item: RadarCatalogItem) {
  const value = displayRadarScore(item) ?? item.radar_score;
  return value == null ? null : Math.round(Number(value));
}

export function CatalogView({
  items,
  columns,
  kickerKey,
  titleKey,
  titleValues,
  jsonLdNameKey,
  resources,
  initialQuery,
  searchTerm,
}: {
  items: RadarCatalogItem[];
  columns: "home" | "repos" | "skills" | "models" | "generic";
  kickerKey: string;
  titleKey: string;
  titleValues?: Record<string, string | number>;
  jsonLdNameKey?: string;
  resources?: DesignResource[];
  initialQuery?: string;
  searchTerm?: string;
}) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery ?? "");

  // The list only holds one page of items, so filtering locally cannot find the
  // rest of the catalog. From two characters on we send the term to the server
  // (?q=) through the URL, which queries the whole archive.
  const searchBase =
    pathname === "/" || pathname === "/en" ? withLocalePath("/trending", locale) : pathname;

  useEffect(() => {
    const term = query.trim();
    if (term.length === 1) return;
    if (term === (searchTerm ?? "")) return;
    const handle = setTimeout(() => {
      const target = term.length >= 2 ? `${searchBase}?q=${encodeURIComponent(term)}` : searchBase;
      router.replace(target, { scroll: false });
    }, 400);
    return () => clearTimeout(handle);
  }, [query, searchTerm, searchBase, router]);
  const jsonLd = jsonLdNameKey
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: t(jsonLdNameKey),
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          url: item.slug ? itemUrl(item.type, item.slug, locale) : site,
        })),
      }
    : null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => {
      const signal =
        item.type === "skill" && locale === "es"
          ? item.ai_summary_es || item.why_it_matters_es || item.ai_summary || item.description || ""
          : item.ai_summary || item.why_it_matters || item.description || "";
      const category = item.type === "skill" ? skillCategoryLabel(item.category, locale) : item.category;
      return `${item.name} ${item.category ?? ""} ${category ?? ""} ${item.description ?? ""} ${item.external_id ?? ""} ${signal}`.toLowerCase().includes(term);
    });
  }, [items, query, locale]);

  const matchingResources = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term || !resources?.length) return [];
    return resources.filter((resource) => {
      const tagText = resource.tags.map((tag) => resourceTagLabel(tag, locale)).join(" ");
      return `${resource.name} ${resource.tagline_es ?? ""} ${resource.tagline_en ?? ""} ${resource.description_es ?? ""} ${resource.description_en ?? ""} ${tagText} ${resourcePricingLabel(resource.pricing, locale)}`
        .toLowerCase()
        .includes(term);
    });
  }, [resources, query, locale]);

  return (
    <main className="mx-auto flex max-w-[1440px] flex-col gap-gutter-xl px-4 py-gutter-xl md:px-page-margin">
      {jsonLd ? <JsonLd data={jsonLd} /> : null}

      <section className="flex flex-col gap-gutter-lg border-b border-outline-variant pb-gutter-lg">
        <div className="flex flex-wrap items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase text-primary">
              {searchTerm ? (locale === "en" ? "Search" : "Búsqueda") : t(kickerKey)}
            </span>
            <h1 className="max-w-3xl text-balance font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
              {searchTerm
                ? locale === "en"
                  ? `Results for “${searchTerm}”`
                  : `Resultados para «${searchTerm}»`
                : t(titleKey, titleValues)}
            </h1>
          </div>
          <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
            {locale === "en" ? `${filtered.length} results` : `${filtered.length} resultados`}
          </span>
        </div>

        {columns === "skills" ? (
          <p className="max-w-3xl font-sans text-body-md text-on-surface-variant">
            {locale === "en"
              ? "Daily review: we track installs, read each SKILL.md and summarize what it does, what it is for, and which agents it supports."
              : "Revisión diaria: seguimos las instalaciones, leemos el SKILL.md y resumimos qué hace, para qué sirve y con qué agentes es compatible."}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative w-full md:w-80">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={locale === "en" ? "Search the archive..." : "Buscar en el archivo..."}
              aria-label={locale === "en" ? "Search archive" : "Buscar en el archivo"}
              className="w-full rounded border border-outline-variant bg-surface-container-low py-1.5 pl-3 pr-3 font-sans text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
            />
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {columns === "models"
              ? locale === "en"
                ? "Metric adapted: $/1M tokens · context"
                : "Métrica adaptada: $/1M tokens · contexto"
              : locale === "en"
                ? "Metric adapted by category"
                : "Métrica adaptada por categoría"}
          </span>
        </div>
      </section>

      {matchingResources.length ? (
        <section aria-labelledby="recursos-search-heading" className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
          <div className="mb-gutter-md flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <span className="font-mono text-mono-sm uppercase text-primary">
                {locale === "en" ? "Always at hand" : "Siempre a mano"}
              </span>
              <h2 id="recursos-search-heading" className="mt-1 font-sans text-title-md text-on-surface">
                {locale === "en" ? "Design resources matching your search" : "Recursos de diseño que coinciden con tu búsqueda"}
              </h2>
            </div>
            <LocaleLink href="/recursos" className="font-sans text-label-md text-primary hover:text-on-primary-container">
              {locale === "en" ? "View all resources →" : "Ver todos los recursos →"}
            </LocaleLink>
          </div>
          <ul className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
            {matchingResources.map((resource) => (
              <li key={resource.id}>
                <div className="group flex h-full flex-col gap-gutter-sm rounded border border-outline-variant bg-surface p-gutter-md transition-colors duration-state-change hover:border-outline">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ResourceLogo name={resource.name} logoUrl={resource.logo_url} />
                      <h3 className="font-sans text-title-sm text-on-surface">
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-colors duration-state-change hover:text-primary"
                        >
                          {resource.name}
                        </a>
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 font-mono text-mono-sm ${resourcePricingBadgeClass(resource.pricing)}`}
                    >
                      {resourcePricingLabel(resource.pricing, locale)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-pretty font-sans text-body-sm text-on-surface-variant">
                    {locale === "en"
                      ? resource.tagline_en || resource.tagline_es
                      : resource.tagline_es || resource.tagline_en}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <ResourceVoteButton slug={resource.slug} initialVotes={resource.votes} />
                    {resource.tags.length ? (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {resource.tags.map((tag) => (
                          <span key={tag} className="rounded bg-surface-container-high px-2 py-0.5 font-mono text-mono-sm text-on-surface-variant">
                            {resourceTagLabel(tag, locale)}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label={locale === "en" ? "Dense signal list" : "Listado denso de señales"}>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant">
                <th scope="col" className="py-3 pr-4 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {t("table.name")}
                </th>
                <th scope="col" className="px-4 py-3 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {t("table.type")}
                </th>
                <th scope="col" className="px-4 py-3 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {locale === "en" ? "Main signal" : "Señal principal"}
                </th>
                <th scope="col" className="px-4 py-3 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {locale === "en" ? "Adapted metric" : "Métrica adaptada"}
                </th>
                <th scope="col" className="px-4 py-3 font-mono text-mono-sm font-normal uppercase text-on-surface-variant">
                  {locale === "en" ? "Date" : "Fecha"}
                </th>
                <th scope="col" className="py-3 pl-4 text-right font-mono text-mono-sm font-normal uppercase text-primary">
                  {t("table.radar")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.map((item) => {
                const signal =
                  item.type === "skill" && locale === "es"
                    ? item.ai_summary_es || item.why_it_matters_es || item.ai_summary || item.description || "—"
                    : item.ai_summary || item.why_it_matters || item.description || "—";
                const category = item.type === "skill" ? skillCategoryLabel(item.category, locale) : item.category;
                const value = scoreFor(item);
                return (
                  <tr key={item.id} className="transition-colors duration-state-change hover:bg-surface-container-low">
                    <td className="py-3 pr-4 font-sans text-title-sm text-on-surface">
                      {item.slug ? (
                        <LocaleLink href={itemPath(item.type, item.slug)} className="hover:text-primary">
                          {item.name}
                        </LocaleLink>
                      ) : (
                        item.name
                      )}
                      {item.type === "skill" && category ? (
                        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                          {category}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {t(typeMessageKey(item.type))}
                    </td>
                    <td className="max-w-[44ch] px-4 py-3">
                      <span className="line-clamp-1 font-sans text-body-sm text-on-surface-variant">{signal}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {metricFor(item, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {dateFor(item)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-mono-md text-primary tabular-nums">
                      {value ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filtered.length ? (
          <p className="py-8 text-center font-sans text-body-sm text-on-surface-variant">
            {locale === "en" ? "No results for that filter." : "No hay resultados para ese filtro."}
          </p>
        ) : null}
      </section>
    </main>
  );
}
