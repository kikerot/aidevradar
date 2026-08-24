import { LocaleLink } from "@/components/radar/locale-link";
import { itemPath, type RadarType } from "@/lib/site";
import { normalizeRadarType } from "@/lib/radar/utils";
import { cn } from "@/lib/utils";

export function ItemLink({
  name,
  type,
  slug,
  className,
}: {
  name: string;
  type?: string | null;
  slug?: string | null;
  className?: string;
}) {
  const radarType = normalizeRadarType(type) as RadarType | null;
  if (slug && radarType) {
    return (
      <LocaleLink
        href={itemPath(radarType, slug)}
        className={cn(
          "font-medium text-zinc-50 underline-offset-4 hover:text-amber-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70",
          className,
        )}
      >
        {name}
      </LocaleLink>
    );
  }
  return <span className={cn("font-medium text-zinc-50", className)}>{name}</span>;
}
