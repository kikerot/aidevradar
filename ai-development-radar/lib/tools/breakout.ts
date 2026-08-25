export type ToolBreakoutSignals = {
  exceptionalAdoption?: boolean;
  majorBreakthrough?: boolean;
  strongPriceValueShift?: boolean;
  importantLaunch?: boolean;
  largeMigration?: boolean;
};

function hasExtraSignal(signals: ToolBreakoutSignals): boolean {
  return Boolean(
    signals.exceptionalAdoption ||
      signals.majorBreakthrough ||
      signals.strongPriceValueShift ||
      signals.importantLaunch ||
      signals.largeMigration,
  );
}

/**
 * Tools BREAKOUT is fail-closed: score ≥95 is not enough without an extra signal.
 * Missing `signals` must not become breakout (unlike generic `isBreakout()`).
 */
export function isToolBreakout(
  score: number | null | undefined,
  signals?: ToolBreakoutSignals | null,
): boolean {
  if (score == null || Number.isNaN(Number(score))) return false;
  if (Number(score) < 95) return false;
  if (!signals) return false;
  return hasExtraSignal(signals);
}
