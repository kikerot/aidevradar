"use client";

import { ToolMobileCard } from "@/components/radar/tools/tool-row";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem } from "@/lib/radar/types";

export function FeaturedSignals({ items }: { items: RadarCatalogItem[] }) {
  const { t } = useI18n();
  if (!items.length) return null;
  return (
    <section className="mb-10" aria-labelledby="tools-featured">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{t("tools.featured")}</p>
      <h2 id="tools-featured" className="sr-only">
        {t("tools.featured")}
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.id}>
            <ToolMobileCard item={item} rank={index + 1} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OptionalToolStrip({
  title,
  items,
}: {
  title: string;
  items: RadarCatalogItem[];
}) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{title}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((item, index) => (
          <li key={item.id}>
            <ToolMobileCard item={item} rank={index + 1} />
          </li>
        ))}
      </ul>
    </section>
  );
}
