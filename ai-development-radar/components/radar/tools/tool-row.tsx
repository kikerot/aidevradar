"use client";

import { ItemLink } from "@/components/radar/item-link";
import { LocaleLink } from "@/components/radar/locale-link";
import {
  CategoryBadge,
  CheapestPaidText,
  FreeLimitText,
  PricingBadges,
  ToolRadarBadge,
  VerificationBadge,
} from "@/components/radar/tools/badges";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { radarLevelFrom } from "@/lib/radar/levels";
import { toolLogoUrl } from "@/lib/tools/logo";
import { itemPath } from "@/lib/site";
import { cn } from "@/lib/utils";

function Logo({ item }: { item: RadarCatalogItem }) {
  const src = toolLogoUrl(item.logo_url, item.official_domain);
  if (!src) return null;
  return (
    // Official-domain host only; next/image remotePatterns stay closed.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={28} height={28} className="size-7 rounded-md border border-white/10 object-contain" />
  );
}

export function ToolMobileCard({
  item,
  rank,
}: {
  item: RadarCatalogItem;
  rank: number;
}) {
  const { t } = useI18n();
  const level = radarLevelFrom(item.radar_score, item.radar_priority);
  const blurb = item.short_description || item.description;
  return (
    <article
      className={cn(
        "rounded-2xl border p-4",
        level === "breakout" && "border-beam/40 bg-beam/[0.12]",
        level === "must_try" && "border-signal/25 bg-white/[0.03]",
        level !== "breakout" && level !== "must_try" && "border-white/10",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Logo item={item} />
          <div className="min-w-0">
            <p className="font-mono text-xs text-zinc-500">#{rank}</p>
            <h3 className="mt-1 text-lg">
              <ItemLink name={item.name} type="tool" slug={item.slug} />
            </h3>
          </div>
        </div>
        <ToolRadarBadge item={item} />
      </div>
      {blurb ? <p className="mt-2 text-sm leading-relaxed text-zinc-400">{blurb}</p> : null}
      <div className="mt-3 space-y-2">
        <PricingBadges labels={item.pricing_labels} />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <CheapestPaidText item={item} />
          <VerificationBadge verifiedAt={item.pricing_verified_at} />
        </div>
        <p className="text-sm text-zinc-500">
          {t("tools.tableFree")}: <FreeLimitText item={item} />
        </p>
        <CategoryBadge category={item.category} />
      </div>
    </article>
  );
}

export function ToolHomeRow({
  item,
  rank,
}: {
  item: RadarCatalogItem;
  rank: number;
}) {
  const level = radarLevelFrom(item.radar_score, item.radar_priority);
  return (
    <article
      className={cn(
        "flex items-center gap-3 rounded-xl border p-3",
        level === "breakout" && "border-beam/40 bg-beam/[0.12]",
        level === "must_try" && "border-signal/25 bg-white/[0.03]",
        level !== "breakout" && level !== "must_try" && "border-white/10 bg-white/[0.02]",
      )}
    >
      <span className="w-5 shrink-0 font-mono text-xs text-zinc-500">{rank}</span>
      <Logo item={item} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-medium">
          <ItemLink name={item.name} type="tool" slug={item.slug} />
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <CategoryBadge category={item.category} />
          <PricingBadges labels={item.pricing_labels} />
        </div>
      </div>
      <ToolRadarBadge item={item} />
    </article>
  );
}

export function ToolDirectoryList({
  items,
  startRank = 1,
}: {
  items: RadarCatalogItem[];
  startRank?: number;
}) {
  const { t } = useI18n();
  if (!items.length) {
    return (
      <div>
        <p className="text-sm text-zinc-500">{t("tools.empty")}</p>
        <p className="mt-1 text-xs text-zinc-600">{t("tools.emptyHint")}</p>
      </div>
    );
  }

  return (
    <div>
      <ul className="grid gap-3 md:hidden">
        {items.map((item, index) => (
          <li key={item.id}>
            <ToolMobileCard item={item} rank={startRank + index} />
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-2xl border border-white/10 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">{t("table.name")}</th>
              <th className="px-4 py-3 font-medium">{t("tools.tablePricing")}</th>
              <th className="px-4 py-3 font-medium">{t("tools.tableFree")}</th>
              <th className="px-4 py-3 font-medium">{t("tools.tableVerified")}</th>
              <th className="px-4 py-3 font-medium">{t("tools.category")}</th>
              <th className="px-4 py-3 font-medium">{t("table.radar")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const level = radarLevelFrom(item.radar_score, item.radar_priority);
              return (
                <tr
                  key={item.id}
                  className={cn(
                    "border-t border-white/5 hover:bg-white/[0.03]",
                    level === "breakout" && "bg-beam/[0.12] hover:bg-beam/[0.16]",
                    level === "must_try" && "bg-signal/[0.06]",
                  )}
                >
                  <td className="px-4 py-3 font-mono text-zinc-500">{startRank + index}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Logo item={item} />
                      {item.slug ? (
                        <LocaleLink
                          href={itemPath("tool", item.slug)}
                          className="font-medium text-zinc-100 hover:text-signal"
                        >
                          {item.name}
                        </LocaleLink>
                      ) : (
                        <span className="text-zinc-100">{item.name}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-2">
                      <PricingBadges labels={item.pricing_labels} />
                      <CheapestPaidText item={item} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <FreeLimitText item={item} />
                  </td>
                  <td className="px-4 py-3">
                    <VerificationBadge verifiedAt={item.pricing_verified_at} />
                  </td>
                  <td className="px-4 py-3">
                    <CategoryBadge category={item.category} />
                  </td>
                  <td className="px-4 py-3">
                    <ToolRadarBadge item={item} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
