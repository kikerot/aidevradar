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
        level === "breakout" && "border-amber-200/40 bg-amber-200/[0.06]",
        level === "must_try" && "border-amber-300/25 bg-white/[0.03]",
        level !== "breakout" && level !== "must_try" && "border-white/10",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-zinc-500">#{rank}</p>
          <h3 className="mt-1 text-lg">
            <ItemLink name={item.name} type="repo" slug={item.slug} />
          </h3>
        </div>
        <RadarLevelPopover level={level} label={labels.badge} size="sm" />
      </div>
      {blurb ? <p className="mt-2 text-sm leading-relaxed text-zinc-400">{blurb}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <TrendBadge status={item.trend_status} label={labels.trendStatus ?? ""} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-zinc-500">{labels.stars}</dt>
          <dd className="font-mono text-zinc-100">{labels.starsValue}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">{labels.plus24h}</dt>
          <dd className="font-mono text-zinc-100">{labels.plus24hValue}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">{labels.plus7d}</dt>
          <dd className="font-mono text-zinc-100">{labels.plus7dValue}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">{labels.growth}</dt>
          <dd className="font-mono text-zinc-100">{labels.growthValue}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">{labels.trend}</dt>
          <dd className="font-mono text-zinc-100">{labels.trendValue}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">{labels.value}</dt>
          <dd className="font-mono text-zinc-100">{labels.valueScore}</dd>
        </div>
      </dl>
      {item.why_it_matters ? (
        <p className="mt-4 text-sm text-zinc-400">
          <span className="text-zinc-500">{labels.why} </span>
          {item.why_it_matters}
        </p>
      ) : null}
    </article>
  );
}
