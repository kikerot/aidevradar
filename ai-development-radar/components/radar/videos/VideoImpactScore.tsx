import { RadarScore } from "@/components/radar/radar-score";

export function VideoImpactScore({
  impact,
  relevance,
  radar,
  impactLabel,
  relevanceLabel,
  radarLabel,
}: {
  impact?: number | null;
  relevance?: number | null;
  radar?: number | null;
  impactLabel: string;
  relevanceLabel: string;
  radarLabel: string;
}) {
  const num = (value: number | null | undefined) =>
    value == null ? "—" : String(Math.round(Number(value)));

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{impactLabel}</dt>
          <dd className="mt-1 font-mono text-on-surface">{num(impact)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{relevanceLabel}</dt>
          <dd className="mt-1 font-mono text-on-surface">{num(relevance)}</dd>
        </div>
      </dl>
      <RadarScore score={radar} size="sm" label={radarLabel} />
    </div>
  );
}
