/**
 * Fix Patch Analysis / Save AI Analysis expressions after migrate-n8n-to-postgres.
 * Re-reads jsonBody from git is unavailable; rebuilds from known field maps.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "n8n");
const ESC = `const esc=(v)=>{if(v===null||v===undefined||v==='')return 'NULL';if(typeof v==='number'&&Number.isFinite(v))return String(v);if(typeof v==='boolean')return v?'TRUE':'FALSE';if(Array.isArray(v)||(typeof v==='object'))return "'"+JSON.stringify(v).replace(/'/g,\"''\")+"'::jsonb";return "'"+String(v).replace(/'/g,\"''\")+"'";};`;

const PG_CRED = { id: "radar-postgres-local", name: "Radar Postgres" };

function setQuery(wfPath, nodeName, query) {
  const path = join(ROOT, wfPath);
  const wf = JSON.parse(readFileSync(path, "utf8"));
  const node = wf.nodes.find((n) => n.name === nodeName);
  if (!node) throw new Error(`Missing ${nodeName} in ${wfPath}`);
  node.type = "n8n-nodes-base.postgres";
  node.typeVersion = 2.5;
  node.parameters = { operation: "executeQuery", query, options: {} };
  node.credentials = { postgres: PG_CRED };
  delete node.credentials?.supabaseApi;
  writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
  console.log("fixed", wfPath, nodeName);
}

// YouTube Patch Analysis — fields from original workflow body
setQuery(
  "ai-radar-youtube-collector.json",
  "Patch Analysis",
  `={{ (() => { ${ESC} const j=$json; const payload={ developer_relevance_score:j.developer_relevance_score, developer_value_score:j.developer_value_score, ai_summary:j.ai_summary, why_it_matters:j.why_it_matters, video_content_type:j.video_content_type, video_recommendation:j.video_recommendation, is_breakout:j.is_breakout, best_explanation:j.best_explanation, analyzed_at:j.analyzed_at||$now.toISO() }; const sets=Object.entries(payload).map(([k,v])=>k+'='+esc(v)); return 'UPDATE public.radar_items SET '+sets.join(',')+' WHERE source='+esc('youtube')+' AND external_id='+esc(j.external_id)+' RETURNING *'; })() }}`,
);

// GitHub Save AI Analysis — reconstruct scoring from original IIFE shape
setQuery(
  "ai-radar-github-collector.json",
  "Save AI Analysis",
  `={{ (() => { ${ESC}
  const id = $('Loop AI Items').item.json.item_id || $('Prepare AI Input').item.json.item_id;
  const o = $json.output || $json;
  const score = (v) => { const n = Number(v); if (!Number.isFinite(n)) return null; return Math.max(0, Math.min(100, Math.round(n))); };
  const rec = String(o.recommendation || 'watch').toLowerCase();
  const allowed = new Set(['try','watch','ignore','must_try','breakout']);
  const recommendation = allowed.has(rec) ? rec : 'watch';
  const payload = {
    category: o.category ?? null,
    problem_solved: o.problem_solved ?? null,
    target_user: o.target_user ?? null,
    why_it_matters: o.why_it_matters ?? null,
    maturity_score: score(o.maturity_score),
    developer_value_score: score(o.developer_value_score),
    hype_risk: score(o.hype_risk),
    recommendation,
    recommendation_reason: o.recommendation_reason ?? null,
    ai_summary: o.ai_summary ?? o.summary ?? null,
    main_use_cases: o.main_use_cases ?? null,
    analyzed_at: $now.toISO(),
  };
  const sets = Object.entries(payload).map(([k,v]) => k+'='+esc(v));
  return 'UPDATE public.radar_items SET '+sets.join(',')+' WHERE id='+esc(id)+'::uuid RETURNING *';
})() }}`,
);
