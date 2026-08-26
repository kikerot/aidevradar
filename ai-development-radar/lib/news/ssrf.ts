import { hostnameOfArticle, parseArticleUrl, stripWww } from "@/lib/news/url";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
]);

function isPrivateIpv4(hostname: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!m) return false;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

export function isBlockedFetchHost(hostname: string): boolean {
  const host = stripWww(hostname);
  if (!host) return true;
  if (BLOCKED_HOSTS.has(host)) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host === "::1" || host.startsWith("[")) return true;
  if (isPrivateIpv4(host)) return true;
  return false;
}

/** Reject non-http(s), localhost, RFC1918, link-local, cloud metadata. */
export function isSafeFetchUrl(raw: string): boolean {
  const parsed = parseArticleUrl(raw);
  if (!parsed) return false;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  return !isBlockedFetchHost(parsed.hostname);
}

/**
 * Fetch host must equal configured domain or be a subdomain of it.
 * `domain` is registrable (no www), e.g. `apple.com`.
 */
export function hostMatchesSourceDomain(
  urlOrHost: string,
  sourceDomain: string,
): boolean {
  const host = hostnameOfArticle(urlOrHost) ?? stripWww(urlOrHost);
  const domain = stripWww(sourceDomain);
  if (!host || !domain) return false;
  if (isBlockedFetchHost(host)) return false;
  return host === domain || host.endsWith(`.${domain}`);
}
