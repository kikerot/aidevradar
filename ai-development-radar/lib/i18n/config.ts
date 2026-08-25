export const LOCALES = ["es", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

export const LOCALE_STORAGE_KEY = "radar-ai-locale";
export const LOCALE_COOKIE = "radar-ai-locale";

export function isLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

export function parseLocale(value: unknown): Locale | null {
  return isLocale(value) ? value : null;
}

export function persistLocale(locale: Locale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    document.documentElement.lang = locale;
    document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    // private mode / SSR
  }
}

export function readStoredLocale(): Locale | null {
  try {
    return parseLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return null;
  }
}
