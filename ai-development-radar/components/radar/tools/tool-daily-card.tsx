"use client";

import { ItemLink } from "@/components/radar/item-link";
import { RadarScore } from "@/components/radar/radar-score";
import { RecommendationBadge } from "@/components/radar/recommendation-badge";
import { PriceChangeBadge, ToolUpdateBadge } from "@/components/radar/tools/badges";
import type { RadarDailyTool } from "@/lib/radar/types";
import { formatUsd } from "@/lib/site";

function isPriceMove(kind: string) {
  return kind === "PRICE_DROP" || kind === "PRICE_INCREASE";
}

export function ToolDailyCard({
  item,
  labels,
}: {
  item: RadarDailyTool;
  labels: {
    badge: string;
    radarCaption: string;
    why: string;
    pricing: string;
    latest: string;
  };
}) {
  const priceMove = isPriceMove(item.kind);
  const hasPrices = item.previous_price != null || item.new_price != null;

  return (
    <article className="rounded-2xl border border-outline-variant p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ToolUpdateBadge kind={item.kind} />
            {priceMove ? <PriceChangeBadge percent={item.percentage_change} /> : null}
          </div>
          <h3 className="mt-2 text-lg">
            <ItemLink name={item.name} type="tool" slug={item.slug} />
          </h3>
          {item.category ? <p className="mt-1 text-sm text-on-surface-variant">{item.category}</p> : null}
        </div>
        <RecommendationBadge
          value={item.radar_priority ?? item.recommendation}
          score={item.radar_score}
          label={labels.badge}
        />
      </div>

      {priceMove && hasPrices ? (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{labels.pricing}</p>
          <p className="mt-1 font-mono text-on-surface">
            <span className="text-on-surface-variant line-through">{formatUsd(item.previous_price)}</span>
            <span className="mx-2 text-on-surface-variant">→</span>
            <span className="text-on-surface">{formatUsd(item.new_price)}</span>
          </p>
        </div>
      ) : item.pricing_summary ? (
        <p className="mt-4 text-sm text-on-surface-variant">{item.pricing_summary}</p>
      ) : null}

      {item.latest_change ? (
        <p className="mt-3 text-sm text-on-surface-variant">
          <span className="text-on-surface-variant">{labels.latest} </span>
          {item.latest_change}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <RadarScore score={item.radar_score} size="sm" label={labels.radarCaption} />
      </div>

      {item.why_it_matters ? (
        <p className="mt-4 text-sm text-on-surface-variant">
          <span className="text-on-surface-variant">{labels.why} </span>
          {item.why_it_matters}
        </p>
      ) : null}
    </article>
  );
}
