export const CONSENT_STORAGE_KEY = "aidevradar-consent:v1";

export type ConsentPreferences = {
  analytics: boolean;
  updatedAt: string;
};

export function createConsent(analytics: boolean, updatedAt = new Date().toISOString()): ConsentPreferences {
  return { analytics: Boolean(analytics), updatedAt };
}

export function parseConsent(raw: string | null | undefined): ConsentPreferences | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object") return null;
    const record = data as Record<string, unknown>;
    if (typeof record.analytics !== "boolean") return null;
    const updatedAt =
      typeof record.updatedAt === "string" && record.updatedAt.length > 0
        ? record.updatedAt
        : new Date(0).toISOString();
    return { analytics: record.analytics, updatedAt };
  } catch {
    return null;
  }
}

export function serializeConsent(prefs: ConsentPreferences): string {
  return JSON.stringify({
    analytics: Boolean(prefs.analytics),
    updatedAt: prefs.updatedAt,
  });
}

export function readStoredConsent(): ConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredConsent(prefs: ConsentPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, serializeConsent(prefs));
  } catch {
    // private mode / quota
  }
}

export function getPlausibleDomain(): string | null {
  const value = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();
  return value ? value : null;
}
