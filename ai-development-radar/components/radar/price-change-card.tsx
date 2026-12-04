import { ItemLink } from "@/components/radar/item-link";
import type { PriceChange } from "@/lib/radar/types";
import { formatUsd } from "@/lib/site";

function PricePair({
  label,
  previous,
  current,
  percent,
}: {
  label: string;
  previous: number | null | undefined;
  current: number | null | undefined;
  percent: number | null | undefined;
}) {
  if (previous == null && current == null) return null;
  const drop = percent != null && percent < 0;
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">{label}</p>
      <p className="mt-1 font-mono text-on-surface">
        <span className="text-on-surface-variant line-through">{formatUsd(previous)}</span>
        <span className="mx-2 text-on-surface-variant">→</span>
        <span className="text-on-surface">{formatUsd(current)}</span>
      </p>
      {percent != null ? (
        <p className={`mt-1 text-sm ${drop ? "text-on-surface" : "text-on-surface-variant"}`}>
          {drop ? "↓" : "↑"} {Math.abs(percent).toFixed(0)}%
        </p>
      ) : null}
    </div>
  );
}

export function PriceChangeCard({
  item,
  labels,
}: {
  item: PriceChange;
  labels: {
    input: string;
    output: string;
    why: string;
  };
}) {
  const inputPrev = item.previous_input ?? item.previous_price;
  const inputNow = item.current_input ?? item.current_price;
  const inputPct = item.input_change_percentage ?? item.change_percentage;
  const outputPrev = item.previous_output;
  const outputNow = item.current_output;
  const outputPct = item.output_change_percentage;

  return (
    <article className="rounded-2xl border border-outline-variant p-5">
      <h3 className="text-lg">
        <ItemLink name={item.model} type="llm" slug={item.slug} />
      </h3>
      {item.provider ? <p className="mt-1 text-sm text-on-surface-variant">{item.provider}</p> : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <PricePair label={labels.input} previous={inputPrev} current={inputNow} percent={inputPct} />
        <PricePair label={labels.output} previous={outputPrev} current={outputNow} percent={outputPct} />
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
