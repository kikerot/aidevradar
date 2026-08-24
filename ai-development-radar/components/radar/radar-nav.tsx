import { LocaleLink } from "@/components/radar/locale-link";
import type { RadarNeighbor } from "@/lib/radar/types";

export function RadarNav({
  previous,
  next,
  previousLabel,
  nextLabel,
  archiveLabel,
  formatDate,
}: {
  previous: RadarNeighbor | null;
  next: RadarNeighbor | null;
  previousLabel: string;
  nextLabel: string;
  archiveLabel: string;
  formatDate: (date: string) => string;
}) {
  return (
    <nav className="mt-16 border-t border-white/10 pt-8" aria-label="Radar editions">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {previous ? (
          <LocaleLink
            href={`/radar/${previous.radar_date}`}
            className="text-sm text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            ← {previousLabel}
            <span className="mt-1 block font-medium text-zinc-200">{formatDate(previous.radar_date)}</span>
          </LocaleLink>
        ) : (
          <span className="text-sm text-zinc-600">{previousLabel}</span>
        )}
        <LocaleLink
          href="/radar"
          className="text-sm text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          {archiveLabel}
        </LocaleLink>
        {next ? (
          <LocaleLink
            href={`/radar/${next.radar_date}`}
            className="text-right text-sm text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            {nextLabel} →
            <span className="mt-1 block font-medium text-zinc-200">{formatDate(next.radar_date)}</span>
          </LocaleLink>
        ) : (
          <span className="text-right text-sm text-zinc-600">{nextLabel}</span>
        )}
      </div>
    </nav>
  );
}
