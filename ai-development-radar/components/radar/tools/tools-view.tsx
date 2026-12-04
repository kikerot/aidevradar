"use client";

import { JsonLd } from "@/components/radar/json-ld";
import { RadarLevelLegend } from "@/components/radar/radar-level-legend";
import { SectionHeader } from "@/components/radar/section-header";
import { FeaturedSignals, OptionalToolStrip } from "@/components/radar/tools/featured-signals";
import { ToolDirectoryList } from "@/components/radar/tools/tool-row";
import { ToolsFilters } from "@/components/radar/tools/tools-filters";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem, ToolCategoryRow } from "@/lib/radar/types";
import { DIRECTORY_PAGE_SIZE, directoryHref, directoryImpliesNoindex, type DirectoryQuery } from "@/lib/tools/directory-query";
import { getSiteUrl, itemUrl } from "@/lib/site";

export function ToolsView({
  items,
  total,
  featured,
  bestFree,
  openSource,
  selfHosted,
  categories,
  query,
}: {
  items: RadarCatalogItem[];
  total: number;
  featured: RadarCatalogItem[];
  bestFree: RadarCatalogItem[];
  openSource: RadarCatalogItem[];
  selfHosted: RadarCatalogItem[];
  categories: ToolCategoryRow[];
  query: DirectoryQuery;
}) {
  const { t, locale } = useI18n();
  const filtered = directoryImpliesNoindex(query);
  const site = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t("tools.title"),
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.slug ? itemUrl("tool", item.slug, locale) : site,
    })),
  };
  const pages = Math.max(1, Math.ceil(total / DIRECTORY_PAGE_SIZE));

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <JsonLd data={jsonLd} />
      <SectionHeader kicker={t("tools.kicker")} title={t("tools.title")} description={t("tools.lead")} as="h1" />
      <ToolsFilters query={query} categories={categories} filtered={filtered} />
      {!filtered && featured.length ? <FeaturedSignals items={featured} /> : null}
      <p className="mb-3 text-xs text-on-surface-variant">{t("tools.results", { n: total })}</p>
      <ToolDirectoryList items={items} startRank={(query.page - 1) * DIRECTORY_PAGE_SIZE + 1} />
      {pages > 1 ? (
        <nav className="mt-6 flex items-center justify-between text-sm" aria-label={t("tools.results", { n: total })}>
          {query.page > 1 ? (
            <LocaleLink href={directoryHref(query, { page: query.page - 1 })} className="text-on-surface-variant hover:text-on-surface">
              {t("tools.prevPage")}
            </LocaleLink>
          ) : (
            <span />
          )}
          {query.page < pages ? (
            <LocaleLink href={directoryHref(query, { page: query.page + 1 })} className="text-on-surface-variant hover:text-on-surface">
              {t("tools.nextPage")}
            </LocaleLink>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
      {!filtered ? (
        <>
          <OptionalToolStrip title={t("tools.bestFree")} items={bestFree} />
          <OptionalToolStrip title={t("tools.openSourceStrip")} items={openSource} />
          <OptionalToolStrip title={t("tools.selfHostedStrip")} items={selfHosted} />
        </>
      ) : null}
      <RadarLevelLegend />
    </main>
  );
}
