const TRACKING_PARAMS = /^(utm_|utm$|fbclid|gclid|mc_|ref$|ref_)/i;

export function stripWww(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^www\./, "");
}

export function parseOfficialUrl(raw: string): URL | null {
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

export function hostnameOf(raw: string): string | null {
  const parsed = parseOfficialUrl(raw);
  if (parsed?.hostname) return stripWww(parsed.hostname);
  const hostOnly = stripWww(raw.split("/")[0] ?? "");
  return hostOnly.includes(".") ? hostOnly : null;
}

/** Registrable host used as the tool's official domain (no public-suffix list in V1). */
export function officialDomain(raw: string): string | null {
  return hostnameOf(raw);
}

export function sameOfficialDomain(a: string, b: string): boolean {
  const left = officialDomain(a);
  const right = officialDomain(b);
  return Boolean(left && right && left === right);
}

function stripTrackingParams(url: URL): void {
  const keys = [...url.searchParams.keys()];
  for (const key of keys) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
}

export function normalizeHomepage(raw: string): string | null {
  const parsed = parseOfficialUrl(raw);
  if (!parsed) return null;
  parsed.hash = "";
  stripTrackingParams(parsed);
  parsed.protocol = "https:";
  parsed.hostname = stripWww(parsed.hostname);
  if (parsed.pathname !== "/" && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  const search = parsed.searchParams.toString();
  parsed.search = search ? `?${search}` : "";
  return parsed.toString().replace(/\/$/, parsed.pathname === "/" ? "/" : "");
}
