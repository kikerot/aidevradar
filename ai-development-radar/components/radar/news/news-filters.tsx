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
    <ul className="flex flex-wrap gap-2">
      <li>
        <LocaleLink
          href="/news"
          className={cn(
            "rounded-sm border px-2.5 py-1 text-xs uppercase tracking-wider",
            !query.category
              ? "border-signal/50 text-zinc-50"
              : "border-white/10 text-zinc-400 hover:text-zinc-200",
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
                "rounded-sm border px-2.5 py-1 text-xs uppercase tracking-wider",
                active
                  ? "border-signal/50 text-zinc-50"
                  : "border-white/10 text-zinc-400 hover:text-zinc-200",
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
