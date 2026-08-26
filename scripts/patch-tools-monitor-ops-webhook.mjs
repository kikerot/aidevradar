/**
 * Add check-now webhook + tool_id filter + skip LLM for non-authoritative pricing.
 * Usage: node scripts/patch-tools-monitor-ops-webhook.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-tools-monitor.json");
const wf = JSON.parse(readFileSync(path, "utf8"));

const load = wf.nodes.find((n) => n.id === "load-sources");
if (!load) throw new Error("load-sources missing");

const FILTER = `\n  AND (\n    NULLIF(TRIM(COALESCE('{{ $json.tool_id || "" }}', '')), '') IS NULL\n    OR s.tool_id::text = TRIM('{{ $json.tool_id || "" }}')\n  )`;

if (!load.parameters.query.includes("tool_id::text")) {
  // Insert before ORDER BY
  load.parameters.query = load.parameters.query.replace(
    /\nORDER BY/,
    `${FILTER}\nORDER BY`,
  );
}

const AUTH_GUARD = `  const authoritative = row.authoritative !== false && row.authoritative !== 'false' && row.authoritative !== 0;\n  if (sourceType === 'pricing' && !authoritative) {\n    bump('nonAuthoritativeSkipped');\n    markTool(row.tool_id);\n    return [{\n      json: {\n        ...row,\n        current_plans: currentPlans,\n        httpStatus: statusCode,\n        fetchFailed: false,\n        keepExistingPlans: true,\n        sourceStatus: 'ok',\n        parseStatus: 'skipped_unchanged',\n        shouldRunLlm: false,\n        dataText: '',\n        contentHash: row.previous_content_hash || null,\n        regionHash: row.previous_region_hash || null,\n        regionIsolated: false,\n        sqlTouch: 'UPDATE public.tool_sources SET last_checked_at = now(), status = ''ok'', error_message = ''non_authoritative_pricing'', http_status = ' + esc(statusCode) + ' WHERE id = ' + esc(row.source_id),\n        sqlRevision: null,\n        sqlPlans: null,\n        sqlSnapshots: null,\n        sqlEvents: null,\n        sqlScores: null,\n        dirty: false,\n      },\n    }];\n  }\n`;

const inspect = wf.nodes.find((n) => n.name === "Inspect Source");
if (inspect?.parameters?.jsCode && !inspect.parameters.jsCode.includes("non_authoritative_pricing")) {
  // Insert after currentPlans parse / early in inspect body — find "const sourceType"
  if (inspect.parameters.jsCode.includes("const sourceType")) {
    inspect.parameters.jsCode = inspect.parameters.jsCode.replace(
      /const sourceType = .*\n/,
      (m) => `${m}${AUTH_GUARD}`,
    );
  }
}

if (!wf.nodes.some((n) => n.id === "ops-check-now-webhook")) {
  wf.nodes.push({
    parameters: {
      httpMethod: "POST",
      path: "tools-monitor-check-now",
      responseMode: "lastNode",
      options: {},
    },
    id: "ops-check-now-webhook",
    name: "Ops check-now webhook",
    type: "n8n-nodes-base.webhook",
    typeVersion: 2,
    position: [0, 640],
    webhookId: "tools-monitor-check-now",
  });
  wf.nodes.push({
    parameters: {
      jsCode: `const item = $input.first().json || {};\nconst headers = item.headers || {};\nconst secret = String(headers['x-radar-secret'] || headers['X-Radar-Secret'] || '');\nconst expected = String($env.N8N_OPS_WEBHOOK_SECRET || $env.REVALIDATE_SECRET || '');\nif (!expected || secret !== expected) {\n  throw new Error('Unauthorized webhook');\n}\nconst body = item.body || item;\nconst toolId = body.tool_id || body.toolId || null;\nif (!toolId) throw new Error('tool_id required');\nreturn [{ json: { tool_id: String(toolId) } }];`,
    },
    id: "ops-webhook-auth",
    name: "Auth webhook + tool_id",
    type: "n8n-nodes-base.code",
    typeVersion: 2,
    position: [140, 640],
  });
  wf.connections["Ops check-now webhook"] = {
    main: [[{ node: "Auth webhook + tool_id", type: "main", index: 0 }]],
  };
  wf.connections["Auth webhook + tool_id"] = {
    main: [[{ node: "Load tool sources", type: "main", index: 0 }]],
  };
}

writeFileSync(path, `${JSON.stringify(wf, null, 2)}\n`);
console.log("Patched", path);
