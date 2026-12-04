import { LocaleLink } from "@/components/radar/locale-link";
import { itemPath, type RadarType } from "@/lib/site";
import { normalizeRadarType } from "@/lib/radar/utils";
import { cn } from "@/lib/utils";

export function ItemLink({
  name,
  type,
  slug,
  href,
  className,
}: {
  name: string;
  type?: string | null;
  slug?: string | null;
  href?: string | null;
  className?: string;
}) {
  const radarType = normalizeRadarType(type) as RadarType | null;
  const linkClass = cn(
    "font-medium text-on-surface underline-offset-4 hover:text-signal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70",
    className,
  );
  if (radarType === "video" && href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {name}
      </a>
    );
  }
  if (slug && radarType && radarType !== "video") {
    return (
      <LocaleLink href={itemPath(radarType, slug)} className={linkClass}>
        {name}
      </LocaleLink>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {name}
      </a>
    );
  }
  return <span className={cn("font-medium text-on-surface", className)}>{name}</span>;
}
