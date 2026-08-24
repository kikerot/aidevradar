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
    <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <LocaleLink href="/" className="hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70">
            {homeLabel}
          </LocaleLink>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <LocaleLink href="/radar" className="hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70">
            {radarLabel}
          </LocaleLink>
        </li>
        <li aria-hidden="true">/</li>
        <li className="text-zinc-300">{dateLabel}</li>
      </ol>
    </nav>
  );
}
