"use client";

import { useI18n } from "@/components/radar/language-provider";
import { LocaleLink } from "@/components/radar/locale-link";
import type { ToolCategoryRow } from "@/lib/radar/types";
import {
  DIRECTORY_PRICING,
  DIRECTORY_SORTS,
  DIRECTORY_STATUSES,
  directoryHref,
  type DirectoryQuery,
} from "@/lib/tools/directory-query";
import { radarMessageKey } from "@/lib/i18n";
import { withLocalePath } from "@/lib/i18n/routing";

const controlClass =
  "w-full rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 text-sm text-on-surface outline-none focus:border-signal/60";

const PRICING_LABEL: Record<(typeof DIRECTORY_PRICING)[number], string> = {
  free: "tools.free",
  free_with_limits: "tools.freeWithLimits",
  free_trial: "tools.freeTrial",
  paid: "tools.paidOnly",
  open_source: "tools.openSource",
  self_hosted: "tools.selfHosted",
  byok: "tools.byok",
};

const SORT_LABEL: Record<(typeof DIRECTORY_SORTS)[number], string> = {
  radar: "tools.sortRadar",
  trending: "tools.sortTrending",
  updated: "tools.sortUpdated",
  price: "tools.sortPrice",
  newest: "tools.sortNewest",
};

export function ToolsFilters({
  query,
  categories,
  filtered,
}: {
  query: DirectoryQuery;
  categories: ToolCategoryRow[];
  filtered: boolean;
}) {
  const { t, locale } = useI18n();

  return (
    <form
      method="get"
      action={withLocalePath("/tools", locale)}
      className="mb-8 rounded-2xl border border-outline-variant bg-surface-container-low p-4"
      aria-label={t("tools.filters")}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-q">
            {t("tools.search")}
          </label>
          <input id="tools-q" name="q" defaultValue={query.q ?? ""} className={controlClass} />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-category">
            {t("tools.category")}
          </label>
          <select id="tools-category" name="category" defaultValue={query.category ?? ""} className={controlClass}>
            <option value="">{t("tools.all")}</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {locale === "en" ? category.label_en : category.label_es}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-pricing">
            {t("tools.pricingFilter")}
          </label>
          <select id="tools-pricing" name="pricing" defaultValue={query.pricing ?? ""} className={controlClass}>
            <option value="">{t("tools.all")}</option>
            {DIRECTORY_PRICING.map((value) => (
              <option key={value} value={value}>
                {t(PRICING_LABEL[value])}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-status">
            {t("tools.status")}
          </label>
          <select id="tools-status" name="status" defaultValue={query.status ?? ""} className={controlClass}>
            <option value="">{t("tools.all")}</option>
            {DIRECTORY_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(radarMessageKey(value, null))}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-provider">
            {t("tools.provider")}
          </label>
          <input id="tools-provider" name="provider" defaultValue={query.provider ?? ""} className={controlClass} />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="tools-sort">
            {t("tools.sort")}
          </label>
          <select id="tools-sort" name="sort" defaultValue={query.sort} className={controlClass}>
            {DIRECTORY_SORTS.map((value) => (
              <option key={value} value={value}>
                {t(SORT_LABEL[value])}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="flex items-end gap-4 pb-1">
          <legend className="sr-only">{t("tools.filters")}</legend>
          <label className="inline-flex items-center gap-2 text-sm text-on-surface-variant">
            <input type="checkbox" name="open_source" value="1" defaultChecked={query.openSource} className="accent-signal" />
            {t("tools.openSource")}
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-on-surface-variant">
            <input type="checkbox" name="self_hosted" value="1" defaultChecked={query.selfHosted} className="accent-signal" />
            {t("tools.selfHosted")}
          </label>
        </fieldset>
        <div className="flex items-end gap-3">
          <button
            type="submit"
            className="rounded-full border border-signal/40 bg-signal/10 px-4 py-1.5 text-sm text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            {t("tools.apply")}
          </button>
          {filtered ? (
            <LocaleLink
              href={directoryHref({ ...query, category: null, pricing: null, status: null, openSource: false, selfHosted: false, provider: null, q: null, sort: "radar", page: 1 })}
              className="text-sm text-on-surface-variant hover:text-on-surface"
            >
              {t("tools.reset")}
            </LocaleLink>
          ) : null}
        </div>
      </div>
    </form>
  );
}
