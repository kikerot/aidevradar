export function estimateTokenCost(input: number | null, output: number | null, inputTokens: number, outputTokens: number): number | null {
  if (input == null || output == null || ![input, output, inputTokens, outputTokens].every((n) => Number.isFinite(Number(n)) && Number(n) >= 0)) return null;
  return (Number(input) * inputTokens + Number(output) * outputTokens) / 1_000_000;
}

export function safeSourceUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
