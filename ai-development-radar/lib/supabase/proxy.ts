import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";
import {
  LOCALE_HEADER,
  shouldHandleLocale,
  splitLocalePath,
  withLocalePath,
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

export async function updateSession(request: NextRequest) {
  const prepared = prepareLocale(request);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, prepared.locale);

  const buildResponse = () =>
    prepared.rewriteUrl
      ? NextResponse.rewrite(prepared.rewriteUrl, { request: { headers: requestHeaders } })
      : NextResponse.next({ request: { headers: requestHeaders } });

  let supabaseResponse = buildResponse();

  if (!hasEnvVars) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = buildResponse();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const isProtected = prepared.pathname.startsWith("/protected");

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = withLocalePath("/auth/login", prepared.locale);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
