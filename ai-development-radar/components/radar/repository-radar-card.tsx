import { ItemLink } from "@/components/radar/item-link";
import { RadarLevelPopover } from "@/components/radar/radar-level-popover";
import { TrendBadge } from "@/components/radar/trend-badge";
import type { RadarRepository } from "@/lib/radar/types";
import { radarLevelFrom } from "@/lib/radar/levels";
import { cn } from "@/lib/utils";

export function RepositoryRadarCard({
  item,
  rank,
  labels,
}: {
  item: RadarRepository;
  rank: number;
  labels: {
    stars: string;
    plus24h: string;
    plus7d: string;
    growth: string;
    trend: string;
    value: string;
    radar: string;
    why: string;
    badge: string;
    trendStatus: string | null;
    starsValue: string;
    plus24hValue: string;
    plus7dValue: string;
    growthValue: string;
    trendValue: string;
    valueScore: string;
  };
}) {
  const blurb = item.summary || item.description;
  const level = radarLevelFrom(item.radar_score, item.radar_priority ?? item.recommendation);
  return (
    <article
      className={cn(
        "rounded-2xl border p-4",
        level === "breakout" && "border-beam/40 bg-beam/[0.12]",
        level === "must_try" && "border-signal/25 bg-surface-container-low",
        level !== "breakout" && level !== "must_try" && "border-outline-variant",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-on-surface-variant">#{rank}</p>
          <h3 className="mt-1 text-lg">
            <ItemLink name={item.name} type="repo" slug={item.slug} />
          </h3>
        </div>
        <RadarLevelPopover level={level} label={labels.badge} size="sm" />
      </div>
      {blurb ? <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{blurb}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <TrendBadge status={item.trend_status} label={labels.trendStatus ?? ""} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-on-surface-variant">{labels.stars}</dt>
          <dd className="font-mono text-on-surface">{labels.starsValue}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">{labels.plus24h}</dt>
          <dd className="font-mono text-on-surface">{labels.plus24hValue}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">{labels.plus7d}</dt>
          <dd className="font-mono text-on-surface">{labels.plus7dValue}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">{labels.growth}</dt>
          <dd className="font-mono text-on-surface">{labels.growthValue}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">{labels.trend}</dt>
          <dd className="font-mono text-on-surface">{labels.trendValue}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">{labels.value}</dt>
          <dd className="font-mono text-on-surface">{labels.valueScore}</dd>
        </div>
      </dl>
      {item.why_it_matters ? (
        <p className="mt-4 text-sm text-on-surface-variant">
          <span className="text-on-surface-variant">{labels.why} </span>
          {item.why_it_matters}
        </p>
      ) : null}
    </article>
  );
}
