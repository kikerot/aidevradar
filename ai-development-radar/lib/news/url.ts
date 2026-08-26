const TRACKING_PARAMS = /^(utm_|utm$|fbclid|gclid|mc_|ref$|ref_)/i;

export function stripWww(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^www\./, "");
}

export function parseArticleUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    return new URL(withProtocol);
  } catch {
    return null;
  }
}

function stripTrackingParams(url: URL): void {
  const keys = [...url.searchParams.keys()];
  for (const key of keys) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
}

/**
 * Normalize article URLs for News clustering.
 * Do not use tools `normalizeHomepage` — article paths must be preserved.
 */
export function normalizeArticleUrl(raw: string): string | null {
  const parsed = parseArticleUrl(raw);
  if (!parsed) return null;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  parsed.hash = "";
  stripTrackingParams(parsed);
  parsed.protocol = "https:";
  parsed.hostname = stripWww(parsed.hostname);
  if (parsed.pathname !== "/" && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  const search = parsed.searchParams.toString();
  parsed.search = search ? `?${search}` : "";
  if (parsed.pathname === "/" && !search) {
    return `https://${parsed.hostname}/`;
  }
  return parsed.toString();
}

export function hostnameOfArticle(raw: string): string | null {
  const parsed = parseArticleUrl(raw);
  if (!parsed?.hostname) return null;
  return stripWww(parsed.hostname);
}
