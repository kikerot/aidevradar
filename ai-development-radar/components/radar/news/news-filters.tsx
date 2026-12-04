"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { NewsCategoryRow } from "@/lib/radar/types";
import { newsDirectoryHref, type NewsDirectoryQuery } from "@/lib/news/filters";
import { cn } from "@/lib/utils";

export function NewsFilters({
  categories,
  query,
}: {
  categories: NewsCategoryRow[];
  query: NewsDirectoryQuery;
}) {
  const { t, locale } = useI18n();
  return (
    <ul className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por categoría">
      <li>
        <LocaleLink
          href="/news"
          className={cn(
            "inline-flex rounded border px-3 py-1.5 font-sans text-label-md transition-colors duration-state-change",
            !query.category
              ? "border-primary bg-primary-container text-on-primary-container"
              : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface",
          )}
        >
          {t("common.viewAll")}
        </LocaleLink>
      </li>
      {categories.map((cat) => {
        const label = locale === "en" ? cat.labelEn : cat.labelEs;
        const active = query.category === cat.slug;
        return (
          <li key={cat.slug}>
            <LocaleLink
              href={newsDirectoryHref(query, { category: cat.slug, page: 1 })}
              className={cn(
                "inline-flex rounded border px-3 py-1.5 font-sans text-label-md transition-colors duration-state-change",
                active
                  ? "border-primary bg-primary-container text-on-primary-container"
                  : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface",
              )}
            >
              {label}
            </LocaleLink>
          </li>
        );
      })}
    </ul>
  );
}
