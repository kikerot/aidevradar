import { formatCompact } from "@/lib/site";
import { formatEngagementPct, formatMultiplier } from "@/lib/youtube/format";
import type { Locale } from "@/lib/i18n";

export function VideoMetrics({
  views,
  viewsPerHour,
  viewsGained,
  engagementRate,
  channelMultiplier,
  locale,
  labels,
}: {
  views?: number | null;
  viewsPerHour?: number | null;
  viewsGained?: number | null;
  engagementRate?: number | null;
  channelMultiplier?: number | null;
  locale: Locale;
  labels: {
    views: string;
    perHour: string;
    growth: string;
    engagement: string;
    channel: string;
  };
}) {
  const rows = [
    views == null ? null : { label: labels.views, value: formatCompact(views, locale) },
    viewsPerHour == null ? null : { label: labels.perHour, value: formatCompact(viewsPerHour, locale) },
    viewsGained == null ? null : { label: labels.growth, value: `+${formatCompact(viewsGained, locale)} / 24h` },
    engagementRate == null ? null : { label: labels.engagement, value: formatEngagementPct(engagementRate) },
    channelMultiplier == null ? null : { label: labels.channel, value: formatMultiplier(channelMultiplier) },
  ].filter((row): row is { label: string; value: string } => Boolean(row?.value && row.value !== "—"));

  if (!rows.length) return null;

  return (
    <ul className="mt-3 space-y-1 font-mono text-sm text-on-surface-variant">
      {rows.slice(0, 4).map((row) => (
        <li key={row.label} className="text-on-surface-variant">
          <span className="text-on-surface">{row.value}</span> {row.label}
        </li>
      ))}
    </ul>
  );
}
