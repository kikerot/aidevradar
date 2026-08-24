import { headers } from "next/headers";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { LOCALE_HEADER } from "./routing";

export async function getRequestLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return value === "en" ? "en" : DEFAULT_LOCALE;
}
