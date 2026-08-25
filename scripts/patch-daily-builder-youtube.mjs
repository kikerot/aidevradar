import { readFileSync, writeFileSync } from "node:fs";

const path = new URL("../n8n/ai-radar-daily-builder.json", import.meta.url);
const wf = JSON.parse(readFileSync(path, "utf8"));

const note = wf.nodes.find((n) => n.name === "Setup");
if (note?.parameters?.content) {
  note.parameters.content = note.parameters.content
    .replace("3. Radar Score: Trend×0.40 + Value×0.45 + (100−Hype)×0.15", "3. Radar Score (tools): Trend×0.40 + Value×0.45 + (100−Hype)×0.15. Videos: Impact×0.60 + Relevance×0.40.")
    .replace("1. Lee candidatos en paralelo.", "1. Lee candidatos en paralelo (incluye youtube_video_radar).");
}

const last7 = wf.nodes.find((n) => n.name === "Get Last 7 Radars");
const sel = last7?.parameters?.queryParameters?.parameters?.find((p) => p.name === "select");
if (sel && !String(sel.value).includes("videos")) {
  sel.value = String(sel.value).replace("try_this_week", "videos,try_this_week");
}

const wait = wf.nodes.find((n) => n.name === "Wait for All Sources");
if (wait) wait.parameters.numberInputs = 8;

const getVideos = {
  parameters: {
    url: "https://jtzloboioxxgodeurlvr.supabase.co/rest/v1/youtube_video_radar",
    authentication: "predefinedCredentialType",
    nodeCredentialType: "supabaseApi",
    sendQuery: true,
    queryParameters: {
      parameters: [
        {
          name: "select",
          value:
            "id,video_id,title,url,channel_name,language,thumbnail_url,published_at,views,likes,comments,views_per_hour,views_gained,channel_relative_performance,youtube_impact_score,developer_relevance_score,radar_score,radar_priority,is_breakout,best_explanation,summary,why_it_matters,video_recommendation",
        },
        { name: "language", value: "in.(en,es)" },
        { name: "developer_relevance_score", value: "gte.40" },
        { name: "order", value: "radar_score.desc.nullslast" },
        { name: "limit", value: "12" },
      ],
    },
    options: {
      timeout: 20000,
      response: { response: { responseFormat: "json", outputPropertyName: "data" } },
    },
  },
  id: "get-top-videos",
  name: "Get Top Videos",
  type: "n8n-nodes-base.httpRequest",
  typeVersion: 4.2,
  position: [560, 1060],
  alwaysOutputData: true,
  continueOnFail: true,
  credentials: {
    supabaseApi: { id: "a1b5e700-4768-4967-9861-60f4c1ec0f68", name: "Supabase Radar" },
  },
};

if (!wf.nodes.some((n) => n.name === "Get Top Videos")) {
  wf.nodes.push(getVideos);
}

wf.connections["Start Daily Fetch"].main[0].push({ node: "Get Top Videos", type: "main", index: 0 });
wf.connections["Get Top Videos"] = {
  main: [[{ node: "Wait for All Sources", type: "main", index: 7 }]],
};

const build = wf.nodes.find((n) => n.name === "Build Daily Candidates");
if (build?.parameters?.jsCode) {
  let code = build.parameters.jsCode;
  if (!code.includes("slimVideo")) {
    code = code.replace(
      "function slimPrice(r) {",
      `function slimVideo(r) {\n  return {\n    id: r.id,\n    video_id: r.video_id,\n    name: r.title || r.name,\n    title: r.title || r.name,\n    url: r.url || null,\n    channel_name: r.channel_name || null,\n    language: r.language || null,\n    thumbnail_url: r.thumbnail_url || null,\n    published_at: r.published_at || null,\n    views: r.views ?? null,\n    views_per_hour: r.views_per_hour ?? null,\n    youtube_impact_score: r.youtube_impact_score ?? null,\n    developer_relevance_score: r.developer_relevance_score ?? null,\n    radar_score: r.radar_score ?? null,\n    breakout: r.is_breakout === true,\n    best_explanation: r.best_explanation === true,\n    summary: clip(r.summary, 140),\n    why_it_matters: clip(r.why_it_matters, 160)\n  };\n}\n\nfunction slimPrice(r) {`,
    );
    code = code.replace(
      'for (const key of ["repos", "skills", "mcps", "llms", "try_this_week"]) {',
      'for (const key of ["repos", "skills", "mcps", "llms", "videos", "try_this_week"]) {',
    );
    code = code.replace(
      "popular_llms: rows(\"Get Popular LLMs\").map(slimLlm)\n};",
      "popular_llms: rows(\"Get Popular LLMs\").map(slimLlm),\n  video_candidates: rows(\"Get Top Videos\").map(slimVideo)\n};",
    );
    code = code.replace(
      '"Maximos: 5 repos, 5 skills, 3 MCP, 3 LLM, 3 price_changes, 3 try_this_week. Mejor menos y buenos.",',
      '"Maximos: 5 repos, 5 skills, 3 MCP, 3 LLM, 3 videos, 3 price_changes, 3 try_this_week. Mejor menos y buenos.",\n  "Videos: max 3. Preferencia 1 breakout, 1 best_explanation, 1 extra. No rellenes si no hay calidad.",\n  "try_this_week puede incluir type=video.",',
    );
    code = code.replace(
      '"Estructura de daily_summary: 1) tesis del dia, 2) repos, 3) skills, 4) MCP/modelos, 5) precios si hay, 6) que probaria esta semana.",',
      '"Estructura de daily_summary: 1) tesis del dia, 2) repos, 3) skills, 4) MCP/modelos, 5) videos si hay, 6) precios si hay, 7) que probaria esta semana.",',
    );
    code = code.replace(
      "try_this_week: [{ name: \"Project\", type: \"repo\", reason: \"\" }]\n  }),",
      "videos: [{ id: \"uuid\", video_id: \"abc\", name: \"Title\", channel_name: \"Channel\", youtube_impact_score: 0, developer_relevance_score: 0, radar_score: 0, breakout: false, best_explanation: false, summary: \"\", why_it_matters: \"\", recommendation: \"watch\" }],\n    try_this_week: [{ name: \"Project\", type: \"repo\", reason: \"\" }]\n  }),",
    );
    code = code.replace(
      "popular_llms: payload.popular_llms\n  })",
      "popular_llms: payload.popular_llms,\n    video_candidates: payload.video_candidates\n  })",
    );
    build.parameters.jsCode = code;
  }
}

const compute = wf.nodes.find((n) => n.name === "Compute Radar Scores");
if (compute?.parameters?.jsCode && !compute.parameters.jsCode.includes("decorateVideo")) {
  let code = compute.parameters.jsCode;
  code = code.replace(
    "function composeSummary(data) {",
    `function videoRadar(impact, relevance) {
  const i = Math.max(0, Math.min(100, Number(impact) || 0));
  const r = Math.max(0, Math.min(100, Number(relevance) || 0));
  return Math.round((i * 0.60 + r * 0.40) * 100) / 100;
}
function decorateVideo(item) {
  const impact = num(item.youtube_impact_score);
  const relevance = num(item.developer_relevance_score ?? item.developer_value);
  const score = videoRadar(impact, relevance);
  const breakout = item.breakout === true || item.is_breakout === true;
  const labels = radarLabel(score);
  if (breakout) { labels.radar_priority = 'breakout'; labels.radar_label = 'BREAKOUT'; }
  return Object.assign({}, item, {
    name: item.name || item.title,
    title: item.title || item.name,
    youtube_impact_score: impact,
    developer_relevance_score: relevance,
    radar_score: score,
    breakout,
    best_explanation: item.best_explanation === true,
    type: 'video'
  }, labels);
}

function composeSummary(data) {`,
  );
  code = code.replace(
    "const pick = (data.try_this_week && data.try_this_week[0]) || repos[0] || skills[0] || llms[0];",
    "const videos = data.videos || [];\n  const pick = (data.try_this_week && data.try_this_week[0]) || repos[0] || skills[0] || llms[0] || videos[0];",
  );
  code = code.replace(
    "if (llms.length) {\n    parts.push(\"En modelos: \" + llms.map((r) => r.name + (why(r) ? \" (\" + why(r) + \")\" : \"\")).join(\"; \") + \".\");\n  }",
    "if (llms.length) {\n    parts.push(\"En modelos: \" + llms.map((r) => r.name + (why(r) ? \" (\" + why(r) + \")\" : \"\")).join(\"; \") + \".\");\n  }\n  if (videos.length) {\n    parts.push(\"En videos: \" + videos.map((r) => (r.name || r.title) + (why(r) ? \" (\" + why(r) + \")\" : \"\")).join(\"; \") + \".\");\n  }",
  );
  code = code.replace(
    "llms: (Array.isArray(parsed.llms) ? parsed.llms : []).slice(0, 3).map(decorate),\n  price_changes:",
    "llms: (Array.isArray(parsed.llms) ? parsed.llms : []).slice(0, 3).map(decorate),\n  videos: (Array.isArray(parsed.videos) ? parsed.videos : []).slice(0, 3).map(decorateVideo),\n  price_changes:",
  );
  compute.parameters.jsCode = code;
}

const save = wf.nodes.find((n) => n.name === "Save radar_daily");
if (save?.parameters?.jsonBody && !String(save.parameters.jsonBody).includes("videos:")) {
  save.parameters.jsonBody = save.parameters.jsonBody.replace(
    "llms: $json.llms, price_changes:",
    "llms: $json.llms, videos: $json.videos, price_changes:",
  );
}

writeFileSync(path, JSON.stringify(wf, null, 2));
console.log("patched daily builder");
