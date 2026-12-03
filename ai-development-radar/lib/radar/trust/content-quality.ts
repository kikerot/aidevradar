const PLACEHOLDER_PATTERNS = [
  /\bTODO\b/i,
  /\bTBD\b/i,
  /\bplaceholder\b/i,
  /\bpipeline\b/i,
  /\bdaily builder will\b/i,
  /\bpendiente de an[aá]lisis\b/i,
  /\ban[aá]lisis pendiente\b/i,
  /\binsert .+ here\b/i,
  /\blorem ipsum\b/i,
];

export function containsPlaceholderText(...values: Array<string | null | undefined>): boolean {
  for (const value of values) {
    if (!value?.trim()) continue;
    for (const pattern of PLACEHOLDER_PATTERNS) {
      if (pattern.test(value)) return true;
    }
  }
  return false;
}

export function hasSubstantiveText(value: string | null | undefined, minLength = 24): boolean {
  const trimmed = value?.trim();
  return Boolean(trimmed && trimmed.length >= minLength && !containsPlaceholderText(trimmed));
}
