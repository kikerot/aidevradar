export function percentageChange(
  previous: number | null | undefined,
  next: number | null | undefined,
): number | null {
  if (previous == null || next == null) return null;
  if (!Number.isFinite(previous) || !Number.isFinite(next)) return null;
  if (previous === 0) return null;
  return Math.round(((next - previous) / previous) * 10000) / 100;
}
