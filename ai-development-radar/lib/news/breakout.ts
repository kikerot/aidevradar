import { NEWS_BREAKOUT_SCORE } from "@/lib/news/constants";

export type NewsBreakoutFlags = {
  exceptionalVelocity?: boolean;
  majorPlatformLaunch?: boolean;
  majorHardwareLaunch?: boolean;
  industryChanging?: boolean;
  highDevAndTech?: boolean;
  multiSourceConfirm?: boolean;
};

function hasExtraFlag(flags: NewsBreakoutFlags): boolean {
  return Boolean(
    flags.exceptionalVelocity ||
      flags.majorPlatformLaunch ||
      flags.majorHardwareLaunch ||
      flags.industryChanging ||
      flags.highDevAndTech ||
      flags.multiSourceConfirm,
  );
}

/** Fail-closed: score ≥95 alone is never Breakout. */
export function isNewsBreakout(
  score: number | null | undefined,
  flags?: NewsBreakoutFlags | null,
): boolean {
  if (score == null || Number.isNaN(Number(score))) return false;
  if (Number(score) < NEWS_BREAKOUT_SCORE) return false;
  if (!flags) return false;
  return hasExtraFlag(flags);
}

export function exceptionalVelocity(
  ptsPerHour: number,
  commentsPerHour: number,
): boolean {
  return ptsPerHour >= 40 || commentsPerHour >= 15;
}
