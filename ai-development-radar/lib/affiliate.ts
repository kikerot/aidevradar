export type ModelAffiliateLink = {
  href: string;
  rel: string;
  partner: "openrouter" | "other";
  sponsored: boolean;
};

function isOpenRouterHost(hostname: string) {
  return /(^|\.)openrouter\.ai$/i.test(hostname);
}

export function modelAffiliateLink(
  url: string | null | undefined,
  ref = process.env.NEXT_PUBLIC_OPENROUTER_REF,
): ModelAffiliateLink | null {
  const href = url?.trim();
  if (!href) return null;

  const referral = ref?.trim();
  try {
    const parsed = new URL(href);
    const openrouter = isOpenRouterHost(parsed.hostname);
    if (openrouter && referral) {
      parsed.searchParams.set("ref", referral);
      return {
        href: parsed.toString(),
        rel: "noopener noreferrer sponsored nofollow",
        partner: "openrouter",
        sponsored: true,
      };
    }
    return {
      href,
      rel: "noopener noreferrer",
      partner: openrouter ? "openrouter" : "other",
      sponsored: false,
    };
  } catch {
    return {
      href,
      rel: "noopener noreferrer",
      partner: "other",
      sponsored: false,
    };
  }
}
