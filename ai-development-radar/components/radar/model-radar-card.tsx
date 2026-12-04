import { ItemLink } from "@/components/radar/item-link";
import { RadarScore } from "@/components/radar/radar-score";
import { RecommendationBadge } from "@/components/radar/recommendation-badge";
import { Metric } from "@/components/radar/metric";
import type { RadarModel } from "@/lib/radar/types";

function Capability({ label, ok }: { label: string; ok: boolean | null | undefined }) {
  const known = ok != null;
  return (
    <li className="flex items-center justify-between gap-4 text-sm">
      <span className="text-on-surface-variant">{label}</span>
      <span className={ok ? "text-on-surface" : "text-on-surface-variant"} aria-label={known ? (ok ? "yes" : "no") : "unknown"}>
        {known ? (ok ? "✓" : "–") : "—"}
      </span>
    </li>
  );
}

export function ModelRadarCard({
  item,
  labels,
}: {
  item: RadarModel;
  labels: {
    badge: string;
    input: string;
    inputValue: string;
    output: string;
    outputValue: string;
    context: string;
    contextValue: string;
    rank: string;
    rankValue: string;
    pricing: string;
    pricingValue: string;
    tools: string;
    reasoning: string;
    structured: string;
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
            <ItemLink name={item.name} type="llm" slug={item.slug} />
          </h3>
          {item.provider ? <p className="mt-1 text-sm text-on-surface-variant">{item.provider}</p> : null}
        </div>
        <RecommendationBadge
          value={item.radar_priority ?? item.recommendation}
          score={item.radar_score}
          label={labels.badge}
        />
      </div>
      {blurb ? <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{blurb}</p> : null}
      <div className="mt-5 grid grid-cols-2 gap-4">
        <Metric label={labels.input} value={labels.inputValue} />
        <Metric label={labels.output} value={labels.outputValue} />
        <Metric label={labels.context} value={labels.contextValue} />
        <Metric label={labels.rank} value={labels.rankValue} />
      </div>
      <div className="mt-5 flex flex-col gap-5 border-t border-outline-variant/60 pt-5 sm:flex-row sm:items-end sm:justify-between">
        <ul className="min-w-[12rem] space-y-2">
          <li className="flex items-center justify-between gap-4 text-sm">
            <span className="text-on-surface-variant">{labels.pricing}</span>
            <span className="text-on-surface">{labels.pricingValue}</span>
          </li>
          <Capability label={labels.tools} ok={item.supports_tools} />
          <Capability label={labels.reasoning} ok={item.supports_reasoning} />
          <Capability label={labels.structured} ok={item.supports_structured_outputs} />
        </ul>
        <RadarScore score={item.radar_score} size="md" label={labels.radarCaption} />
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
