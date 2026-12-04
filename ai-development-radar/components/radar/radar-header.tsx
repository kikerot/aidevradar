import { CopyLinkButton } from "@/components/radar/copy-link-button";

export function RadarHeader({
  kicker,
  title,
  dateLabel,
  lead,
  counts,
  copyUrl,
  copyLabel,
  copiedLabel,
}: {
  kicker: string;
  title: string;
  dateLabel: string;
  lead: string;
  counts: Array<{ label: string; value: number }>;
  copyUrl: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  return (
    <header className="mt-6 max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-signal">{kicker}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl font-semibold tracking-tight text-on-surface md:text-5xl">{title}</h1>
        <CopyLinkButton url={copyUrl} label={copyLabel} copiedLabel={copiedLabel} />
      </div>
      <p className="mt-2 font-mono text-sm text-on-surface-variant">{dateLabel}</p>
      <p className="mt-4 text-lg text-on-surface-variant">{lead}</p>
      {counts.some((item) => item.value > 0) ? (
        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-xs uppercase tracking-[0.14em] text-on-surface-variant">
          {counts.map((item) => (
            <li key={item.label}>
              <span className="font-mono text-on-surface-variant">{item.value}</span> {item.label}
            </li>
          ))}
        </ul>
      ) : null}
    </header>
  );
}
