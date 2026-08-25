import { RecommendationBadge } from "@/components/radar/recommendation-badge";

export function VideoStatusBadge({
  score,
  priority,
  label,
  bestExplanation,
  bestExplanationLabel,
}: {
  score?: number | null;
  priority?: string | null;
  label: string;
  bestExplanation?: boolean;
  bestExplanationLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <RecommendationBadge value={priority} score={score} label={label} />
      {bestExplanation ? (
        <span className="rounded-full border border-signal/40 bg-signal/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-signal">
          {bestExplanationLabel ?? "BEST EXPLANATION"}
        </span>
      ) : null}
    </div>
  );
}
