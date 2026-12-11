import { hostnameOf, officialDomain } from "@/lib/tools/url";

/**
 * Only official-domain hosts. No CDN wildcards, no third-party image proxies.
 */
export function toolLogoUrl(
  logoUrl: string | null | undefined,
  officialHost: string | null | undefined,
): string | null {
  if (!logoUrl) return null;
  const trimmed = logoUrl.trim();
  // Locally hosted assets (downloaded by scripts/enrich-tool-visuals.mjs).
  if (trimmed.startsWith("/tools/") || trimmed.startsWith("/brand/")) return trimmed;
  if (!officialHost) return null;
  const host = hostnameOf(trimmed);
  const official = officialDomain(officialHost);
  if (!host || !official || host !== official) return null;
  if (!/^https:\/\//i.test(trimmed)) return null;
  return trimmed;
}
