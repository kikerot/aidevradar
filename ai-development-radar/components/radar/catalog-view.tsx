"use client";

import { JsonLd, RankingTable, SectionTitle } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { getSiteUrl, itemUrl } from "@/lib/site";

export function CatalogView({
  items,
  columns,
  kickerKey,
  titleKey,
  titleValues,
  jsonLdNameKey,
}: {
  items: RadarCatalogItem[];
  columns: "home" | "repos" | "skills" | "models" | "generic";
  kickerKey: string;
  titleKey: string;
  titleValues?: Record<string, string | number>;
  jsonLdNameKey?: string;
}) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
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

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <SectionTitle kicker={t(kickerKey)} title={t(titleKey, titleValues)} as="h1" />
      <RankingTable items={items} columns={columns} showLegend />
    </main>
  );
}
