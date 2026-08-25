import { YOUTUBE_ALLOWED_CONTENT_LANGS } from "@/lib/youtube/constants";

export type ContentLanguageCode = (typeof YOUTUBE_ALLOWED_CONTENT_LANGS)[number];

export type ResolveVideoLanguageInput = {
  defaultAudioLanguage?: string | null;
  defaultLanguage?: string | null;
  title?: string | null;
  description?: string | null;
};

export type ResolveVideoLanguageResult = {
  language: ContentLanguageCode | null;
  allowed: boolean;
  reason: "api" | "api_other" | "script" | "markers" | "unknown" | "latin_en" | "latin_es";
};

const ALLOWED = new Set<string>(YOUTUBE_ALLOWED_CONTENT_LANGS);

/** Non-Latin scripts → reject when API language missing. */
const NON_LATIN =
  /[\u0400-\u04FF\u0500-\u052F\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/u;

const PT_MARKERS =
  /\b(?:você|voce|não|nao|também|tambem|muito|para o|com o|como fazer|tutorial de|hoje vamos|obrigad[oa]|olá|ola)\b/i;

const ES_MARKERS =
  /\b(?:qué|cómo|también|también|además|además|vamos a|hoy vamos|tutorial de|guía|guia|aprende|desarrollador(?:es)?|inteligencia artificial)\b|[áéíóúñ¿¡]/i;

const FR_DE_MARKERS =
  /\b(?:comment|pourquoi|aujourd'hui|tutoriel|nicht|wie man|für Entwickler)\b|[àâçèêëïîôùûüÿœ]/i;

export function normalizeContentLanguageTag(raw?: string | null): string | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim().toLowerCase();
  if (!trimmed) return null;
  const primary = trimmed.split(/[-_]/)[0] ?? "";
  if (!/^[a-z]{2,3}$/.test(primary)) return null;
  return primary;
}

export function isAllowedContentLanguage(code?: string | null): code is ContentLanguageCode {
  return code != null && ALLOWED.has(code);
}

function countMatches(text: string, re: RegExp): number {
  const flags = re.flags.includes("g") ? re.flags : `${re.flags}g`;
  const global = new RegExp(re.source, flags);
  return (text.match(global) ?? []).length;
}

export function resolveVideoLanguage(input: ResolveVideoLanguageInput): ResolveVideoLanguageResult {
  const tag =
    normalizeContentLanguageTag(input.defaultAudioLanguage) ??
    normalizeContentLanguageTag(input.defaultLanguage);

  if (tag && isAllowedContentLanguage(tag)) {
    return { language: tag, allowed: true, reason: "api" };
  }
  if (tag) {
    return { language: null, allowed: false, reason: "api_other" };
  }

  const title = input.title ?? "";
  const description = input.description ?? "";
  const text = `${title}\n${description}`;

  if (NON_LATIN.test(text)) {
    return { language: null, allowed: false, reason: "script" };
  }

  const letters = text.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters.length < 8) {
    return { language: null, allowed: false, reason: "unknown" };
  }

  const pt = countMatches(text, PT_MARKERS);
  const frDe = countMatches(text, FR_DE_MARKERS);
  if (pt >= 2 || frDe >= 2) {
    return { language: null, allowed: false, reason: "markers" };
  }

  const es = countMatches(text, ES_MARKERS);
  if (es >= 2) {
    return { language: "es", allowed: true, reason: "latin_es" };
  }

  return { language: "en", allowed: true, reason: "latin_en" };
}
