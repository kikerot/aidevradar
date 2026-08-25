import type { Locale } from "@/lib/i18n";

export function formatRelativeHours(
  publishedAt: string | Date | null | undefined,
  locale: Locale = "es",
  now: Date = new Date(),
): string {
  if (!publishedAt) return "—";
  const date = publishedAt instanceof Date ? publishedAt : new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60_000));
  if (minutes < 60) {
    return locale === "en" ? `${minutes}m ago` : `hace ${minutes} min`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 48) {
    return locale === "en" ? `${hours}h ago` : `hace ${hours} h`;
  }
  const days = Math.round(hours / 24);
  return locale === "en" ? `${days}d ago` : `hace ${days} d`;
}

export function formatDurationMinutes(
  seconds: number | null | undefined,
  locale: Locale = "es",
): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return "—";
  const minutes = Math.max(1, Math.round(seconds / 60));
  return locale === "en" ? `${minutes} min` : `${minutes} min`;
}

export function formatMultiplier(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(value >= 10 ? 0 : 1).replace(/\.0$/, "")}×`;
}

export function formatEngagementPct(rate: number | null | undefined): string {
  if (rate == null || !Number.isFinite(rate)) return "—";
  return `${(rate * 100).toFixed(rate >= 0.1 ? 1 : 2)}%`;
}
