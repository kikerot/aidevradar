import { DEFAULT_LOCALE, type Locale } from "./config";

export const LOCALE_HEADER = "x-radar-locale";

const FILE_EXT = /\.[a-z0-9]+$/i;
const SKIP_PREFIXES = ["/_next", "/api/", "/sitemap.xml", "/robots.txt"];

export function splitLocalePath(pathname: string): { locale: Locale; pathname: string } {
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const stripped = pathname === "/en" ? "/" : pathname.slice(3);
    return { locale: "en", pathname: stripped || "/" };
  }
  return { locale: DEFAULT_LOCALE, pathname };
}

export function withLocalePath(pathname: string, locale: Locale): string {
  const { pathname: stripped } = splitLocalePath(pathname);
  const path = stripped.startsWith("/") ? stripped : `/${stripped}`;
  if (locale === "en") return path === "/" ? "/en" : `/en${path}`;
  return path;
}

export function shouldHandleLocale(pathname: string): boolean {
  if (SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return false;
  }
  if (FILE_EXT.test(pathname)) return false;
  return true;
}

export function ogLocale(locale: Locale) {
  return locale === "en" ? "en_US" : "es_ES";
}

export function htmlLang(locale: Locale) {
  return locale === "en" ? "en" : "es";
}
