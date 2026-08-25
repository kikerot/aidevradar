/**
 * Patch YouTube n8n collector: stronger shorts/clickbait filter,
 * tutorial-oriented queries, stricter Gemini prompt, provisional
 * relevance only for seed channels.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-youtube-collector.json");
const wf = JSON.parse(readFileSync(path, "utf8"));

const SEED_IDS = new Set([
  "UC8LeXCWOalN8SxlrPcG-PaQ",
  "UC4FHiPgS1KXkUMx3dxBUtPg",
  "UCxPD7bsocoAMq8Dj18kmGyQ",
  "UCX9NJ471o7Wie1DQe94RVIg",
  "UCMn28O1sQGochG94HdlthbA",
  "UCVsiHnTNORDqa9558-x9RSw",
  "UCl5-lvQyfILb-l2abPk4Ntg",
  "UCOTko-zmnQTcOxSRdg5_uOQ",
  "UCy5znSnfMsDwaLlROnZ7Qbg",
]);

const emitCode = `const queries = [
  'tutorial OR "how to" OR guía ("Claude Code" OR Cursor OR Copilot OR Codex)',
  '("agent skills" OR "Claude skills" OR MCP) (tutorial OR explainer OR "how to" OR guía)',
  '("Gemini" OR "OpenAI" OR Claude) (modelo OR model OR API) (novedades OR release OR tutorial OR "how to")',
  'n8n (tutorial OR "how to" OR guía OR MCP OR agent OR automatización OR automation)',
  '("local LLM" OR Ollama OR "coding agent") (tutorial OR setup OR "how to" OR guía)'
];
const seeds = [
  { channelId: 'UC8LeXCWOalN8SxlrPcG-PaQ', name: 'midudev' },
  { channelId: 'UC4FHiPgS1KXkUMx3dxBUtPg', name: 'HolaMundo' },
  { channelId: 'UCxPD7bsocoAMq8Dj18kmGyQ', name: 'MoureDev' },
  { channelId: 'UCMn28O1sQGochG94HdlthbA', name: 'Fazt Code' }
];
const keywordItems = queries.map((q) => ({ json: { q, hours: 48, maxResults: 25 } }));
const seedItems = seeds.map((s) => ({ json: { channelId: s.channelId, name: s.name, hours: 168, maxResults: 8 } }));
return keywordItems.concat(seedItems);`;

const flattenCode = `function parseDuration(iso) {
  if (!iso) return null;
  const m = /^PT(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?$/i.exec(String(iso));
  if (!m) return null;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}
const MIN_CONTENT = 180;
const CLICKBAIT = /(?:#shorts?\\b|\\/shorts\\/|\\bshorts\\b)|(?:explained in \\d+\\s*seconds?)|(?:en \\d+\\s*segundos?)|(?:you won'?t believe)|(?:exposed!?)|(?:destroyed!?)|(?:slashes jobs)|(?:\\$\\d[\\d,.]*\\s*(?:billion|million))|(?:must see!?|impresionante!?|te va a volar)|(?:day\\s+\\d{2,}\\b.*agency)/i;
const HASHTAG_SPAM = /(?:#[\\w\\u00C0-\\u024F]+){3,}/;
function reject(title, description, duration) {
  const t = title || "";
  const d = description || "";
  if ((duration != null && duration < MIN_CONTENT) || /#shorts?\\b/i.test(t) || /#shorts?\\b/i.test(d) || /\\bshorts\\b/i.test(t)) return true;
  if (CLICKBAIT.test(t) || HASHTAG_SPAM.test(t)) return true;
  const letters = t.replace(/[^A-Za-z\\u00C0-\\u024F]/g, "");
  if (letters.length >= 12) {
    const upper = letters.replace(/[^A-Z\\u00C0-\\u00D6\\u00D8-\\u00DE]/g, "").length;
    if (upper / letters.length >= 0.7) return true;
  }
  return false;
}
const videos = [];
for (const item of $input.all()) {
  const list = item.json.items || [];
  for (const v of list) {
    const id = v.id;
    const snippet = v.snippet || {};
    const stats = v.statistics || {};
    const duration = parseDuration(v.contentDetails && v.contentDetails.duration);
    const title = snippet.title || "";
    const description = snippet.description || "";
    if (reject(title, description, duration)) continue;
    videos.push({
      video_id: id,
      title,
      description,
      channel_id: snippet.channelId || "",
      channel_name: snippet.channelTitle || "",
      published_at: snippet.publishedAt || null,
      thumbnail_url: (snippet.thumbnails && (snippet.thumbnails.high || snippet.thumbnails.medium || snippet.thumbnails.default) || {}).url || null,
      duration_seconds: duration,
      video_format: "video",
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
    count: videos.length
  }
}];`;

const SYSTEM = `You are a technical content analyst for AI Development Radar.

Score ONLY long-form developer content (tutorials, explainers, demos, tooling news).
Reject Shorts, clickbait, hype, and generic consumer AI.

HIGH score (70-100) when the video teaches or announces something actionable, e.g.:
- how to use a new agent skill / Claude skill / Cursor rule
- new model release with developer impact (Gemini, Claude, GPT, local LLMs)
- new CLI / terminal agent / Codex workflow
- MCP servers, n8n + AI agents, automation for developers
- practical setup, comparison, or deep dive of AI coding tools

MEDIUM (40-69): useful review/news with some substance, little fluff.

LOW / ignore (0-39):
- Shorts or <3 minutes of empty hype
- clickbait titles, emoji spam, fake urgency
- consumer ChatGPT tips unrelated to software engineering
- agency sales / finance clickbait with AI keywords

If recommendation is "ignore", set developer_relevance_score <= 25.

Return JSON only:
{"developer_relevance_score":0,"summary":"","why_it_matters":"","main_topics":[],"content_type":"tutorial","recommendation":"watch"}

content_type: tutorial | explainer | demo | news | review | opinion | other
recommendation: must_watch | watch | optional | ignore
`;

const prepareLlmCode = `const SYSTEM = ${JSON.stringify(SYSTEM)};
const v = $json;
const prompt = [
  SYSTEM,
  "Title: " + v.name,
  "Channel: " + (v.channel_name || "unknown"),
  "DurationSeconds: " + (v.duration_seconds ?? "unknown"),
  "Tags: " + ((v.tags || []).join(", ") || "none"),
  "Description: " + String(v.description || "").slice(0, 1200)
].join("\\n");
return [{ json: Object.assign({}, v, { prompt }) }];`;

function patchNode(name, mutator) {
  const node = wf.nodes.find((n) => n.name === name);
  if (!node) throw new Error(`missing node ${name}`);
  mutator(node);
}

patchNode("Emit Search Queries", (n) => {
  n.parameters.jsCode = emitCode;
});

patchNode("Flatten Videos", (n) => {
  n.parameters.jsCode = flattenCode;
});

patchNode("Prepare LLM Prompt", (n) => {
  n.parameters.jsCode = prepareLlmCode;
});

patchNode("Score Videos", (n) => {
  let code = n.parameters.jsCode;
  // Provisional relevance only for seed channels (others stay null until Gemini).
  const from =
    "developer_relevance_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : 50,\n    developer_value_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : 50,";
  const to = `developer_relevance_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : (["UC8LeXCWOalN8SxlrPcG-PaQ","UC4FHiPgS1KXkUMx3dxBUtPg","UCxPD7bsocoAMq8Dj18kmGyQ","UCMn28O1sQGochG94HdlthbA"].includes(v.channel_id) ? 55 : null),
    developer_value_score: existing && existing.developer_relevance_score != null ? existing.developer_relevance_score : (["UC8LeXCWOalN8SxlrPcG-PaQ","UC4FHiPgS1KXkUMx3dxBUtPg","UCxPD7bsocoAMq8Dj18kmGyQ","UCMn28O1sQGochG94HdlthbA"].includes(v.channel_id) ? 55 : null),`;
  if (!code.includes("developer_relevance_score: existing")) {
    throw new Error("Score Videos relevance line missing");
  }
  // Handle both : 50 and : null variants
  code = code
    .replace(
      /developer_relevance_score: existing && existing\.developer_relevance_score != null \? existing\.developer_relevance_score : (?:50|null),/,
      to.split("\n")[0] + ",",
    )
    .replace(
      /developer_value_score: existing && existing\.developer_relevance_score != null \? existing\.developer_relevance_score : (?:50|null),/,
      to.split("\n")[1].trim(),
    );
  // needs_llm already on analyzed_at ideally
  if (!code.includes("needs_llm: !existing || !existing.analyzed_at")) {
    code = code.replace(
      /needs_llm: !existing \|\| existing\.developer_relevance_score == null,/,
      "needs_llm: !existing || !existing.analyzed_at,",
    );
  }
  n.parameters.jsCode = code;
});

patchNode("Parse Relevance", (n) => {
  let code = n.parameters.jsCode;
  // Force ignore path to keep scores low
  if (!code.includes("recommendation === \"ignore\"")) {
    // insert after relevance assignment
    code = code.replace(
      "const relevance = Math.max(0, Math.min(100, Number(parsed.developer_relevance_score) || 50));",
      `let relevance = Math.max(0, Math.min(100, Number(parsed.developer_relevance_score) || 50));
const rec = String(parsed.recommendation || "watch");
if (rec === "ignore") relevance = Math.min(relevance, 25);
if ((src.duration_seconds || 0) > 0 && src.duration_seconds < 180) relevance = Math.min(relevance, 20);`,
    );
  }
  n.parameters.jsCode = code;
});

writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
console.log("patched", path);
console.log("seeds referenced", [...SEED_IDS].length);
