/**
 * Converts n8n HTTP→Supabase REST nodes into Postgres executeQuery nodes.
 * Run: node scripts/migrate-n8n-to-postgres.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "n8n");
const PG_CRED = { id: "radar-postgres-local", name: "Radar Postgres" };

function pgNode(base, query) {
  return {
    ...base,
    type: "n8n-nodes-base.postgres",
    typeVersion: 2.5,
    parameters: {
      operation: "executeQuery",
      query,
      options: {},
    },
    credentials: { postgres: PG_CRED },
  };
}

/** Strip HTTP/supabase fields so we don't leave dead credentials. */
function clean(node) {
  const next = { ...node };
  delete next.credentials;
  return next;
}

const ESC = `const esc=(v)=>{if(v===null||v===undefined||v==='')return 'NULL';if(typeof v==='number'&&Number.isFinite(v))return String(v);if(typeof v==='boolean')return v?'TRUE':'FALSE';if(Array.isArray(v)||(typeof v==='object'))return "'"+JSON.stringify(v).replace(/'/g,\"''\")+"'::jsonb";return "'"+String(v).replace(/'/g,\"''\")+"'";};`;

function upsertItems(fieldsSql, conflict = "source, external_id") {
  // fieldsSql is a JS expression returning { cols, vals, updates }
  return `={{ (() => { ${ESC} const j=$json; ${fieldsSql} return 'INSERT INTO public.radar_items ('+cols.join(',')+') VALUES ('+vals.join(',')+') ON CONFLICT (${conflict}) DO UPDATE SET '+updates.join(',')+' RETURNING *'; })() }}`;
}

const FILES = {
  "ai-radar-skills-collector.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Upsert radar_items") {
        return pgNode(
          clean(n),
          upsertItems(`
            const cols=['name','type','source','url','external_id','installs','install_url','source_type','is_duplicate','last_seen'];
            const vals=cols.map(c=>esc(j[c]));
            const updates=cols.filter(c=>c!=='source'&&c!=='external_id').map(c=>c+'=EXCLUDED.'+c);
          `),
        );
      }
      if (n.name === "Save Daily Metrics") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; return 'INSERT INTO public.radar_metrics (item_id, metric_date, installs) VALUES ('+esc(j.item_id)+'::uuid,'+esc(j.metric_date)+'::date,'+esc(j.installs)+') ON CONFLICT (item_id, metric_date) DO UPDATE SET installs=EXCLUDED.installs RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Setup" && n.parameters?.content) {
        return {
          ...n,
          parameters: {
            ...n.parameters,
            content: String(n.parameters.content).replace(
              /Supabase Radar[^\n]*/g,
              "Radar Postgres (host=postgres, db=radar, user=radar)",
            ),
          },
        };
      }
      return n;
    }),

  "ai-radar-llm-collector.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Upsert radar_items") {
        return pgNode(
          clean(n),
          upsertItems(`
            const cols=['name','type','source','url','external_id','canonical_slug','description','provider','context_length','price_input','price_output','is_free','supports_tools','supports_reasoning','supports_structured_outputs','model_created_at','last_seen'];
            const vals=cols.map(c=>esc(j[c]));
            const updates=cols.filter(c=>c!=='source'&&c!=='external_id').map(c=>c+'=EXCLUDED.'+c);
          `),
        );
      }
      if (n.name === "Save Daily Metrics") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; return 'INSERT INTO public.radar_metrics (item_id, metric_date, price_input_per_million, price_output_per_million, context_length, weekly_rank) VALUES ('+esc(j.item_id)+'::uuid,'+esc(j.metric_date)+'::date,'+esc(j.price_input_per_million)+','+esc(j.price_output_per_million)+','+esc(j.context_length)+','+esc(j.weekly_rank)+') ON CONFLICT (item_id, metric_date) DO UPDATE SET price_input_per_million=EXCLUDED.price_input_per_million, price_output_per_million=EXCLUDED.price_output_per_million, context_length=EXCLUDED.context_length, weekly_rank=EXCLUDED.weekly_rank RETURNING *'; })() }}`,
        );
      }
      return n;
    }),

  "ai-radar-mcp-collector.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Upsert radar_items") {
        return pgNode(
          clean(n),
          upsertItems(`
            const cols=['name','type','source','url','external_id','description','version','repository_url','website_url','package_registry','is_remote','requires_credentials','published_at','source_updated_at','last_seen'];
            const vals=cols.map(c=>esc(j[c]));
            const updates=cols.filter(c=>c!=='source'&&c!=='external_id').map(c=>c+'=EXCLUDED.'+c);
          `),
        );
      }
      if (n.name === "Patch GitHub fields") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const id = Array.isArray($('Upsert radar_items').item.json) ? $('Upsert radar_items').item.json[0].id : $('Upsert radar_items').item.json.id; const j=$json; return 'UPDATE public.radar_items SET stars='+esc(j.stargazers_count ?? null)+', forks='+esc(j.forks_count ?? null)+', language='+esc(j.language ?? null)+' WHERE id='+esc(id)+'::uuid RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Save Daily Metrics") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; return 'INSERT INTO public.radar_metrics (item_id, metric_date, stars, forks) VALUES ('+esc(j.item_id)+'::uuid,'+esc(j.metric_date)+'::date,'+esc(j.stars)+','+esc(j.forks)+') ON CONFLICT (item_id, metric_date) DO UPDATE SET stars=EXCLUDED.stars, forks=EXCLUDED.forks RETURNING *'; })() }}`,
        );
      }
      return n;
    }),

  "ai-radar-github-collector.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Upsert radar_items") {
        return pgNode(
          clean(n),
          upsertItems(`
            const cols=['name','type','source','url','external_id','description','stars','downloads','forks','language','last_seen'];
            const vals=cols.map(c=>esc(j[c]));
            const updates=cols.filter(c=>c!=='source'&&c!=='external_id').map(c=>c+'=EXCLUDED.'+c);
          `),
        );
      }
      if (n.name === "Save Daily Metrics") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; return 'INSERT INTO public.radar_metrics (item_id, metric_date, stars, forks) VALUES ('+esc(j.item_id)+'::uuid,'+esc(j.metric_date)+'::date,'+esc(j.stars)+','+esc(j.forks)+') ON CONFLICT (item_id, metric_date) DO UPDATE SET stars=EXCLUDED.stars, forks=EXCLUDED.forks RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Get Top 15 Trending") {
        return pgNode(
          clean(n),
          `SELECT * FROM public.radar_trending WHERE analyzed_at IS NULL ORDER BY trend_score DESC NULLS LAST LIMIT 15`,
        );
      }
      if (n.name === "Save AI Analysis") {
        // Rebuilt in scripts/fix-n8n-patch-queries.mjs for a clean expression.
        return n;
      }
      if (n.name === "Setup" && n.parameters?.content) {
        return {
          ...n,
          parameters: {
            ...n.parameters,
            content: String(n.parameters.content)
              .replace(/Crea la credencial \*\*Supabase Radar\*\*[^\n]*/g, "Crea la credencial **Radar Postgres**: host `postgres` (o `127.0.0.1` en local), DB/user `radar`, password del `.env`.")
              .replace(/Service Role \/ Secret[^\n]*/g, "Sin service role: el user `radar` es owner y bypasea RLS."),
          },
        };
      }
      return n;
    }),

  "ai-radar-youtube-collector.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Get Existing Videos") {
        return pgNode(
          clean(n),
          `={{ (() => { const ids = $json.video_ids; return "SELECT id, external_id, analyzed_at, developer_relevance_score, channel_id FROM public.radar_items WHERE source = 'youtube' AND external_id IN (" + ids + ")"; })() }}`,
        );
      }
      if (n.name === "Get Channel Baselines") {
        return pgNode(
          clean(n),
          `={{ (() => { const ids = $json.channel_ids; return "SELECT channel_id, baseline_views, subscriber_count, expires_at, baseline_method FROM public.youtube_channel_baselines WHERE channel_id IN (" + ids + ")"; })() }}`,
        );
      }
      if (n.name === "Get Snapshots") {
        return pgNode(
          clean(n),
          `SELECT item_id, captured_at, views, likes, comments FROM public.radar_video_snapshots ORDER BY captured_at DESC LIMIT 500`,
        );
      }
      if (n.name === "Upsert radar_items") {
        return pgNode(
          clean(n),
          upsertItems(`
            const cols=['name','type','source','url','description','external_id','video_id','channel_id','channel_name','language','thumbnail_url','published_at','duration_seconds','video_format','views','likes','comments','views_per_hour','views_gained','growth_velocity','acceleration','engagement_rate','channel_subscribers','channel_baseline_views','channel_relative_performance','youtube_impact_score','developer_relevance_score','developer_value_score','trend_score','is_breakout','best_explanation','last_seen'];
            const vals=cols.map(c=>esc(j[c]));
            const updates=cols.filter(c=>c!=='source'&&c!=='external_id').map(c=>c+'=EXCLUDED.'+c);
          `),
        );
      }
      if (n.name === "Save Snapshots") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const itemId = Array.isArray($json) ? $json[0].id : $json.id; const s=$('Split Items').item.json; return 'INSERT INTO public.radar_video_snapshots (item_id, captured_at, views, likes, comments) VALUES ('+esc(itemId)+'::uuid,'+esc($now.toISO())+'::timestamptz,'+esc(s.views)+','+esc(s.likes)+','+esc(s.comments)+') ON CONFLICT (item_id, snapshot_hour) DO UPDATE SET views=EXCLUDED.views, likes=EXCLUDED.likes, comments=EXCLUDED.comments, captured_at=EXCLUDED.captured_at RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Save Daily Metrics") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const itemId = Array.isArray($json) ? $json[0].item_id : ($json.item_id || (Array.isArray($('Upsert radar_items').item.json) ? $('Upsert radar_items').item.json[0].id : $('Upsert radar_items').item.json.id)); const md = $now.setZone('Europe/Madrid').toFormat('yyyy-MM-dd'); const s=$('Split Items').item.json; return 'INSERT INTO public.radar_metrics (item_id, metric_date, views, likes, comments) VALUES ('+esc(itemId)+'::uuid,'+esc(md)+'::date,'+esc(s.views)+','+esc(s.likes)+','+esc(s.comments)+') ON CONFLICT (item_id, metric_date) DO UPDATE SET views=EXCLUDED.views, likes=EXCLUDED.likes, comments=EXCLUDED.comments RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Upsert Baselines") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; const cols=Object.keys(j); const vals=cols.map(c=>esc(j[c])); const updates=cols.filter(c=>c!=='channel_id').map(c=>c+'=EXCLUDED.'+c); return 'INSERT INTO public.youtube_channel_baselines ('+cols.join(',')+') VALUES ('+vals.join(',')+') ON CONFLICT (channel_id) DO UPDATE SET '+updates.join(',')+' RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Patch Analysis") {
        // Rebuilt in scripts/fix-n8n-patch-queries.mjs for a clean expression.
        return n;
      }
      return n;
    }),

  "ai-radar-daily-builder.json": (nodes) =>
    nodes.map((n) => {
      if (n.name === "Get Last 7 Radars") {
        return pgNode(
          clean(n),
          `SELECT radar_date, title, repos, skills, mcps, llms, videos, try_this_week FROM public.radar_daily ORDER BY radar_date DESC LIMIT 7`,
        );
      }
      if (n.name === "Get Top Repos") {
        return pgNode(
          clean(n),
          `SELECT item_id, name, url, description, stars, stars_gained, growth_percentage, trend_score, trend_status, developer_value_score, hype_risk, recommendation, ai_summary, category, analyzed_at FROM public.radar_trending ORDER BY trend_score DESC NULLS LAST LIMIT 10`,
        );
      }
      if (n.name === "Get Top Skills") {
        return pgNode(
          clean(n),
          `={{ (() => { const d=$now.setZone('Europe/Madrid').toFormat('yyyy-MM-dd'); return "SELECT item_id, name, url, install_url, description, installs, installs_gained, growth_percentage, developer_value_score, hype_risk, is_duplicate FROM public.skill_growth WHERE metric_date = '"+d+"'::date AND (is_duplicate IS FALSE OR is_duplicate IS NULL) ORDER BY growth_percentage DESC NULLS LAST LIMIT 10"; })() }}`,
        );
      }
      if (n.name === "Get Top MCPs") {
        return pgNode(
          clean(n),
          `SELECT item_id, name, url, external_id, stars, stars_gained, growth_percentage, published_at, source_updated_at, is_remote, package_registry, trend_score, trend_status FROM public.mcp_trending ORDER BY trend_score DESC NULLS LAST LIMIT 10`,
        );
      }
      if (n.name === "Get New LLMs") {
        return pgNode(
          clean(n),
          `={{ (() => { const since=$now.setZone('Europe/Madrid').minus({ days: 2 }).startOf('day').toISO(); return "SELECT id, name, provider, external_id, description, context_length, price_input, price_output, is_free, supports_tools, supports_reasoning, supports_structured_outputs, first_seen, model_created_at FROM public.radar_items WHERE type = 'llm' AND first_seen >= '"+since+"'::timestamptz ORDER BY first_seen DESC, model_created_at DESC NULLS LAST LIMIT 5"; })() }}`,
        );
      }
      if (n.name === "Get Price Changes") {
        return pgNode(
          clean(n),
          `={{ (() => { const d=$now.setZone('Europe/Madrid').toFormat('yyyy-MM-dd'); return "SELECT item_id, name, provider, external_id, metric_date, price_input_per_million, previous_input_price, input_price_change_percentage, price_output_per_million, previous_output_price, output_price_change_percentage FROM public.llm_price_changes WHERE metric_date = '"+d+"'::date AND (input_price_change_percentage < 0 OR output_price_change_percentage < 0) ORDER BY input_price_change_percentage ASC NULLS LAST LIMIT 5"; })() }}`,
        );
      }
      if (n.name === "Get Popular LLMs") {
        return pgNode(
          clean(n),
          `SELECT item_id, name, provider, external_id, weekly_rank, price_input_per_million, price_output_per_million, context_length, trend_score, is_free, supports_tools, supports_reasoning, supports_structured_outputs, first_seen FROM public.llm_trending WHERE weekly_rank IS NOT NULL ORDER BY weekly_rank ASC LIMIT 10`,
        );
      }
      if (n.name === "Get Top Videos") {
        return pgNode(
          clean(n),
          `SELECT id, video_id, title, url, channel_name, thumbnail_url, published_at, views, likes, comments, views_per_hour, views_gained, channel_relative_performance, youtube_impact_score, developer_relevance_score, radar_score, radar_priority, is_breakout, best_explanation, summary, why_it_matters, video_recommendation FROM public.youtube_video_radar WHERE developer_relevance_score >= 40 ORDER BY radar_score DESC NULLS LAST LIMIT 12`,
        );
      }
      if (n.name === "Save radar_daily") {
        return pgNode(
          clean(n),
          `={{ (() => { ${ESC} const j=$json; const cols=['radar_date','title','daily_summary','repos','skills','mcps','llms','videos','price_changes','try_this_week','status']; const src={radar_date:j.date,title:j.title,daily_summary:j.daily_summary,repos:j.repos,skills:j.skills,mcps:j.mcps,llms:j.llms,videos:j.videos,price_changes:j.price_changes,try_this_week:j.try_this_week,status:j.status||'published'}; const vals=cols.map(c=>c==='radar_date'?esc(src[c])+'::date':esc(src[c])); const updates=cols.filter(c=>c!=='radar_date').map(c=>c+'=EXCLUDED.'+c); return 'INSERT INTO public.radar_daily ('+cols.join(',')+') VALUES ('+vals.join(',')+') ON CONFLICT (radar_date) DO UPDATE SET '+updates.join(',')+' RETURNING *'; })() }}`,
        );
      }
      if (n.name === "Refresh SEO slugs") {
        return pgNode(clean(n), `SELECT public.refresh_radar_seo()`);
      }
      if (n.name === "Setup" && n.parameters?.content) {
        return {
          ...n,
          parameters: {
            ...n.parameters,
            content:
              String(n.parameters.content) +
              "\n\nDB: credencial **Radar Postgres** (host `postgres` en Docker / `127.0.0.1` en local).",
          },
        };
      }
      return n;
    }),
};

let changed = 0;
for (const [file, transform] of Object.entries(FILES)) {
  const path = join(ROOT, file);
  const wf = JSON.parse(readFileSync(path, "utf8"));
  const before = JSON.stringify(wf.nodes);
  wf.nodes = transform(wf.nodes);
  const left = (wf.nodes || []).filter((n) =>
    String(n.parameters?.url || "").includes("supabase.co") || n.credentials?.supabaseApi,
  );
  if (left.length) {
    console.warn(`${file}: still has ${left.length} supabase nodes:`, left.map((n) => n.name));
  }
  writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
  if (JSON.stringify(wf.nodes) !== before) {
    changed += 1;
    console.log("updated", file);
  }
}
console.log(`Done. ${changed} workflow files rewritten.`);
console.log("If Patch/AI Analysis queries look wrong, run: node scripts/fix-n8n-patch-queries.mjs");
