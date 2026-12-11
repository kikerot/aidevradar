"use client";

import { AlertTriangle, CheckCircle2, CircleDashed, Clock, Unplug } from "lucide-react";
import { RadarLevelPopover } from "@/components/radar/radar-level-popover";
import { useI18n } from "@/components/radar/language-provider";
import { radarLevelFrom } from "@/lib/radar/levels";
import { dailyToolKindMessageKey, radarMessageKey } from "@/lib/i18n";
import type { RadarCatalogItem } from "@/lib/radar/types";
import type { PricingLabel } from "@/lib/tools/constants";
import type { VerificationStatus } from "@/lib/tools/constants";
import {
  formatBillingPeriod,
  formatToolMoney,
  listingPricingLabels,
  pricingLabelMessageKey,
  verificationHintKey,
  verificationMessageKey,
} from "@/lib/tools/display";
import { verificationStatus } from "@/lib/tools/verification";
import { cn } from "@/lib/utils";

const VERIFY_ICON = {
  VERIFIED: CheckCircle2,
  RECENTLY_VERIFIED: Clock,
  STALE: AlertTriangle,
  UNVERIFIED: CircleDashed,
  SOURCE_UNAVAILABLE: Unplug,
} as const;

export function PricingBadges({ labels }: { labels: readonly string[] | null | undefined }) {
  const { t } = useI18n();
  const unique = listingPricingLabels(labels);
  if (!unique.length) {
    return (
      <span className="rounded-full border border-outline-variant px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-on-surface-variant">
        {t("tools.unknownPricing")}
      </span>
    );
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {unique.map((label) => (
        <li
          key={label}
          className="rounded-full border border-outline-variant px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-on-surface-variant"
        >
          {t(pricingLabelMessageKey(label))}
        </li>
      ))}
    </ul>
  );
}

export function VerificationBadge({
  verifiedAt,
  lastCheckFailed,
}: {
  verifiedAt?: string | null;
  lastCheckFailed?: boolean | null;
}) {
  const { t } = useI18n();
  const status: VerificationStatus = verificationStatus({
    verifiedAt,
    lastCheckFailed,
  });
  const Icon = VERIFY_ICON[status];
  const label = t(verificationMessageKey(status));
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant"
      title={t(verificationHintKey(status))}
    >
      <Icon className="size-3.5 shrink-0 text-primary" aria-hidden />
      <span>{label}</span>
    </span>
  );
}

export function CategoryBadge({ category }: { category: string | null | undefined }) {
  if (!category) return <span className="text-on-surface-variant">—</span>;
  return (
    <span className="rounded-full border border-outline-variant px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-on-surface-variant">
      {category.replace(/-/g, " ")}
    </span>
  );
}

export function ToolRadarBadge({ item }: { item: RadarCatalogItem }) {
  const { t } = useI18n();
  const level = radarLevelFrom(item.radar_score, item.radar_priority);
  if (item.radar_score == null && !item.radar_priority) {
    return <span className="text-on-surface-variant">—</span>;
  }
  return (
    <span className="inline-flex items-center gap-2">
      <RadarLevelPopover
        level={level}
        label={t(radarMessageKey(item.radar_priority, item.radar_score))}
      />
      <span className="font-mono text-sm text-on-surface">
        {item.radar_score == null ? "—" : Math.round(Number(item.radar_score))}
      </span>
    </span>
  );
}

export function CheapestPaidText({ item }: { item: RadarCatalogItem }) {
  const { t, locale } = useI18n();
  const labels = listingPricingLabels(item.pricing_labels);
  const money = formatToolMoney(item.cheapest_paid_price, item.cheapest_paid_currency, locale);
  const hasFree = labels.some(
    (label) =>
      label === "FREE" ||
      label === "FREE_WITH_LIMITS" ||
      label === "FREE_TRIAL" ||
      label === "SELF_HOSTED_FREE",
  );
  if (!money) {
    if (hasFree) return <span className="text-on-surface">{t("tools.planFree")}</span>;
    if (labels.includes("ENTERPRISE")) {
      return <span className="text-on-surface-variant">{t("tools.customPricing")}</span>;
    }
    return <span className="text-on-surface-variant">{t("tools.unknownPricing")}</span>;
  }
  const period = formatBillingPeriod(item.cheapest_paid_period, locale);
  return (
    <span className="font-mono text-on-surface">
      {money}
      {period ? ` ${period}` : ""}
    </span>
  );
}

export function FreeLimitText({
  item,
  className,
}: {
  item: {
    free_limit_value?: number | null;
    free_limit_unit?: string | null;
    free_limit_period?: string | null;
    free_limit_text?: string | null;
    pricing_labels?: readonly string[] | null;
  };
  className?: string;
}) {
  const { t } = useI18n();
  const labels: PricingLabel[] = listingPricingLabels(item.pricing_labels);
  const hasFree = labels.some((label) =>
    label === "FREE" || label === "FREE_WITH_LIMITS" || label === "FREE_TRIAL" || label === "SELF_HOSTED_FREE",
  );
  if (item.free_limit_value != null) {
    const period = item.free_limit_period ? ` / ${item.free_limit_period}` : "";
    return (
      <span className={cn("font-mono text-on-surface-variant", className)}>
        {item.free_limit_value} {item.free_limit_unit ?? ""}
        {period}
      </span>
    );
  }
  if (item.free_limit_text) {
    return <span className={cn("text-on-surface-variant", className)}>{item.free_limit_text}</span>;
  }
  if (hasFree) return <span className={cn("text-on-surface-variant", className)}>{t("tools.qualitativeLimit")}</span>;
  return <span className={cn("text-on-surface-variant", className)}>—</span>;
}

export function PriceChangeBadge({ percent }: { percent: number | null | undefined }) {
  if (percent == null || !Number.isFinite(percent)) return null;
  const drop = percent < 0;
  return (
    <span className="rounded-full border border-outline-variant px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-on-surface">
      {drop ? "↓" : "↑"} {Math.abs(percent).toFixed(0)}%
    </span>
  );
}

export function ToolUpdateBadge({ kind }: { kind: string }) {
  const { t } = useI18n();
  return (
    <span className="rounded-full border border-outline-variant px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-on-surface-variant">
      {t(dailyToolKindMessageKey(kind))}
    </span>
  );
}
