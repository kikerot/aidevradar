import { writeFileSync } from "node:fs";

const SUPABASE = "https://jtzloboioxxgodeurlvr.supabase.co/rest/v1";
const CRED = {
  supabaseApi: { id: "a1b5e700-4768-4967-9861-60f4c1ec0f68", name: "Supabase Radar" },
};

function httpSupabase(id, name, position, extra = {}) {
  return {
    parameters: {
      url: extra.url,
      authentication: "predefinedCredentialType",
      nodeCredentialType: "supabaseApi",
      sendQuery: extra.sendQuery !== false,
      queryParameters: extra.queryParameters,
      sendHeaders: extra.sendHeaders,
      headerParameters: extra.headerParameters,
      sendBody: extra.sendBody,
      specifyBody: extra.specifyBody,
      jsonBody: extra.jsonBody,
      method: extra.method,
      options: extra.options ?? { timeout: 30000, response: { response: { responseFormat: "json" } } },
    },
    id,
    name,
    type: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    position,
    alwaysOutputData: true,
    continueOnFail: true,
    credentials: CRED,
  };
}

const emitQueries = `const queries = [
  'AI coding OR "coding agents" OR "Claude Code" OR "Cursor AI"',
  'MCP OR "Model Context Protocol" OR "agent skills"',
  '"OpenAI Codex" OR "OpenAI API" OR "Gemini coding" OR "Claude API"',
  '"local LLM" OR "LLM coding" OR "AI developer tools"',
  '"AI software development" OR "AI developer workflow" OR "AI programming" OR "AI automation"'
];
return queries.map((q) => ({ json: { q } }));`;

const collectIds = `const ids = [];
const seen = new Set();
for (const item of $input.all()) {
  const payload = item.json || {};
  const list = payload.items || payload.data?.items || [];
  for (const row of list) {
    const id = row.id && row.id.videoId ? row.id.videoId : null;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
}
const chunks = [];
for (let i = 0; i < ids.length; i += 50) {
  chunks.push({ json: { ids: ids.slice(i, i + 50).join(",") } });
}
return chunks.length ? chunks : [{ json: { ids: "" } }];`;

const flattenVideos = `function parseDuration(iso) {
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

const scoreCode = `const COMMENT_WEIGHT = 4;
const IMPACT_W = { vph: 0.30, growth: 0.20, engagement: 0.15, channel: 0.15, recency: 0.10, relevance: 0.10 };
const RADAR_W = { impact: 0.60, relevance: 0.40 };
const CAP = { vph: 20000, vel: 15000, eng: 8, channelX: 10, recencyH: 48 };
const BREAKOUT = { radar: 95, vph: 8000, accel: 2500, channelX: 5, eng: 0.06 };
const BEST = { relevance: 90, impactMax: 88, radar: 70 };

function clamp(n, min, max) { n = Number(n); if (!Number.isFinite(n)) return min; return Math.min(max, Math.max(min, n)); }
function round2(n) { return Math.round(n * 100) / 100; }
function logScore(value, cap) {
  if (value == null || value <= 0 || cap <= 0) return 0;
  return clamp((Math.log(1 + value) / Math.log(1 + cap)) * 100, 0, 100);
}
function hoursBetween(a, b) {
  if (!a || !b) return null;
  const h = (new Date(a).getTime() - new Date(b).getTime()) / 3600000;
  if (!Number.isFinite(h) || h <= 0) return null;
  return Math.max(h, 0.25);
}

const payload = $('Flatten Videos').first().json || {};
const videos = payload.videos || [];
const existingRows = (() => { try { const j = $('Get Existing Videos').first().json; return Array.isArray(j) ? j : (j.data || []); } catch (e) { return []; } })();
const baselineRows = (() => { try { const j = $('Get Channel Baselines').first().json; return Array.isArray(j) ? j : (j.data || []); } catch (e) { return []; } })();
const snapRows = (() => { try { const j = $('Get Snapshots').first().json; return Array.isArray(j) ? j : (j.data || []); } catch (e) { return []; } })();
const channelRows = (() => { try { const j = $('YouTube Channels').first().json; return (j.items || []); } catch (e) { return []; } })();

const existingByExt = new Map(existingRows.map((r) => [r.external_id, r]));
const baselineByCh = new Map(baselineRows.map((r) => [r.channel_id, r]));
const snapsByItem = new Map();
for (const s of snapRows) {
  if (!snapsByItem.has(s.item_id)) snapsByItem.set(s.item_id, []);
  snapsByItem.get(s.item_id).push(s);
}
const channelStats = new Map();
for (const ch of channelRows) {
  const st = ch.statistics || {};
  const subs = Number(st.subscriberCount || 0);
  const vcount = Number(st.videoCount || 0);
  const views = Number(st.viewCount || 0);
  channelStats.set(ch.id, {
    channel_name: (ch.snippet && ch.snippet.title) || null,
    subscriber_count: subs,
    video_count: vcount,
    channel_views: views,
    avg: vcount > 0 ? views / vcount : null
  });
}

const now = new Date().toISOString();
const prepared = [];
const baselinesOut = [];
const seenCh = new Set();

for (const v of videos) {
  const existing = existingByExt.get(v.video_id);
  const snaps = existing ? (snapsByItem.get(existing.id) || []).sort((a, b) => String(b.captured_at).localeCompare(String(a.captured_at))) : [];
  const prev = snaps[0] || null;
  const prev2 = snaps[1] || null;
  const hours = hoursBetween(now, v.published_at) || 0.25;
  const vph = v.views / hours;
  const viewsGained = prev && prev.views != null ? v.views - Number(prev.views) : null;
  const growthH = prev ? hoursBetween(now, prev.captured_at) : null;
  const velocity = viewsGained != null && growthH ? viewsGained / growthH : null;
  const prevVelH = prev && prev2 ? hoursBetween(prev.captured_at, prev2.captured_at) : null;
  const prevVel = prev && prev2 && prevVelH ? (Number(prev.views) - Number(prev2.views)) / prevVelH : null;
  const accel = velocity != null && prevVel != null ? velocity - prevVel : null;
  const engagement = v.views > 0 ? (v.likes + v.comments * COMMENT_WEIGHT) / v.views : null;
  const ch = channelStats.get(v.channel_id);
  const cached = baselineByCh.get(v.channel_id);
  const baseline = Number((cached && cached.baseline_views) || (ch && ch.avg) || 0) || null;
  const channelX = baseline ? v.views / baseline : null;
  const relevance = Number((existing && existing.developer_relevance_score) || 50);

  const recency = clamp(((CAP.recencyH - hours) / CAP.recencyH) * 100, 0, 100);
  const growthScore = velocity == null ? logScore(vph, CAP.vph) * 0.5 : (logScore(Math.max(velocity, 0), CAP.vel) * 0.65 + clamp(50 + Math.tanh((accel || 0) / 4000) * 50, 0, 100) * 0.35);
  const impact = round2(
    logScore(vph, CAP.vph) * IMPACT_W.vph +
    growthScore * IMPACT_W.growth +
    logScore(engagement == null ? 0 : engagement * 100, CAP.eng) * IMPACT_W.engagement +
    (channelX == null ? 35 : logScore(channelX, CAP.channelX)) * IMPACT_W.channel +
    recency * IMPACT_W.recency +
    clamp(relevance, 0, 100) * IMPACT_W.relevance
  );
  const radar = round2(impact * RADAR_W.impact + relevance * RADAR_W.relevance);
  const exceptional = (vph >= BREAKOUT.vph) || ((accel || 0) >= BREAKOUT.accel) || ((channelX || 0) >= BREAKOUT.channelX) || ((engagement || 0) >= BREAKOUT.eng);
  const isBreakout = radar >= BREAKOUT.radar && exceptional;
  const bestExplanation = !isBreakout && relevance >= BEST.relevance && impact <= BEST.impactMax && radar >= BEST.radar;

  if (v.channel_id && !seenCh.has(v.channel_id) && !cached) {
    seenCh.add(v.channel_id);
    baselinesOut.push({
      channel_id: v.channel_id,
      channel_name: v.channel_name,
      subscriber_count: ch ? ch.subscriber_count : null,
      video_count: ch ? ch.video_count : null,
      channel_views: ch ? ch.channel_views : null,
      baseline_views: ch && ch.avg ? round2(ch.avg) : null,
      sample_size: ch ? ch.video_count : null,
      baseline_method: "channel_average",
      computed_at: now,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
    });
  }

  prepared.push({
    name: v.title,
    type: "video",
    source: "youtube",
    url: "https://www.youtube.com/watch?v=" + v.video_id,
    description: (v.description || "").slice(0, 1800),
    external_id: v.video_id,
    video_id: v.video_id,
    channel_id: v.channel_id,
    channel_name: v.channel_name,
    language: v.language || null,
    thumbnail_url: v.thumbnail_url,
    duration_seconds: v.duration_seconds,
    video_format: "video",
    published_at: v.published_at,
    views: v.views,
    likes: v.likes,
    comments: v.comments,
    views_per_hour: round2(vph),
    views_gained: viewsGained,
    growth_velocity: velocity == null ? null : round2(velocity),
    acceleration: accel == null ? null : round2(accel),
    engagement_rate: engagement == null ? null : round2(engagement * 1000000) / 1000000,
    channel_subscribers: ch ? ch.subscriber_count : (cached && cached.subscriber_count) || null,
    channel_baseline_views: baseline,
    channel_relative_performance: channelX == null ? null : round2(channelX),
    youtube_impact_score: impact,
    developer_relevance_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : null,
    developer_value_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : null,
    trend_score: impact,
    is_breakout: isBreakout,
    best_explanation: bestExplanation,
    last_seen: now,
    tags: v.tags,
    needs_llm: !existing || existing.developer_relevance_score == null,
    existing_id: existing ? existing.id : null
  });
}

prepared.sort((a, b) => (b.youtube_impact_score || 0) - (a.youtube_impact_score || 0));
return [{ json: { items: prepared, baselines: baselinesOut.filter((b) => b.baseline_views), llm_candidates: prepared.filter((p) => p.needs_llm).slice(0, 15) } }];`;

const splitItems = `const data = $json.items || [];
return data.map((row) => ({ json: row }));`;

const splitBaselines = `const data = $('Score Videos').first().json.baselines || [];
return data.length ? data.map((row) => ({ json: row })) : [{ json: { skip: true } }];`;

const splitLlm = `const data = $('Score Videos').first().json.llm_candidates || [];
return data.length ? data.map((row) => ({ json: row })) : [];`;

const geminiBody = `={{ JSON.stringify({ contents: [{ role: 'user', parts: [{ text: $json.prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } } }) }}`;

const prepareLlm = `const SYSTEM = ${JSON.stringify(`You are a technical content analyst for AI Development Radar.

Evaluate whether this YouTube video is useful for software developers
following AI development tools, coding agents, LLMs, MCP, APIs,
automation and open-source AI.

Do not reward clickbait or general AI consumer content.

Return JSON only:
{"developer_relevance_score":0,"summary":"","why_it_matters":"","main_topics":[],"content_type":"tutorial","recommendation":"watch"}

content_type: tutorial | explainer | demo | news | review | opinion | other
recommendation: must_watch | watch | optional | ignore
`)};
const v = $json;
const prompt = [
  SYSTEM,
  "Title: " + v.name,
  "Channel: " + (v.channel_name || "unknown"),
  "Tags: " + ((v.tags || []).join(", ") || "none"),
  "Description: " + String(v.description || "").slice(0, 1200)
].join("\\n");
return [{ json: Object.assign({}, v, { prompt }) }];`;

const parseLlm = `const err = $json.error?.message || $json.promptFeedback?.blockReason || "";
const parts = $json.candidates?.[0]?.content?.parts || [];
const content = parts.map((p) => p.text || "").join("");
const src = $('Prepare LLM Prompt').item.json;
if (!content) return [{ json: Object.assign({}, src, { llm_failed: true }) }];
let parsed;
try { parsed = JSON.parse(content); } catch (e) {
  const start = content.indexOf("{"); const end = content.lastIndexOf("}");
  parsed = start >= 0 ? JSON.parse(content.slice(start, end + 1)) : {};
}
const relevance = Math.max(0, Math.min(100, Number(parsed.developer_relevance_score) || 50));
const impact = Number(src.youtube_impact_score) || 0;
const radar = Math.round((impact * 0.60 + relevance * 0.40) * 100) / 100;
const exceptional = (src.views_per_hour || 0) >= 8000 || (src.acceleration || 0) >= 2500 || (src.channel_relative_performance || 0) >= 5 || (src.engagement_rate || 0) >= 0.06;
const isBreakout = radar >= 95 && exceptional;
const bestExplanation = !isBreakout && relevance >= 90 && impact <= 88 && radar >= 70;
return [{ json: Object.assign({}, src, {
  developer_relevance_score: relevance,
  developer_value_score: relevance,
  ai_summary: parsed.summary || null,
  why_it_matters: parsed.why_it_matters || null,
  video_content_type: parsed.content_type || null,
  video_recommendation: parsed.recommendation || null,
  main_use_cases: parsed.main_topics || null,
  recommendation: parsed.recommendation === "must_watch" || parsed.recommendation === "watch" ? "try" : parsed.recommendation === "ignore" ? "ignore" : "watch",
  analyzed_at: new Date().toISOString(),
  radar_score: radar,
  is_breakout: isBreakout,
  best_explanation: bestExplanation,
  llm_failed: false
}) }];`;

const workflow = {
  id: "aiRadarYoutubeCollector",
  name: "AI Radar — YouTube Collector",
  active: false,
  nodes: [
    {
      parameters: {
        content: "## AI Radar — YouTube Collector\\n\\nCada 3h. YouTube Data API v3 (Search + videos.list + channels.list).\\n\\n1. Crea API key en Google Cloud (YouTube Data API v3).\\n2. Pon `YOUTUBE_API_KEY` en `.env` de la raíz (n8n la lee). NUNCA `NEXT_PUBLIC_`.\\n3. Credencial Supabase Radar, igual que los otros collectors.\\n4. Gemini (`GEMINI_API_KEY`) clasifica solo el top 15 por Impact.\\n\\nSi YouTube falla, el workflow no debe tumbar el Daily Radar: continueOnFail está activo.\\n\\nShorts (<90s o #shorts) se excluyen del ranking.\\nBaseline de canal: caché 7 días; fallback viewCount/videoCount.\\nAlgoritmo: `ai-development-radar/lib/youtube/scores.ts`.\\nDocs: `docs/youtube-radar-n8n.md`.",
        height: 520,
        width: 420,
        color: 4,
      },
      id: "note-setup",
      name: "Setup",
      type: "n8n-nodes-base.stickyNote",
      typeVersion: 1,
      position: [-480, 80],
    },
    { parameters: {}, id: "manual-trigger", name: "When clicking Test workflow", type: "n8n-nodes-base.manualTrigger", typeVersion: 1, position: [0, 200] },
    {
      parameters: { rule: { interval: [{ field: "hours", hoursInterval: 3 }] } },
      id: "schedule-trigger",
      name: "Schedule Trigger",
      type: "n8n-nodes-base.scheduleTrigger",
      typeVersion: 1.2,
      position: [0, 420],
    },
    { parameters: { jsCode: emitQueries }, id: "emit-queries", name: "Emit Search Queries", type: "n8n-nodes-base.code", typeVersion: 2, position: [260, 300] },
    {
      parameters: {
        method: "GET",
        url: "https://www.googleapis.com/youtube/v3/search",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "key", value: "={{ $env.YOUTUBE_API_KEY }}" },
            { name: "part", value: "snippet" },
            { name: "type", value: "video" },
            { name: "maxResults", value: "25" },
            { name: "order", value: "date" },
            { name: "publishedAfter", value: "={{ $now.minus({ hours: 48 }).toISO() }}" },
            { name: "q", value: "={{ $json.q }}" },
          ],
        },
        options: { timeout: 25000, response: { response: { responseFormat: "json" } } },
      },
      id: "yt-search",
      name: "YouTube Search",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [520, 300],
      alwaysOutputData: true,
      continueOnFail: true,
    },
    { parameters: { jsCode: collectIds, mode: "runOnceForAllItems" }, id: "collect-ids", name: "Collect Video IDs", type: "n8n-nodes-base.code", typeVersion: 2, position: [780, 300] },
    {
      parameters: {
        method: "GET",
        url: "https://www.googleapis.com/youtube/v3/videos",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "key", value: "={{ $env.YOUTUBE_API_KEY }}" },
            { name: "part", value: "snippet,contentDetails,statistics" },
            { name: "id", value: "={{ $json.ids }}" },
            { name: "maxResults", value: "50" },
          ],
        },
        options: { timeout: 25000, response: { response: { responseFormat: "json" } } },
      },
      id: "yt-videos",
      name: "YouTube Videos",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1040, 300],
      alwaysOutputData: true,
      continueOnFail: true,
    },
    { parameters: { jsCode: flattenVideos, mode: "runOnceForAllItems" }, id: "flatten-videos", name: "Flatten Videos", type: "n8n-nodes-base.code", typeVersion: 2, position: [1300, 300] },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "loose", version: 2 },
          conditions: [{ id: "has-videos", leftValue: "={{ $json.count }}", rightValue: 0, operator: { type: "number", operation: "gt" } }],
          combinator: "and",
        },
        looseTypeValidation: true,
      },
      id: "has-videos",
      name: "Has Videos",
      type: "n8n-nodes-base.filter",
      typeVersion: 2.2,
      position: [1540, 300],
    },
    {
      parameters: {
        url: `${SUPABASE}/radar_items`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "select", value: "id,external_id,analyzed_at,developer_relevance_score,channel_id" },
            { name: "source", value: "eq.youtube" },
            { name: "external_id", value: "={{ 'in.(' + $json.video_ids + ')' }}" },
          ],
        },
        options: { timeout: 20000, response: { response: { responseFormat: "json", outputPropertyName: "data" } } },
      },
      id: "get-existing",
      name: "Get Existing Videos",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1780, 160],
      alwaysOutputData: true,
      continueOnFail: true,
      credentials: CRED,
    },
    {
      parameters: {
        url: `${SUPABASE}/youtube_channel_baselines`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "select", value: "channel_id,baseline_views,subscriber_count,expires_at,baseline_method" },
            { name: "channel_id", value: "={{ 'in.(' + $json.channel_ids + ')' }}" },
          ],
        },
        options: { timeout: 20000, response: { response: { responseFormat: "json", outputPropertyName: "data" } } },
      },
      id: "get-baselines",
      name: "Get Channel Baselines",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1780, 300],
      alwaysOutputData: true,
      continueOnFail: true,
      credentials: CRED,
    },
    {
      parameters: {
        method: "GET",
        url: "https://www.googleapis.com/youtube/v3/channels",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "key", value: "={{ $env.YOUTUBE_API_KEY }}" },
            { name: "part", value: "snippet,statistics" },
            { name: "id", value: "={{ String($json.channel_ids || '').split(',').slice(0,50).join(',') }}" },
            { name: "maxResults", value: "50" },
          ],
        },
        options: { timeout: 25000, response: { response: { responseFormat: "json" } } },
      },
      id: "yt-channels",
      name: "YouTube Channels",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1780, 440],
      alwaysOutputData: true,
      continueOnFail: true,
    },
    {
      parameters: {
        url: `${SUPABASE}/radar_video_snapshots`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendQuery: true,
        queryParameters: {
          parameters: [
            { name: "select", value: "item_id,captured_at,views,likes,comments" },
            { name: "order", value: "captured_at.desc" },
            { name: "limit", value: "500" },
          ],
        },
        options: { timeout: 20000, response: { response: { responseFormat: "json", outputPropertyName: "data" } } },
      },
      id: "get-snaps",
      name: "Get Snapshots",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1780, 580],
      alwaysOutputData: true,
      continueOnFail: true,
      credentials: CRED,
    },
    {
      parameters: { mode: "chooseBranch", chooseBranchMode: "waitForAll", useDataOfInput: 1, numberInputs: 4 },
      id: "wait-context",
      name: "Wait Context",
      type: "n8n-nodes-base.merge",
      typeVersion: 3.2,
      position: [2060, 360],
    },
    { parameters: { jsCode: scoreCode, mode: "runOnceForAllItems" }, id: "score-videos", name: "Score Videos", type: "n8n-nodes-base.code", typeVersion: 2, position: [2320, 360] },
    { parameters: { jsCode: splitItems }, id: "split-items", name: "Split Items", type: "n8n-nodes-base.code", typeVersion: 2, position: [2580, 240] },
    {
      parameters: {
        method: "POST",
        url: `${SUPABASE}/radar_items?on_conflict=source,external_id`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "Prefer", value: "resolution=merge-duplicates,return=representation" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify({ name: $json.name, type: $json.type, source: $json.source, url: $json.url, description: $json.description, external_id: $json.external_id, video_id: $json.video_id, channel_id: $json.channel_id, channel_name: $json.channel_name, language: $json.language, thumbnail_url: $json.thumbnail_url, duration_seconds: $json.duration_seconds, video_format: $json.video_format, published_at: $json.published_at, views: $json.views, likes: $json.likes, comments: $json.comments, views_per_hour: $json.views_per_hour, views_gained: $json.views_gained, growth_velocity: $json.growth_velocity, acceleration: $json.acceleration, engagement_rate: $json.engagement_rate, channel_subscribers: $json.channel_subscribers, channel_baseline_views: $json.channel_baseline_views, channel_relative_performance: $json.channel_relative_performance, youtube_impact_score: $json.youtube_impact_score, developer_relevance_score: $json.developer_relevance_score, developer_value_score: $json.developer_value_score, trend_score: $json.trend_score, is_breakout: $json.is_breakout, best_explanation: $json.best_explanation, last_seen: $json.last_seen }) }}",
        options: {},
      },
      id: "upsert-items",
      name: "Upsert radar_items",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [2840, 240],
      continueOnFail: true,
      credentials: CRED,
    },
    {
      parameters: {
        method: "POST",
        url: `${SUPABASE}/radar_video_snapshots?on_conflict=item_id,snapshot_hour`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "Prefer", value: "resolution=merge-duplicates,return=representation" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify({ item_id: Array.isArray($json) ? $json[0].id : $json.id, captured_at: $now.toISO(), views: $('Split Items').item.json.views, likes: $('Split Items').item.json.likes, comments: $('Split Items').item.json.comments }) }}",
        options: {},
      },
      id: "upsert-snaps",
      name: "Save Snapshots",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [3100, 240],
      continueOnFail: true,
      credentials: CRED,
    },
    {
      parameters: {
        method: "POST",
        url: `${SUPABASE}/radar_metrics?on_conflict=item_id,metric_date`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "Prefer", value: "resolution=merge-duplicates" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify({ item_id: Array.isArray($json) ? $json[0].item_id : ($json.item_id || (Array.isArray($('Upsert radar_items').item.json) ? $('Upsert radar_items').item.json[0].id : $('Upsert radar_items').item.json.id)), metric_date: $now.setZone('Europe/Madrid').toFormat('yyyy-MM-dd'), views: $('Split Items').item.json.views, likes: $('Split Items').item.json.likes, comments: $('Split Items').item.json.comments, captured_at: $now.toISO() }) }}",
        options: {},
      },
      id: "upsert-metrics",
      name: "Save Daily Metrics",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [3360, 240],
      continueOnFail: true,
      credentials: CRED,
    },
    { parameters: { jsCode: splitBaselines, mode: "runOnceForAllItems" }, id: "split-baselines", name: "Split Baselines", type: "n8n-nodes-base.code", typeVersion: 2, position: [2580, 480] },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "loose", version: 2 },
          conditions: [{ id: "has-ch", leftValue: "={{ $json.skip }}", rightValue: true, operator: { type: "boolean", operation: "notEquals" } }],
          combinator: "and",
        },
        looseTypeValidation: true,
      },
      id: "filter-baselines",
      name: "Filter Baselines",
      type: "n8n-nodes-base.filter",
      typeVersion: 2.2,
      position: [2840, 480],
    },
    {
      parameters: {
        method: "POST",
        url: `${SUPABASE}/youtube_channel_baselines?on_conflict=channel_id`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "Prefer", value: "resolution=merge-duplicates" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify($json) }}",
        options: {},
      },
      id: "upsert-baselines",
      name: "Upsert Baselines",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [3100, 480],
      continueOnFail: true,
      credentials: CRED,
    },
    { parameters: { jsCode: splitLlm, mode: "runOnceForAllItems" }, id: "split-llm", name: "Split LLM Candidates", type: "n8n-nodes-base.code", typeVersion: 2, position: [2580, 640] },
    { parameters: { jsCode: prepareLlm }, id: "prepare-llm", name: "Prepare LLM Prompt", type: "n8n-nodes-base.code", typeVersion: 2, position: [2840, 640] },
    {
      parameters: {
        method: "POST",
        url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "x-goog-api-key", value: "={{ $env.GEMINI_API_KEY }}" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: geminiBody,
        options: { timeout: 120000 },
      },
      id: "gemini-relevance",
      name: "Gemini Relevance",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [3100, 640],
      continueOnFail: true,
      retryOnFail: true,
      maxTries: 2,
    },
    { parameters: { jsCode: parseLlm }, id: "parse-llm", name: "Parse Relevance", type: "n8n-nodes-base.code", typeVersion: 2, position: [3360, 640] },
    {
      parameters: {
        method: "PATCH",
        url: `={{ '${SUPABASE}/radar_items?source=eq.youtube&external_id=eq.' + $json.external_id }}`,
        authentication: "predefinedCredentialType",
        nodeCredentialType: "supabaseApi",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "Content-Type", value: "application/json" },
            { name: "Prefer", value: "return=minimal" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: "={{ JSON.stringify({ developer_relevance_score: $json.developer_relevance_score, developer_value_score: $json.developer_value_score, ai_summary: $json.ai_summary, why_it_matters: $json.why_it_matters, video_content_type: $json.video_content_type, video_recommendation: $json.video_recommendation, recommendation: $json.recommendation, analyzed_at: $json.analyzed_at, is_breakout: $json.is_breakout, best_explanation: $json.best_explanation, main_use_cases: $json.main_use_cases }) }}",
        options: {},
      },
      id: "patch-analysis",
      name: "Patch Analysis",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [3620, 640],
      continueOnFail: true,
      credentials: CRED,
    },
  ],
  connections: {
    "When clicking Test workflow": { main: [[{ node: "Emit Search Queries", type: "main", index: 0 }]] },
    "Schedule Trigger": { main: [[{ node: "Emit Search Queries", type: "main", index: 0 }]] },
    "Emit Search Queries": { main: [[{ node: "YouTube Search", type: "main", index: 0 }]] },
    "YouTube Search": { main: [[{ node: "Collect Video IDs", type: "main", index: 0 }]] },
    "Collect Video IDs": { main: [[{ node: "YouTube Videos", type: "main", index: 0 }]] },
    "YouTube Videos": { main: [[{ node: "Flatten Videos", type: "main", index: 0 }]] },
    "Flatten Videos": { main: [[{ node: "Has Videos", type: "main", index: 0 }]] },
    "Has Videos": {
      main: [
        [
          { node: "Get Existing Videos", type: "main", index: 0 },
          { node: "Get Channel Baselines", type: "main", index: 0 },
          { node: "YouTube Channels", type: "main", index: 0 },
          { node: "Get Snapshots", type: "main", index: 0 },
        ],
      ],
    },
    "Get Existing Videos": { main: [[{ node: "Wait Context", type: "main", index: 0 }]] },
    "Get Channel Baselines": { main: [[{ node: "Wait Context", type: "main", index: 1 }]] },
    "YouTube Channels": { main: [[{ node: "Wait Context", type: "main", index: 2 }]] },
    "Get Snapshots": { main: [[{ node: "Wait Context", type: "main", index: 3 }]] },
    "Wait Context": { main: [[{ node: "Score Videos", type: "main", index: 0 }]] },
    "Score Videos": {
      main: [
        [
          { node: "Split Items", type: "main", index: 0 },
          { node: "Split Baselines", type: "main", index: 0 },
          { node: "Split LLM Candidates", type: "main", index: 0 },
        ],
      ],
    },
    "Split Items": { main: [[{ node: "Upsert radar_items", type: "main", index: 0 }]] },
    "Upsert radar_items": { main: [[{ node: "Save Snapshots", type: "main", index: 0 }]] },
    "Save Snapshots": { main: [[{ node: "Save Daily Metrics", type: "main", index: 0 }]] },
    "Split Baselines": { main: [[{ node: "Filter Baselines", type: "main", index: 0 }]] },
    "Filter Baselines": { main: [[{ node: "Upsert Baselines", type: "main", index: 0 }]] },
    "Split LLM Candidates": { main: [[{ node: "Prepare LLM Prompt", type: "main", index: 0 }]] },
    "Prepare LLM Prompt": { main: [[{ node: "Gemini Relevance", type: "main", index: 0 }]] },
    "Gemini Relevance": { main: [[{ node: "Parse Relevance", type: "main", index: 0 }]] },
    "Parse Relevance": { main: [[{ node: "Patch Analysis", type: "main", index: 0 }]] },
  },
  settings: { executionOrder: "v1", timezone: "Europe/Madrid" },
  pinData: {},
  meta: { templateCredsSetupCompleted: false },
  tags: [],
};

writeFileSync(new URL("../n8n/ai-radar-youtube-collector.json", import.meta.url), JSON.stringify(workflow, null, 2));
console.log("wrote n8n/ai-radar-youtube-collector.json");
