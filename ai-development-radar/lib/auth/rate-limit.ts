const attempts = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

export function checkRateLimit(key: string): { ok: true } | { ok: false; error: string } {
  const now = Date.now();
  const cur = attempts.get(key);
  if (!cur || cur.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  if (cur.count >= MAX_ATTEMPTS) {
    return { ok: false, error: "Demasiados intentos. Prueba más tarde." };
  }
  cur.count += 1;
  return { ok: true };
}
