"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import type { CostOpportunity } from "@/lib/radar/types";
import { formatUsd } from "@/lib/site";

export function CostOpportunityCard({ opportunity }: { opportunity: CostOpportunity }) {
  const { t } = useI18n();
  const dimension =
    opportunity.dimension === "input"
      ? t("home.dropInput")
      : opportunity.dimension === "output"
        ? t("home.dropOutput")
        : opportunity.dimension;

  const body = (
    <article className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
        {t("home.v2.costOpportunityKicker")}
      </p>
      <h3 className="mt-2 text-xl font-semibold text-zinc-50">{opportunity.name}</h3>
      {dimension ? <p className="mt-1 text-xs uppercase tracking-[0.14em] text-zinc-500">{dimension}</p> : null}
      <p className="mt-4 font-mono text-sm text-zinc-300">
        <s className="text-zinc-500">{formatUsd(opportunity.previous)}</s>
        <span className="mx-2 text-zinc-600">→</span>
        {formatUsd(opportunity.current)}
      </p>
      <p className="mt-2 text-emerald-400">↓ {Math.abs(opportunity.percentage).toFixed(0)}%</p>
      <p className="mt-3 text-sm text-zinc-400">{t("home.v2.costOpportunityLead")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <DataConfidenceBadge level={opportunity.dataConfidence} />
        {opportunity.verifiedAt ? (
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            {t("home.v2.verified")}: {opportunity.verifiedAt}
          </span>
        ) : null}
      </div>
      {opportunity.href ? <p className="mt-4 text-sm font-medium text-signal">{t("home.dropDetails")} →</p> : null}
    </article>
  );

  if (!opportunity.href) return body;

  return (
    <LocaleLink
      href={opportunity.href}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
      onClick={() =>
        trackPlausibleEvent("cost_opportunity_click", {
          kind: opportunity.kind,
        })
      }
    >
      {body}
    </LocaleLink>
  );
}
