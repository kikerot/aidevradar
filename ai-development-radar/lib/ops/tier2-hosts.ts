import { officialDomain } from "@/lib/tools/url";

/** Known aggregator / directory hosts — never Tier-1 for verified prices. */
export const TIER2_HOST_DENYLIST = [
  "producthunt.com",
  "www.producthunt.com",
  "g2.com",
  "www.g2.com",
  "capterra.com",
  "www.capterra.com",
  "alternativeto.net",
  "www.alternativeto.net",
  "saasworthy.com",
  "www.saasworthy.com",
  "getapp.com",
  "www.getapp.com",
  "slashdot.org",
  "sourceforge.net",
  "thereisanaiforthat.com",
  "aitools.fyi",
  "futuretools.io",
] as const;

const AGGREGATOR_HINT =
  /(alternatives?|vs-|compare|reviews?|best-|directory|marketplace|deals)/i;

export type PricingAuthority = {
  authoritative: boolean;
  tier: "tier1" | "tier2";
  reason: string | null;
};

function hostOf(url: string): string | null {
  return officialDomain(url);
}

export function classifyPricingUrlAuthority(
  url: string,
  toolOfficialDomain?: string | null,
): PricingAuthority {
  const host = hostOf(url);
  if (!host) {
    return { authoritative: false, tier: "tier2", reason: "invalid_or_unparseable_url" };
  }

  const denied = TIER2_HOST_DENYLIST.some((entry) => {
    const base = entry.replace(/^www\./, "");
    return host === base || host.endsWith(`.${base}`);
  });
  if (denied) {
    return { authoritative: false, tier: "tier2", reason: "known_aggregator_host" };
  }

  if (AGGREGATOR_HINT.test(url) && toolOfficialDomain && host !== toolOfficialDomain) {
    return { authoritative: false, tier: "tier2", reason: "off_domain_aggregator_path" };
  }

  return { authoritative: true, tier: "tier1", reason: null };
}
