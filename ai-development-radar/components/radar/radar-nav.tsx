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
    <nav className="mt-16 border-t border-outline-variant pt-8" aria-label="Radar editions">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {previous ? (
          <LocaleLink
            href={`/radar/${previous.radar_date}`}
            className="text-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            ← {previousLabel}
            <span className="mt-1 block font-medium text-on-surface">{formatDate(previous.radar_date)}</span>
          </LocaleLink>
        ) : (
          <span className="text-sm text-on-surface-variant">{previousLabel}</span>
        )}
        <LocaleLink
          href="/hemeroteca"
          className="text-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
        >
          {archiveLabel}
        </LocaleLink>
        {next ? (
          <LocaleLink
            href={`/radar/${next.radar_date}`}
            className="text-right text-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            {nextLabel} →
            <span className="mt-1 block font-medium text-on-surface">{formatDate(next.radar_date)}</span>
          </LocaleLink>
        ) : (
          <span className="text-right text-sm text-on-surface-variant">{nextLabel}</span>
        )}
      </div>
    </nav>
  );
}
