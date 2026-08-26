import { aliasKey, nameAliasKey } from "@/lib/tools/canonicalize";
import { officialDomain } from "@/lib/tools/url";

export type DuplicateMatch = {
  toolId: string;
  slug: string;
  name: string;
  reason: "name" | "domain";
};

export function duplicateKeysForCreate(input: {
  name: string;
  homepageUrl?: string | null;
  pricingUrl?: string | null;
}): { nameKey: string; domainKey: string | null } {
  const nameKey = nameAliasKey(input.name);
  const domainKey =
    officialDomain(input.homepageUrl || "") ||
    officialDomain(input.pricingUrl || "") ||
    null;
  return { nameKey, domainKey };
}

export function matchesExistingTool(
  keys: { nameKey: string; domainKey: string | null },
  existing: Array<{
    id: string;
    slug: string;
    name: string;
    official_domain: string | null;
    name_alias: string | null;
  }>,
): DuplicateMatch | null {
  for (const row of existing) {
    const existingName = row.name_alias || nameAliasKey(row.name);
    if (existingName && existingName === keys.nameKey) {
      return { toolId: row.id, slug: row.slug, name: row.name, reason: "name" };
    }
    if (
      keys.domainKey &&
      row.official_domain &&
      aliasKey("domain", row.official_domain) === keys.domainKey
    ) {
      return { toolId: row.id, slug: row.slug, name: row.name, reason: "domain" };
    }
  }
  return null;
}
