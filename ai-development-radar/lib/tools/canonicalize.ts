import { officialDomain } from "@/lib/tools/url";

export function nameAliasKey(name: string): string {
  return name
    .normalize("NFKC")
    .trim()
    .replace(/([a-z\d])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function githubRepoKey(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/github\.com[:/]+([^/]+)\/([^/#?\s]+)/i);
  const fromNwo = fromUrl ?? trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (!fromNwo) return trimmed.toLowerCase();
  const owner = fromNwo[1].toLowerCase();
  const repo = fromNwo[2].replace(/\.git$/i, "").toLowerCase();
  return `${owner}/${repo}`;
}

export function domainAliasKey(input: string): string {
  return officialDomain(input) ?? input.trim().toLowerCase();
}

export type ToolAliasKind = "domain" | "github" | "name" | "url";

export function aliasKey(kind: ToolAliasKind, value: string): string {
  switch (kind) {
    case "domain":
      return domainAliasKey(value);
    case "github":
      return githubRepoKey(value);
    case "name":
      return nameAliasKey(value);
    case "url":
      return value.trim().toLowerCase().replace(/\/$/, "");
    default:
      return value.trim().toLowerCase();
  }
}
