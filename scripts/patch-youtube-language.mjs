/**
 * Patch YouTube n8n collector: EN/ES content-language gate in Flatten,
 * persist language on upsert, pass-through in Score Videos.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-youtube-collector.json");
const wf = JSON.parse(readFileSync(path, "utf8"));

const flattenCode = `function parseDuration(iso) {
  if (!iso) return null;
  const m = /^PT(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?$/i.exec(String(iso));
  if (!m) return null;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}
const MIN_CONTENT = 180;
const ALLOWED_LANG = new Set(["en", "es"]);
const SEED_CHANNELS = new Set(["UC8LeXCWOalN8SxlrPcG-PaQ","UC4FHiPgS1KXkUMx3dxBUtPg","UCxPD7bsocoAMq8Dj18kmGyQ","UCX9NJ471o7Wie1DQe94RVIg","UCMn28O1sQGochG94HdlthbA","UCVsiHnTNORDqa9558-x9RSw","UCl5-lvQyfILb-l2abPk4Ntg","UCOTko-zmnQTcOxSRdg5_uOQ","UCy5znSnfMsDwaLlROnZ7Qbg"]);
const CLICKBAIT = /(?:#shorts?\\b|\\/shorts\\/|\\bshorts\\b)|(?:explained in \\d+\\s*seconds?)|(?:en \\d+\\s*segundos?)|(?:you won'?t believe)|(?:exposed!?)|(?:destroyed!?)|(?:slashes jobs)|(?:\\$\\d[\\d,.]*\\s*(?:billion|million))|(?:must see!?|impresionante!?|te va a volar)|(?:day\\s+\\d{2,}\\b.*agency)/i;
const HASHTAG_SPAM = /(?:#[\\w\\u00C0-\\u024F]+){3,}/;
const NON_LATIN = /[\\u0400-\\u04FF\\u0500-\\u052F\\u0600-\\u06FF\\u0900-\\u097F\\u0E00-\\u0E7F\\u3040-\\u30FF\\u3400-\\u9FFF\\uAC00-\\uD7AF]/u;
const PT_MARKERS = /\\b(?:você|voce|não|nao|também|tambem|muito|para o|com o|como fazer|tutorial de|hoje vamos|obrigad[oa]|olá|ola)\\b/i;
const ES_MARKERS = /\\b(?:qué|cómo|también|además|vamos a|hoy vamos|tutorial de|guía|guia|aprende|desarrollador(?:es)?|inteligencia artificial)\\b|[áéíóúñ¿¡]/i;
const FR_DE_MARKERS = /\\b(?:comment|pourquoi|aujourd'hui|tutoriel|nicht|wie man|für Entwickler)\\b|[àâçèêëïîôùûüÿœ]/i;
function normalizeLang(raw) {
  if (raw == null) return null;
  const t = String(raw).trim().toLowerCase();
  if (!t) return null;
  const primary = t.split(/[-_]/)[0] || "";
  if (!/^[a-z]{2,3}$/.test(primary)) return null;
  return primary;
}
function countMatches(text, re) {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  return (text.match(new RegExp(re.source, flags)) || []).length;
}
function resolveLang(snippet) {
  const tag = normalizeLang(snippet.defaultAudioLanguage) || normalizeLang(snippet.defaultLanguage);
  if (tag && ALLOWED_LANG.has(tag)) return { language: tag, allowed: true, reason: "api" };
  if (tag) return { language: null, allowed: false, reason: "api_other" };
  const title = snippet.title || "";
  const description = snippet.description || "";
  const text = title + "\\n" + description;
  if (NON_LATIN.test(text)) return { language: null, allowed: false, reason: "script" };
  const letters = text.replace(/[^A-Za-z\\u00C0-\\u024F]/g, "");
  if (letters.length < 8) return { language: null, allowed: false, reason: "unknown" };
  if (countMatches(text, PT_MARKERS) >= 2 || countMatches(text, FR_DE_MARKERS) >= 2) {
    return { language: null, allowed: false, reason: "markers" };
  }
  if (countMatches(text, ES_MARKERS) >= 2) return { language: "es", allowed: true, reason: "latin_es" };
  return { language: "en", allowed: true, reason: "latin_en" };
}
function rejectQuality(title, description, duration, channelId) {
  const t = title || "";
  const d = description || "";
  if ((duration != null && duration < MIN_CONTENT) || /#shorts?\\b/i.test(t) || /#shorts?\\b/i.test(d) || /\\bshorts\\b/i.test(t)) return true;
  if (SEED_CHANNELS.has(channelId)) return false;
  if (CLICKBAIT.test(t) || HASHTAG_SPAM.test(t)) return true;
  const letters = t.replace(/[^A-Za-z\\u00C0-\\u024F]/g, "");
  if (letters.length >= 12) {
    const upper = letters.replace(/[^A-Z\\u00C0-\\u00D6\\u00D8-\\u00DE]/g, "").length;
    if (upper / letters.length >= 0.7) return true;
  }
  return false;
}
const videos = [];
let rejectedQuality = 0;
let rejectedLanguage = 0;
let acceptedLanguage = 0;
const rejectedLanguageSamples = [];
for (const item of $input.all()) {
  const list = item.json.items || [];
  for (const v of list) {
    const id = v.id;
    const snippet = v.snippet || {};
    const stats = v.statistics || {};
    const duration = parseDuration(v.contentDetails && v.contentDetails.duration);
    const title = snippet.title || "";
    const description = snippet.description || "";
    const channelId = snippet.channelId || "";
    if (rejectQuality(title, description, duration, channelId)) {
      rejectedQuality += 1;
      continue;
    }
    const lang = resolveLang(snippet);
    if (!lang.allowed) {
      rejectedLanguage += 1;
      if (rejectedLanguageSamples.length < 5) {
        rejectedLanguageSamples.push({ videoId: id, title, reason: lang.reason });
      }
      continue;
    }
    acceptedLanguage += 1;
    videos.push({
      video_id: id,
      title,
      description,
      channel_id: channelId,
      channel_name: snippet.channelTitle || "",
      published_at: snippet.publishedAt || null,
      thumbnail_url: (snippet.thumbnails && (snippet.thumbnails.high || snippet.thumbnails.medium || snippet.thumbnails.default) || {}).url || null,
      duration_seconds: duration,
      video_format: "video",
      language: lang.language,
      views: Number(stats.viewCount || 0),
      likes: Number(stats.likeCount || 0),
      comments: Number(stats.commentCount || 0),
      tags: snippet.tags || []
    });
  }
}
const channelIds = [...new Set(videos.map((v) => v.channel_id).filter(Boolean))];
const videoIds = videos.map((v) => v.video_id);
return [{
  json: {
    videos,
    channel_ids: channelIds.join(","),
    video_ids: videoIds.join(","),
    count: videos.length,
    acceptedLanguage,
    rejectedLanguage,
    rejectedQuality,
    rejectedLanguageSamples
  }
}];`;

const flatten = wf.nodes.find((n) => n.name === "Flatten Videos");
if (!flatten) throw new Error("Flatten Videos node missing");
flatten.parameters.jsCode = flattenCode;

const score = wf.nodes.find((n) => n.name === "Score Videos");
if (!score) throw new Error("Score Videos node missing");
if (!score.parameters.jsCode.includes("language: v.language")) {
  score.parameters.jsCode = score.parameters.jsCode.replace(
    "channel_name: v.channel_name,",
    "channel_name: v.channel_name,\n    language: v.language || null,",
  );
}

const upsert = wf.nodes.find((n) => n.name === "Upsert radar_items");
if (!upsert) throw new Error("Upsert radar_items node missing");
const q = upsert.parameters.query;
if (!q.includes("'language'")) {
  upsert.parameters.query = q.replace(
    "'channel_name','thumbnail_url'",
    "'channel_name','language','thumbnail_url'",
  );
}

writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
console.log("Patched Flatten + Score + Upsert language gate in", path);
