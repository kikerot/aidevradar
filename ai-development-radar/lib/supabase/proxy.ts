import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import {
  LOCALE_HEADER,
  shouldHandleLocale,
  splitLocalePath,
} from "@/lib/i18n/routing";

function prepareLocale(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (!shouldHandleLocale(pathname)) {
    return { locale: "es" as const, pathname, rewriteUrl: null as URL | null };
  }
  const split = splitLocalePath(pathname);
  if (split.locale !== "en") {
    return { locale: split.locale, pathname: split.pathname, rewriteUrl: null as URL | null };
  }
  const url = request.nextUrl.clone();
  url.pathname = split.pathname;
  return { locale: split.locale, pathname: split.pathname, rewriteUrl: url };
}

/** Locale cookie + rewrite for /en/* — no Auth / Supabase. */
export async function updateSession(request: NextRequest) {
  const prepared = prepareLocale(request);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, prepared.locale);

  const localeCookie = {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax" as const,
  };

  const response = prepared.rewriteUrl
    ? NextResponse.rewrite(prepared.rewriteUrl, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.cookies.set(LOCALE_COOKIE, prepared.locale, localeCookie);
  return response;
}
