import { ItemLink } from "@/components/radar/item-link";
import { RadarLevelPopover } from "@/components/radar/radar-level-popover";
import { TrendBadge } from "@/components/radar/trend-badge";
import { RadarLevelLegend } from "@/components/radar/radar-level-legend";
import type { RadarRepository } from "@/lib/radar/types";
import { radarLevelFrom } from "@/lib/radar/levels";
import { cn } from "@/lib/utils";

export function RepositoryRadarTable({
  items,
  labels,
  rowLabels,
  showLegend = false,
}: {
  items: RadarRepository[];
  labels: {
    repository: string;
    stars: string;
    plus24h: string;
    plus7d: string;
    growth: string;
    trend: string;
    value: string;
    radar: string;
  };
  rowLabels: Array<{
    badge: string;
    trendStatus: string | null;
    stars: string;
    plus24h: string;
    plus7d: string;
    growth: string;
    trend: string;
    value: string;
  }>;
  showLegend?: boolean;
}) {
  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">{labels.repository}</th>
              <th className="px-4 py-3 font-medium">{labels.stars}</th>
              <th className="px-4 py-3 font-medium">{labels.plus24h}</th>
              <th className="px-4 py-3 font-medium">{labels.plus7d}</th>
              <th className="px-4 py-3 font-medium">{labels.growth}</th>
              <th className="px-4 py-3 font-medium">{labels.trend}</th>
              <th className="px-4 py-3 font-medium">{labels.value}</th>
              <th className="px-4 py-3 font-medium">{labels.radar}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const row = rowLabels[index];
              const blurb = item.summary || item.description;
              const level = radarLevelFrom(item.radar_score, item.radar_priority ?? item.recommendation);
              return (
                <tr
                  key={item.id ?? `${item.name}-${index}`}
                  className={cn(
                    "border-t border-white/5 align-top hover:bg-white/[0.03]",
                    level === "breakout" && "bg-amber-200/[0.06] hover:bg-amber-200/[0.09]",
                    level === "must_try" && "bg-amber-300/[0.03]",
                  )}
                >
                  <td className="px-4 py-4 font-mono text-zinc-500">{index + 1}</td>
                  <td className="px-4 py-4">
                    <ItemLink name={item.name} type="repo" slug={item.slug} />
                    {blurb ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">{blurb}</p> : null}
                  </td>
                  <td className="px-4 py-4 font-mono text-zinc-300">{row.stars}</td>
                  <td className="px-4 py-4 font-mono text-zinc-300">{row.plus24h}</td>
                  <td className="px-4 py-4 font-mono text-zinc-300">{row.plus7d}</td>
                  <td className="px-4 py-4 font-mono text-zinc-300">{row.growth}</td>
                  <td className="px-4 py-4">
                    <TrendBadge status={item.trend_status} label={row.trendStatus ?? ""} />
                    {row.trend !== "—" ? (
                      <p className="mt-1 font-mono text-[11px] text-zinc-500">{row.trend}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-4 font-mono text-zinc-300">{row.value}</td>
                  <td className="px-4 py-4">
                    {item.radar_score == null && !item.radar_priority && !item.recommendation ? (
                      <span className="text-zinc-600">—</span>
                    ) : (
                      <RadarLevelPopover level={level} label={row.badge} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showLegend ? <RadarLevelLegend /> : null}
    </div>
  );
}
