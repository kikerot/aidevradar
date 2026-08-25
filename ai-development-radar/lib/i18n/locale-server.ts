import { headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, parseLocale, type Locale } from "./config";
import { LOCALE_HEADER } from "./routing";

export async function getRequestLocale(): Promise<Locale> {
  const headerStore = await headers();
  const fromHeader = parseLocale(headerStore.get(LOCALE_HEADER));
  if (fromHeader) return fromHeader;

  const cookieHeader = headerStore.get("cookie") ?? "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=(en|es)`));
  return parseLocale(match?.[1]) ?? DEFAULT_LOCALE;
}
