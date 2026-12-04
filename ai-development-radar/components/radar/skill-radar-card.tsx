import { ItemLink } from "@/components/radar/item-link";
import { RadarScore } from "@/components/radar/radar-score";
import { RecommendationBadge } from "@/components/radar/recommendation-badge";
import type { RadarSkill } from "@/lib/radar/types";

export function SkillRadarCard({
  item,
  labels,
}: {
  item: RadarSkill;
  labels: {
    badge: string;
    installs: string;
    gained: string;
    growth: string;
    value: string;
    radarCaption: string;
    why: string;
  };
}) {
  const blurb = item.summary || item.description;
  return (
    <article className="rounded-2xl border border-outline-variant p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg">
            <ItemLink name={item.name} type="skill" slug={item.slug} />
          </h3>
          {item.source ? <p className="mt-1 text-sm text-on-surface-variant">{item.source}</p> : null}
        </div>
        <RecommendationBadge
          value={item.radar_priority ?? item.recommendation}
          score={item.radar_score}
          label={labels.badge}
        />
      </div>
      {blurb ? <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{blurb}</p> : null}
      <p className="mt-4 font-mono text-sm text-on-surface-variant">
        {labels.installs}
        {labels.gained !== "—" ? <span className="text-on-surface-variant"> · {labels.gained}</span> : null}
        <span className="text-on-surface-variant"> · {labels.growth}</span>
      </p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-on-surface-variant">
          {labels.value}
        </p>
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
