import { hostnameOf, officialDomain } from "@/lib/tools/url";

/**
 * Only official-domain hosts. No CDN wildcards, no third-party image proxies.
 */
export function toolLogoUrl(
  logoUrl: string | null | undefined,
  officialHost: string | null | undefined,
): string | null {
  if (!logoUrl || !officialHost) return null;
  const host = hostnameOf(logoUrl);
  const official = officialDomain(officialHost);
  if (!host || !official || host !== official) return null;
  if (!/^https:\/\//i.test(logoUrl.trim())) return null;
  return logoUrl.trim();
}
