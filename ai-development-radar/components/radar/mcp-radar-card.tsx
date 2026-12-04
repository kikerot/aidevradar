import { ItemLink } from "@/components/radar/item-link";
import { RadarScore } from "@/components/radar/radar-score";
import { RecommendationBadge } from "@/components/radar/recommendation-badge";
import { Metric } from "@/components/radar/metric";
import type { RadarMcp } from "@/lib/radar/types";

export function McpRadarCard({
  item,
  labels,
}: {
  item: RadarMcp;
  labels: {
    badge: string;
    remote?: string;
    local?: string;
    registry?: string;
    openSource?: string;
    credentials?: string;
    install?: string;
    trend: string;
    trendValue: string;
    value: string;
    valueScore: string;
    hype: string;
    hypeValue: string;
    radarCaption: string;
    why: string;
  };
}) {
  const blurb = item.summary || item.description;
  const chips = [
    item.is_remote === true ? labels.remote : item.is_remote === false ? labels.local : null,
    labels.registry,
    labels.openSource,
    labels.credentials,
    labels.install,
  ].filter((chip): chip is string => Boolean(chip));

  return (
    <article className="rounded-2xl border border-outline-variant p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg">
          <ItemLink name={item.name} type="mcp" slug={item.slug} />
        </h3>
        <RecommendationBadge
          value={item.radar_priority ?? item.recommendation}
          score={item.radar_score}
          label={labels.badge}
        />
      </div>
      {blurb ? <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{blurb}</p> : null}
      {chips.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-outline-variant px-2.5 py-0.5 text-[11px] uppercase tracking-[0.12em] text-on-surface-variant"
            >
              {chip}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Metric label={labels.trend} value={labels.trendValue} />
        <Metric label={labels.value} value={labels.valueScore} />
        <Metric label={labels.hype} value={labels.hypeValue} />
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
