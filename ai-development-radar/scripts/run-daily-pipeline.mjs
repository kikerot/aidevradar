/**
 * Standalone port of the n8n daily pipeline (collectors + builder + translation).
 * Writes directly to Supabase (production), no n8n required.
 *
 * Run from ai-development-radar/:
 *   node --env-file=../.env --env-file=.env.local scripts/run-daily-pipeline.mjs
 *   node ... --dry-run        # fetch + build prompt, but do NOT write
 *   node ... --skip-translate # collectors + builder only
 *   MCP_MAX_PAGES=1           # cap MCP registry pages per run (100 servers/page, default 3)
 */
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const SKIP_TRANSLATE = process.argv.includes("--skip-translate");

const DB = process.env.DATABASE_URL;
if (!DRY_RUN && (!DB || /localhost|127\.0\.0\.1/.test(DB))) {
  throw new Error("DATABASE_URL must point to Supabase (production), not localhost.");
}

const sql = postgres(DB, { max: 4, prepare: false, connect_timeout: 20 });

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const SKILLS_PROXY_URL = process.env.SKILLS_PROXY_URL || "https://aidevradar.com";
const RADAR_PROXY_SECRET = process.env.RADAR_PROXY_SECRET || process.env.REVALIDATE_SECRET;
if (!GITHUB_TOKEN && !DRY_RUN) throw new Error("Missing GITHUB_TOKEN");
if (!GEMINI_API_KEY && !DRY_RUN) throw new Error("Missing GEMINI_API_KEY");

// --- helpers (Madrid date + SQL escaping identical to n8n) ---
const madridDate = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const madridTitle = () =>
  new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "long", year: "numeric" }).format(new Date());
const daysAgo = (n) => {
  const d = new Date(Date.now() - n * 86400000);
  return d.toISOString().slice(0, 10);
};

function esc(v) {
  if (v === null || v === undefined || v === "") return "NULL";
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (Array.isArray(v) || typeof v === "object") return "'" + JSON.stringify(v).replace(/'/g, "''") + "'::jsonb";
  return "'" + String(v).replace(/'/g, "''") + "'";
}

async function upsertItems(item) {
  const rows = await sql.unsafe(
    `INSERT INTO public.radar_items (${Object.keys(item).join(",")})
     VALUES (${Object.values(item).map(esc).join(",")})
     ON CONFLICT (source, external_id) DO UPDATE SET
     ${Object.keys(item).filter((c) => c !== "source" && c !== "external_id").map((c) => c + "=EXCLUDED." + c).join(",")}
     RETURNING id`,
  );
  return Array.isArray(rows) ? rows[0].id : rows.id;
}

function upsertMetrics(itemId, metric) {
  const cols = Object.keys(metric);
  const vals = cols.map((c) => (c === "metric_date" ? `'${metric[c]}'::date` : esc(metric[c])));
  const values = [`'${itemId}'::uuid`, ...vals];
  const updates = cols.filter((c) => c !== "metric_date").map((c) => c + "=EXCLUDED." + c);
  return sql.unsafe(
    `INSERT INTO public.radar_metrics (item_id, ${cols.join(",")})
     VALUES (${values.join(",")})
     ON CONFLICT (item_id, metric_date) DO UPDATE SET ${updates.join(",")}`,
  );
}

// ================= GITHUB COLLECTOR =================
async function githubCollector() {
  const q = `topic:llm created:>${daysAgo(30)} stars:>=25`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=25`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10" } });
  if (!res.ok) throw new Error(`GitHub search HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const items = data.items || [];
  const md = madridDate();
  let count = 0;
  for (const repo of items) {
    if (DRY_RUN) { count++; continue; }
    const id = await upsertItems({
      name: repo.full_name,
      type: "repo",
      source: "github",
      url: repo.html_url,
      external_id: repo.full_name,
      description: repo.description ?? null,
      stars: repo.stargazers_count ?? null,
      downloads: null,
      forks: repo.forks_count ?? null,
      language: repo.language ?? null,
      last_seen: new Date().toISOString(),
    });
    await upsertMetrics(id, { metric_date: md, stars: repo.stargazers_count ?? null, forks: repo.forks_count ?? null });
    count++;
  }
  return count;
}

// ================= SKILLS COLLECTOR =================
async function skillsCollector() {
  const url = `${SKILLS_PROXY_URL.replace(/\/$/, "")}/api/skills?view=trending&per_page=100`;
  const res = await fetch(url, { headers: { "x-radar-secret": RADAR_PROXY_SECRET } });
  if (!res.ok) throw new Error(`Skills HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const items = (data?.data || []).filter((it) => it.isDuplicate !== true);
  const md = madridDate();
  let count = 0;
  for (const s of items) {
    if (DRY_RUN) { count++; continue; }
    const id = await upsertItems({
      name: s.name,
      type: "skill",
      source: "skills.sh",
      url: s.url ?? null,
      external_id: s.id,
      installs: s.installs ?? null,
      install_url: s.installUrl ?? null,
      source_type: s.sourceType ?? null,
      is_duplicate: s.isDuplicate || false,
      last_seen: new Date().toISOString(),
    });
    await upsertMetrics(id, { metric_date: md, installs: s.installs ?? null });
    count++;
  }
  return count;
}

// ================= MCP COLLECTOR =================
async function mcpCollector() {
  const since = new Date(Date.now() - 2 * 86400000).toISOString();
  const url = `https://registry.modelcontextprotocol.io/v0.1/servers?version=latest&limit=100&updated_since=${encodeURIComponent(since)}`;
  // The registry paginates: one page only was missing most servers updated in the window.
  // Capped to keep a single run from dumping the whole firehose (override with MCP_MAX_PAGES).
  const maxPages = Math.max(1, Number(process.env.MCP_MAX_PAGES ?? 3) || 3);
  const servers = [];
  let cursor = null;
  for (let page = 0; page < maxPages; page++) {
    const res = await fetch(cursor ? `${url}&cursor=${encodeURIComponent(cursor)}` : url);
    if (!res.ok) throw new Error(`MCP registry HTTP ${res.status}`);
    const data = await res.json();
    for (const entry of data?.servers || []) servers.push(entry);
    cursor = data?.metadata?.nextCursor || null;
    if (!cursor) break;
  }
  const md = madridDate();
  let count = 0;
  for (const entry of servers) {
    const s = entry.server;
    const repoUrl = s.repository?.url || "";
    const m = String(repoUrl).match(/github\.com\/([^/]+)\/([^/#?]+)/i);
    const githubFullName = m ? `${m[1]}/${m[2].replace(/\.git$/, "")}` : null;
    const remoteCount = (s.remotes?.length || 0);
    if (DRY_RUN) { count++; continue; }
    const id = await upsertItems({
      name: s.title || s.name,
      type: "mcp",
      source: "mcp-registry",
      url: s.websiteUrl || s.repository?.url || s.remotes?.[0]?.url || null,
      external_id: s.name,
      description: s.description ?? null,
      version: s.version ?? null,
      repository_url: repoUrl || null,
      website_url: s.websiteUrl ?? null,
      package_registry: s.packages?.[0]?.registryType ?? null,
      is_remote: remoteCount > 0,
      requires_credentials: (s.remotes || []).some((r) => (r.headers || []).some((h) => h.isSecret || h.isRequired)),
      published_at: s._meta?.["io.modelcontextprotocol.registry/official"]?.publishedAt ?? null,
      source_updated_at: s._meta?.["io.modelcontextprotocol.registry/official"]?.updatedAt ?? null,
      last_seen: new Date().toISOString(),
    });
    // stars/forks from GitHub if applicable
    if (githubFullName && (s.repository?.source === "github")) {
      try {
        const gr = await fetch(`https://api.github.com/repos/${githubFullName}`, { headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json" } });
        if (gr.ok) {
          const gj = await gr.json();
          await sql.unsafe(`UPDATE public.radar_items SET stars=${esc(gj.stargazers_count ?? null)}, forks=${esc(gj.forks_count ?? null)}, language=${esc(gj.language ?? null)} WHERE id='${id}'::uuid`);
          await upsertMetrics(id, { metric_date: md, stars: gj.stargazers_count ?? null, forks: gj.forks_count ?? null });
        }
      } catch { /* non-fatal */ }
    }
    count++;
  }
  return count;
}

// ================= LLM COLLECTOR =================
async function llmCollector() {
  const topWeekly = await (await fetch("https://openrouter.ai/api/v1/models?sort=top-weekly&output_modalities=all")).json();
  const allModels = await (await fetch("https://openrouter.ai/api/v1/models?output_modalities=all")).json();
  const models = allModels.data || [];
  const weekly = topWeekly.data || [];
  const md = madridDate();
  let count = 0;
  for (const m of models) {
    const id = m.id;
    const idx = weekly.findIndex((w) => w.id === id);
    const weeklyRank = idx === -1 ? null : idx + 1;
    const priceIn = (() => { const n = Number(m.pricing?.prompt || 0); return Number.isFinite(n) && n >= 0 ? Number((n * 1000000).toFixed(8)) : null; })();
    const priceOut = (() => { const n = Number(m.pricing?.completion || 0); return Number.isFinite(n) && n >= 0 ? Number((n * 1000000).toFixed(8)) : null; })();
    const isFree = String(id || "").endsWith(":free") || (Number(m.pricing?.prompt || 0) === 0 && Number(m.pricing?.completion || 0) === 0 && Number(m.pricing?.request || 0) === 0);
    if (DRY_RUN) { count++; continue; }
    const itemId = await upsertItems({
      name: m.name,
      type: "llm",
      source: "openrouter",
      url: id ? `https://openrouter.ai/${id}` : null,
      external_id: m.canonical_slug || id,
      canonical_slug: m.canonical_slug || null,
      description: m.description || null,
      provider: String(id || "").split("/")[0] || null,
      context_length: m.context_length ?? null,
      price_input: priceIn,
      price_output: priceOut,
      is_free: isFree,
      supports_tools: (m.supported_parameters || []).includes("tools"),
      supports_reasoning: (m.supported_parameters || []).includes("reasoning"),
      supports_structured_outputs: (m.supported_parameters || []).includes("structured_outputs"),
      model_created_at: m.created ? new Date(m.created * 1000).toISOString() : null,
      last_seen: new Date().toISOString(),
    });
    await upsertMetrics(itemId, { metric_date: md, price_input_per_million: priceIn, price_output_per_million: priceOut, context_length: m.context_length ?? null, weekly_rank: weeklyRank });
    count++;
  }
  return count;
}

// ================= BUILDER (ported from ai-radar-daily-builder.json) =================
async function builder() {
  const d = madridDate();
  const title = "AI Development Radar — " + madridTitle();
  const cols = ["radar_date","title","daily_summary","repos","skills","mcps","llms","videos","tools","price_changes","try_this_week","status"];

  const run = async (query) => (await sql.unsafe(query)) ?? [];

  const last7 = await run("SELECT radar_date, title, repos, skills, mcps, llms, videos, tools, try_this_week FROM public.radar_daily ORDER BY radar_date DESC LIMIT 7");
  const topRepos = await run("SELECT item_id, name, url, description, stars, stars_gained, growth_percentage, trend_score, trend_status, developer_value_score, hype_risk, recommendation, ai_summary, category, analyzed_at FROM public.radar_trending ORDER BY trend_score DESC NULLS LAST LIMIT 10");
  const topSkills = await run(`SELECT item_id, name, url, install_url, description, installs, installs_gained, growth_percentage, developer_value_score, hype_risk, is_duplicate FROM public.skill_growth WHERE metric_date = '${d}'::date AND (is_duplicate IS FALSE OR is_duplicate IS NULL) ORDER BY growth_percentage DESC NULLS LAST LIMIT 10`);
  const topMcps = await run("SELECT item_id, name, url, external_id, stars, stars_gained, growth_percentage, published_at, source_updated_at, is_remote, package_registry, trend_score, trend_status FROM public.mcp_trending ORDER BY trend_score DESC NULLS LAST LIMIT 10");
  const since = new Date(Date.now() - 2 * 86400000).toISOString();
  const newLlms = await run(`SELECT id, name, provider, external_id, description, context_length, price_input, price_output, is_free, supports_tools, supports_reasoning, supports_structured_outputs, first_seen, model_created_at FROM public.radar_items WHERE type = 'llm' AND first_seen >= '${since}'::timestamptz ORDER BY first_seen DESC, model_created_at DESC NULLS LAST LIMIT 5`);
  const priceChanges = await run(`SELECT item_id, name, provider, external_id, metric_date, price_input_per_million, previous_input_price, input_price_change_percentage, price_output_per_million, previous_output_price, output_price_change_percentage FROM public.llm_price_changes WHERE metric_date = '${d}'::date AND (input_price_change_percentage < 0 OR output_price_change_percentage < 0) ORDER BY input_price_change_percentage ASC NULLS LAST LIMIT 5`);
  const popularLlms = await run("SELECT item_id, name, provider, external_id, weekly_rank, price_input_per_million, price_output_per_million, context_length, trend_score, is_free, supports_tools, supports_reasoning, supports_structured_outputs, first_seen FROM public.llm_trending WHERE weekly_rank IS NOT NULL ORDER BY weekly_rank ASC LIMIT 10");
  const topVideos = await run("SELECT id, video_id, title, url, channel_name, language, thumbnail_url, published_at, views, likes, comments, views_per_hour, views_gained, channel_relative_performance, youtube_impact_score, developer_relevance_score, radar_score, radar_priority, is_breakout, best_explanation, summary, why_it_matters, video_recommendation FROM public.youtube_video_radar WHERE developer_relevance_score >= 40 AND (language IS NULL OR language IN ('en','es')) ORDER BY radar_score DESC NULLS LAST LIMIT 12");

  const clip = (v, n) => (v == null ? null : String(v).length > n ? String(v).slice(0, n) : v);
  const rows = (nodeName, arr) => arr.filter((r) => r && (r.id || r.item_id || r.name || r.radar_date));
  const slimRepo = (r) => ({ id: r.item_id || r.id, name: r.name, url: r.url || null, description: clip(r.description, 160), stars: r.stars ?? null, stars_gained: r.stars_gained ?? null, growth_percentage: r.growth_percentage ?? null, trend_score: r.trend_score ?? null, developer_value: r.developer_value_score ?? null, hype_risk: r.hype_risk ?? null, recommendation: r.recommendation ?? null, summary: clip(r.ai_summary, 140) });
  const slimSkill = (r) => ({ id: r.item_id || r.id, name: r.name, url: r.url || null, description: clip(r.description, 140), installs: r.installs ?? null, installs_gained: r.installs_gained ?? null, growth_percentage: r.growth_percentage ?? null, developer_value: r.developer_value_score ?? null, hype_risk: r.hype_risk ?? null });
  const slimMcp = (r) => ({ id: r.item_id || r.id, name: r.name, url: r.url || null, stars: r.stars ?? null, stars_gained: r.stars_gained ?? null, growth_percentage: r.growth_percentage ?? null, is_remote: r.is_remote ?? null, trend_score: r.trend_score ?? null });
  const slimLlm = (r) => ({ id: r.item_id || r.id, name: r.name, provider: r.provider || null, price_input: r.price_input ?? r.price_input_per_million ?? null, price_output: r.price_output ?? r.price_output_per_million ?? null, is_free: r.is_free ?? null, weekly_rank: r.weekly_rank ?? null, trend_score: r.trend_score ?? null, supports_tools: r.supports_tools ?? null, first_seen: r.first_seen || null });
  const slimPrice = (r) => ({ id: r.item_id || r.id, model: r.name, provider: r.provider || null, previous_input: r.previous_input_price ?? null, current_input: r.price_input_per_million ?? null, input_change_percentage: r.input_price_change_percentage ?? null, previous_output: r.previous_output_price ?? null, current_output: r.price_output_per_million ?? null, output_change_percentage: r.output_price_change_percentage ?? null });
  const slimVideo = (r) => ({ id: r.id, video_id: r.video_id, name: r.title || r.name, title: r.title || r.name, url: r.url || null, channel_name: r.channel_name || null, language: r.language || null, thumbnail_url: r.thumbnail_url || null, published_at: r.published_at || null, views: r.views ?? null, views_per_hour: r.views_per_hour ?? null, youtube_impact_score: r.youtube_impact_score ?? null, developer_relevance_score: r.developer_relevance_score ?? null, radar_score: r.radar_score ?? null, breakout: r.is_breakout === true, best_explanation: r.best_explanation === true, summary: clip(r.summary, 140), why_it_matters: clip(r.why_it_matters, 160) });

  function recentNames(editions) {
    const seen = new Set();
    for (const edition of editions) for (const key of ["repos","skills","mcps","llms","videos","tools","try_this_week"]) for (const el of edition[key] || []) if (el && el.name) seen.add(el.name);
    return [...seen];
  }

  const payload = {
    date: d,
    title,
    recent_publications: recentNames(last7),
    repos_candidates: rows("topRepos", topRepos).map(slimRepo),
    skills_candidates: rows("topSkills", topSkills).map(slimSkill),
    mcp_candidates: rows("topMcps", topMcps).map(slimMcp),
    new_llms: rows("newLlms", newLlms).map(slimLlm),
    price_changes: rows("priceChanges", priceChanges).map(slimPrice),
    popular_llms: rows("popularLlms", popularLlms).map(slimLlm),
    video_candidates: rows("topVideos", topVideos).map(slimVideo),
    tool_candidates: [],
  };

  const editor_prompt = [
    "Eres el editor tecnico de AI Development Radar.",
    "Las metricas ya estan calculadas. NO inventes items que no esten en las listas.",
    "Fecha Europe/Madrid: " + payload.date,
    "Titulo: " + payload.title,
    "Prioriza utilidad practica, agentic coding, bajadas de coste y crecimiento real.",
    "Penaliza hype, wrappers y duplicados.",
    "Maximos: 5 repos, 5 skills, 3 MCP, 3 LLM, 3 videos, 5 tools, 3 price_changes, 3 try_this_week. Mejor menos y buenos. No rellenes tools.",
    "Videos: max 3. Preferencia 1 breakout, 1 best_explanation, 1 extra. No rellenes si no hay calidad. Tools: max 5. Copia previous_price, new_price, percentage_change y cheapest_paid_price SOLO de tool_candidates SQL. No inventes precios.",
    "try_this_week puede incluir type=video.",
    "Usa id/name de los candidatos. recommendation debe ser try, watch o ignore.",
    "Escribe summary, why_it_matters, selection_reason y daily_summary en espanol.",
    "daily_summary es OBLIGATORIO: 4 a 6 parrafos separados por una linea en blanco.",
    "Estructura de daily_summary: 1) tesis del dia, 2) repos, 3) skills, 4) MCP/modelos, 5) videos si hay, 6) precios si hay, 7) que probaria esta semana.",
    "Estilo: editorial para developers, concreto, con senales numericas, sin marketing.",
    "Pon daily_summary al PRINCIPIO del JSON para no truncarlo.",
    "Responde SOLO JSON valido, sin markdown ni texto extra, con esta forma:",
    JSON.stringify({
      date: payload.date,
      daily_summary: "Parrafo 1.\n\nParrafo 2.\n\nParrafo 3.",
      repos: [{ id: "uuid", name: "owner/repo", trend_score: 0, developer_value: 0, hype_risk: 0, summary: "", why_it_matters: "", recommendation: "try", selection_reason: "" }],
      skills: [{ id: "uuid", name: "Skill", trend_score: 0, developer_value: 0, hype_risk: 0, summary: "", why_it_matters: "", recommendation: "try", selection_reason: "" }],
      mcps: [{ id: "uuid", name: "MCP", trend_score: 0, developer_value: 0, hype_risk: 0, summary: "", why_it_matters: "", recommendation: "watch", selection_reason: "" }],
      llms: [{ id: "uuid", name: "Model", provider: "google", price_input: 0, price_output: 0, trend_score: 0, developer_value: 0, hype_risk: 0, summary: "", why_it_matters: "", selection_reason: "" }],
      price_changes: [{ model: "Model", previous_price: 0, current_price: 0, change_percentage: 0, why_it_matters: "" }],
      videos: [{ id: "uuid", video_id: "abc", name: "Title", channel_name: "Channel", youtube_impact_score: 0, developer_relevance_score: 0, radar_score: 0, breakout: false, best_explanation: false, summary: "", why_it_matters: "", recommendation: "watch" }],
      try_this_week: [{ name: "Project", type: "repo", reason: "" }],
      tools: [],
    }),
    "Evita repetir estos nombres recientes salvo novedad material:",
    JSON.stringify(payload.recent_publications),
    "Candidatos:",
    JSON.stringify({
      repos_candidates: payload.repos_candidates,
      skills_candidates: payload.skills_candidates,
      mcp_candidates: payload.mcp_candidates,
      new_llms: payload.new_llms,
      price_changes: payload.price_changes,
      popular_llms: payload.popular_llms,
      video_candidates: payload.video_candidates,
      tool_candidates: payload.tool_candidates,
    }),
  ].join("\n");

  console.log(`\n[builder] candidates → repos:${payload.repos_candidates.length} skills:${payload.skills_candidates.length} mcp:${payload.mcp_candidates.length} llms:${payload.new_llms.length} prices:${payload.price_changes.length} videos:${payload.video_candidates.length}`);

  if (DRY_RUN) {
    console.log("\n===== DRY RUN: editor_prompt (first 1500 chars) =====\n");
    console.log(editor_prompt.slice(0, 1500));
    return null;
  }

  const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: editor_prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 8192, responseMimeType: "application/json", thinkingConfig: { thinkingBudget: 0 } },
    }),
  });
  if (!geminiRes.ok) throw new Error(`Gemini HTTP ${geminiRes.status}: ${(await geminiRes.text()).slice(0, 400)}`);
  const geminiData = await geminiRes.json();
  const content = (geminiData.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    const s = content.indexOf("{"), e = content.lastIndexOf("}");
    parsed = JSON.parse(content.slice(s < 0 ? 0 : s, e + 1));
  }
  if (parsed && parsed.output && typeof parsed.output === "object") parsed = parsed.output;

  // compute scores
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
  const radarScore = (trend, value, hype) => {
    const t = Math.max(0, Math.min(100, Number(trend) || 0));
    const v = Math.max(0, Math.min(100, Number(value) || 0));
    const h = Math.max(0, Math.min(100, Number.isFinite(Number(hype)) ? Number(hype) : 50));
    return Math.round((t * 0.40 + v * 0.45 + (100 - h) * 0.15) * 100) / 100;
  };
  const radarLabel = (score) => (score >= 90 ? { radar_priority: "must_try", radar_label: "MUST TRY" } : score >= 75 ? { radar_priority: "try", radar_label: "TRY" } : score >= 60 ? { radar_priority: "watch", radar_label: "WATCH" } : score >= 40 ? { radar_priority: "low_priority", radar_label: "LOW PRIORITY" } : { radar_priority: "ignore", radar_label: "IGNORE" });
  const decorate = (item) => {
    const trend = item.trend_score, value = item.developer_value ?? item.developer_value_score, hype = item.hype_risk;
    const score = radarScore(trend, value, hype);
    return Object.assign({}, item, { trend_score: num(trend), developer_value: num(value), hype_risk: num(hype), radar_score: score, selection_reason: item.selection_reason || null }, radarLabel(score));
  };
  const videoRadar = (impact, relevance) => { const i = Math.max(0, Math.min(100, Number(impact) || 0)); const r = Math.max(0, Math.min(100, Number(relevance) || 0)); return Math.round((i * 0.60 + r * 0.40) * 100) / 100; };
  const decorateVideo = (item) => {
    const impact = num(item.youtube_impact_score), relevance = num(item.developer_relevance_score ?? item.developer_value);
    const score = videoRadar(impact, relevance);
    const breakout = item.breakout === true || item.is_breakout === true;
    const labels = radarLabel(score);
    if (breakout) { labels.radar_priority = "breakout"; labels.radar_label = "BREAKOUT"; }
    return Object.assign({}, item, { name: item.name || item.title, title: item.title || item.name, youtube_impact_score: impact, developer_relevance_score: relevance, radar_score: score, breakout, best_explanation: item.best_explanation === true, type: "video" }, labels);
  };

  const edition = {
    date: d,
    title,
    daily_summary: String(parsed.daily_summary || "").trim(),
    repos: (Array.isArray(parsed.repos) ? parsed.repos : []).slice(0, 5).map(decorate),
    skills: (Array.isArray(parsed.skills) ? parsed.skills : []).slice(0, 5).map(decorate),
    mcps: (Array.isArray(parsed.mcps) ? parsed.mcps : []).slice(0, 3).map(decorate),
    llms: (Array.isArray(parsed.llms) ? parsed.llms : []).slice(0, 3).map(decorate),
    videos: (Array.isArray(parsed.videos) ? parsed.videos : []).slice(0, 3).map(decorateVideo),
    tools: [],
    price_changes: (Array.isArray(parsed.price_changes) ? parsed.price_changes : []).slice(0, 3),
    try_this_week: (Array.isArray(parsed.try_this_week) ? parsed.try_this_week : []).slice(0, 3),
  };

  const src = { radar_date: d, title, daily_summary: edition.daily_summary, repos: edition.repos, skills: edition.skills, mcps: edition.mcps, llms: edition.llms, videos: edition.videos, tools: [], price_changes: edition.price_changes, try_this_week: edition.try_this_week, status: "published" };
  const vals = cols.map((c) => (c === "radar_date" ? esc(src[c]) + "::date" : esc(src[c])));
  const updates = cols.filter((c) => c !== "radar_date").map((c) => c + "=EXCLUDED." + c);
  await sql.unsafe(`INSERT INTO public.radar_daily (${cols.join(",")}) VALUES (${vals.join(",")}) ON CONFLICT (radar_date) DO UPDATE SET ${updates.join(",")}`);

  // post steps
  try { await sql.unsafe("SELECT public.sync_signal_events_since((now() AT TIME ZONE 'Europe/Madrid')::date - interval '7 days')"); } catch (e) { console.warn("sync_signal_events skipped:", e.message.slice(0, 120)); }
  try { await sql.unsafe("SELECT public.refresh_radar_seo()"); } catch (e) { console.warn("refresh_radar_seo skipped:", e.message.slice(0, 120)); }

  return edition;
}

// ================= TRANSLATION (Spanish -> English _en) =================
async function translateToday() {
  const rows = await sql`select radar_date, repos, skills, mcps, llms, price_changes, try_this_week, tools from public.radar_daily order by radar_date desc limit 1`;
  const ed = rows[0];
  if (!ed) return 0;
  const targets = [];
  const push = (obj, field, text) => { if (obj && typeof text === "string" && text.trim()) targets.push({ obj, field, text: text.trim() }); };
  for (const col of ["repos","skills","mcps","llms"]) for (const it of (Array.isArray(ed[col]) ? ed[col] : [])) { push(it, "summary", it.summary); push(it, "why_it_matters", it.why_it_matters); push(it, "selection_reason", it.selection_reason); }
  for (const it of (Array.isArray(ed.price_changes) ? ed.price_changes : [])) push(it, "why_it_matters", it.why_it_matters);
  for (const it of (Array.isArray(ed.try_this_week) ? ed.try_this_week : [])) push(it, "reason", it.reason);
  const pending = targets.filter((t) => !t.obj[`${t.field}_en`]?.trim());
  if (!pending.length) return 0;
  const BATCH = 12;
  const req = async (texts) => {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", headers: { authorization: `Bearer ${GROQ_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "openai/gpt-oss-20b", temperature: 0.1, max_tokens: 4096, response_format: { type: "json_object" }, messages: [{ role: "system", content: "You translate developer-facing editorial text from Spanish to natural, neutral English. Keep product names, CLI commands, model names, code, file names and technical acronyms unchanged. If already English, return unchanged. Return ONLY valid JSON: {\"items\":[\"translated1\",...]} with the same number of items, same order." }, { role: "user", content: JSON.stringify(texts) }] }),
      signal: AbortSignal.timeout(90000),
    });
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1))?.items ?? [];
  };
  const texts = pending.map((t) => t.text);
  const out = new Array(texts.length).fill("");
  for (let off = 0; off < texts.length; off += BATCH) {
    const slice = texts.slice(off, off + BATCH);
    let items = await req(slice);
    if (items.length < slice.length) items = [...items, ...(await req(slice.slice(items.length)))];
    for (let i = 0; i < slice.length; i++) out[off + i] = String(items[i] ?? "").trim();
  }
  pending.forEach((t, i) => { t.obj[`${t.field}_en`] = out[i] || null; });
  const dk = ed.radar_date instanceof Date ? ed.radar_date.toISOString().slice(0, 10) : String(ed.radar_date).slice(0, 10);
  await sql`update public.radar_daily set repos=${sql.json(ed.repos)}, skills=${sql.json(ed.skills)}, mcps=${sql.json(ed.mcps)}, llms=${sql.json(ed.llms)}, price_changes=${sql.json(ed.price_changes)}, try_this_week=${sql.json(ed.try_this_week)}, tools=${sql.json(ed.tools)} where radar_date=${dk}::date`;
  return pending.length;
}

// ================= WATCHLIST =================
// Items we refresh every day even when their registry entry has not changed.
// Writes the daily metric (what the trend scores read) plus stars/forks/version.
// Note: radar_items has a BEFORE UPDATE trigger that bumps last_seen, so these
// rows are "seen" again; they only surface in /new if they rank in the top 40.
const WATCHLIST_PATH = new URL("./radar-watchlist.json", import.meta.url);

async function fetchRegistryEntry(name) {
  const res = await fetch(
    `https://registry.modelcontextprotocol.io/v0.1/servers?search=${encodeURIComponent(name)}&version=latest&limit=50`,
  );
  if (!res.ok) return null;
  const data = await res.json();
  return (
    (data?.servers || []).find(
      (e) =>
        e.server?.name === name &&
        e._meta?.["io.modelcontextprotocol.registry/official"]?.isLatest !== false,
    ) ?? null
  );
}

async function watchlistRefresh() {
  let list;
  try {
    list = JSON.parse(await readFile(WATCHLIST_PATH, "utf8"));
  } catch {
    return 0;
  }
  const md = madridDate();
  const items = [...(list.mcps || []), ...(list.repos || [])];
  let count = 0;
  for (const entry of items) {
    try {
      const [row] = await sql`select id from public.radar_items where type = ${entry.type} and external_id = ${entry.external_id} limit 1`;
      if (!row) {
        console.log(`  [watchlist] not in DB: ${entry.external_id}`);
        continue;
      }

      let stats = null;
      if (entry.github) {
        const gr = await fetch(`https://api.github.com/repos/${entry.github}`, {
          headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json" },
        });
        if (gr.ok) stats = await gr.json();
      }

      let registry = null;
      if (entry.type === "mcp") registry = await fetchRegistryEntry(entry.external_id);

      if (DRY_RUN) {
        count++;
        continue;
      }

      if (registry) {
        const s = registry.server;
        const meta = registry._meta?.["io.modelcontextprotocol.registry/official"] || {};
        await sql`update public.radar_items set
          version = ${s.version ?? null},
          description = coalesce(${s.description ?? null}, description),
          source_updated_at = ${meta.updatedAt ?? null},
          repository_url = ${s.repository?.url ?? null},
          website_url = ${s.websiteUrl ?? null},
          package_registry = ${s.packages?.[0]?.registryType ?? null},
          is_remote = ${(s.remotes?.length || 0) > 0},
          raw_data = ${sql.json(registry)}
          where id = ${row.id}::uuid`;
      }

      if (stats) {
        await sql`update public.radar_items set
          stars = ${stats.stargazers_count ?? null},
          forks = ${stats.forks_count ?? null},
          language = ${stats.language ?? null}
          where id = ${row.id}::uuid`;
        await upsertMetrics(row.id, {
          metric_date: md,
          stars: stats.stargazers_count ?? null,
          forks: stats.forks_count ?? null,
        });
      }
      count++;
    } catch (e) {
      console.log(`  [watchlist] failed ${entry.external_id}: ${e?.message ?? e}`);
    }
  }
  return count;
}

// ================= MAIN =================
const t0 = Date.now();
const log = (...a) => console.log(...a);

try {
  log("=== GITHUB ==="); log("repos:", await githubCollector());
  log("=== SKILLS ==="); log("skills:", await skillsCollector());
  log("=== MCP ==="); log("mcps:", await mcpCollector());
  log("=== WATCHLIST ==="); log("tracked:", await watchlistRefresh());
  log("=== LLM ==="); log("models:", await llmCollector());
  log("=== BUILDER ===");
  const edition = await builder();
  if (edition) {
    log(`edition ${edition.date}: repos=${edition.repos.length} skills=${edition.skills.length} mcps=${edition.mcps.length} llms=${edition.llms.length} prices=${edition.price_changes.length} videos=${edition.videos.length} picks=${edition.try_this_week.length}`);
    if (!SKIP_TRANSLATE) { log("=== TRANSLATE ==="); log("translated fields:", await translateToday()); }
  }
  log(`\nDONE in ${((Date.now() - t0) / 1000).toFixed(0)}s ${DRY_RUN ? "(DRY RUN)" : ""}`);
} catch (e) {
  console.error("PIPELINE FAILED:", e?.message ?? e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
