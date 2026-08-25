import {
  YOUTUBE_MIN_CONTENT_SECONDS,
  YOUTUBE_SHORT_MAX_SECONDS,
} from "@/lib/youtube/constants";

/** Títulos tipo short/clickbait / hype vacío (ES+EN). */
const CLICKBAIT_TITLE =
  /(?:#shorts?\b|\/shorts\/|\bshorts\b)|(?:explained in \d+\s*seconds?)|(?:en \d+\s*segundos?)|(?:you won'?t believe)|(?:exposed!?)|(?:destroyed!?)|(?:slashes jobs)|(?:\$\d[\d,.]*\s*(?:billion|million))|(?:🔥{2,}|🚀{2,})|(?:must see!?|impresionante!?|te va a volar)|(?:day\s+\d{2,}\b.*agency)|(?:randomised into an AI)/i;

const HASHTAG_SPAM = /(?:#[\w\u00C0-\u024F]+){3,}/;

export function isShortFormVideo(input: {
  durationSeconds?: number | null;
  title?: string | null;
  description?: string | null;
}): boolean {
  const title = input.title ?? "";
  const description = input.description ?? "";
  if (/#shorts?\b/i.test(title) || /#shorts?\b/i.test(description)) return true;
  if (/\/shorts\//i.test(title) || /\bshorts\b/i.test(title)) return true;
  const dur = input.durationSeconds;
  if (dur != null && Number.isFinite(dur) && dur < YOUTUBE_SHORT_MAX_SECONDS) {
    return true;
  }
  return false;
}

/** Contenido demasiado corto para tutorial / novedad útil. */
export function isTooShortForRadar(durationSeconds?: number | null): boolean {
  if (durationSeconds == null || !Number.isFinite(durationSeconds)) return false;
  return durationSeconds < YOUTUBE_MIN_CONTENT_SECONDS;
}

export function looksLikeClickbaitTitle(title?: string | null): boolean {
  const t = (title ?? "").trim();
  if (!t) return true;
  if (CLICKBAIT_TITLE.test(t)) return true;
  if (HASHTAG_SPAM.test(t)) return true;
  const letters = t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  if (letters.length >= 12) {
    const upper = letters.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, "").length;
    if (upper / letters.length >= 0.7) return true;
  }
  return false;
}

export function shouldRejectVideoForRadar(input: {
  durationSeconds?: number | null;
  title?: string | null;
  description?: string | null;
}): boolean {
  if (isShortFormVideo(input)) return true;
  if (isTooShortForRadar(input.durationSeconds)) return true;
  if (looksLikeClickbaitTitle(input.title)) return true;
  return false;
}
