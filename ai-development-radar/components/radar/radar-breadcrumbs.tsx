import { LocaleLink } from "@/components/radar/locale-link";

export function RadarBreadcrumbs({
  homeLabel,
  radarLabel,
  dateLabel,
}: {
  homeLabel: string;
  radarLabel: string;
  dateLabel: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-on-surface-variant">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <LocaleLink href="/" className="hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
            {homeLabel}
          </LocaleLink>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <LocaleLink href="/radar" className="hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
            {radarLabel}
          </LocaleLink>
        </li>
        <li aria-hidden="true">/</li>
        <li className="text-on-surface-variant">{dateLabel}</li>
      </ol>
    </nav>
  );
}
