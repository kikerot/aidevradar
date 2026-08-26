import { createHash, randomBytes } from "node:crypto";

export const SESSION_TTL_SHORT_MS = 12 * 60 * 60 * 1000;
export const SESSION_TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 60 * 60 * 1000;

export function hashToken(raw: string): string {
  const pepper = process.env.OPS_SESSION_SECRET?.trim() || "";
  return createHash("sha256").update(`${pepper}:${raw}`).digest("hex");
}

export function hashResetToken(raw: string): string {
  const pepper = process.env.OPS_SESSION_SECRET?.trim() || "";
  return createHash("sha256").update(`reset:${pepper}:${raw}`).digest("hex");
}

export function generateRawToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sessionExpiry(rememberMe: boolean, now = Date.now()): Date {
  const ttl = rememberMe ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_SHORT_MS;
  return new Date(now + ttl);
}

export function resetExpiry(now = Date.now()): Date {
  return new Date(now + RESET_TTL_MS);
}

export function isResetExpired(expiresAt: Date, now = Date.now()): boolean {
  return expiresAt.getTime() <= now;
}
