import { PRODUCTION_SITE_URL } from "@/lib/brand";

export const TYPE_SECTION = {
  repo: "repositories",
  skill: "skills",
  mcp: "mcp",
  llm: "models",
  video: "videos",
  tool: "tools",
} as const;

export type RadarType = keyof typeof TYPE_SECTION;

export function getSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit && !/localhost|127\.0\.0\.1/i.test(explicit)) return explicit;
  if (process.env.VERCEL_ENV === "production") return PRODUCTION_SITE_URL;
  if (explicit) return explicit;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export function itemPath(type: string, slug: string) {
  const section =
    TYPE_SECTION[(type as RadarType)] ?? "models";
  return `/${section}/${slug}`;
}

export function itemUrl(type: string, slug: string, locale: "es" | "en" = "es") {
  const prefix = locale === "en" ? "/en" : "";
  return `${getSiteUrl()}${prefix}${itemPath(type, slug)}`;
}

export function typeLabel(type: string) {
  switch (type) {
    case "repo":
      return "Repositorio";
    case "skill":
      return "Skill";
    case "mcp":
      return "MCP";
    case "llm":
      return "Modelo";
    case "video":
      return "Vídeo";
    case "tool":
      return "Herramienta";
    default:
      return type;
  }
}

export function radarLabel(priority: string | null | undefined, score?: number | null) {
  const n = score ?? 0;
  if (priority === "breakout" || n >= 95) return "BREAKOUT";
  if (priority === "must_try" || n >= 90) return "PROBAR YA";
  if (priority === "try" || n >= 75) return "PROBAR";
  if (priority === "watch" || n >= 60) return "VIGILAR";
  if (priority === "low_priority" || n >= 40) return "PRIORIDAD BAJA";
  return "IGNORAR";
}

export function recommendationLabel(value: string | null | undefined) {
  switch (value) {
    case "try":
      return "Probar";
    case "watch":
      return "Vigilar";
    case "ignore":
      return "Ignorar";
    default:
      return value ?? "—";
  }
}

export function formatCompact(value: number | null | undefined, locale: "es" | "en" = "es") {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(n) >= 1_000) {
    const compact = `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}`;
    return locale === "en" ? `${compact}K` : `${compact} mil`;
  }
  return n.toLocaleString(locale === "en" ? "en-US" : "es-ES");
}

export function formatUsd(value: number | null | undefined) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  if (n === 0) return "$0";
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

export function formatPct(value: number | null | undefined) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const n = Number(value);
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function formatContext(value: number | null | undefined) {
  if (value == null) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return String(value);
}
