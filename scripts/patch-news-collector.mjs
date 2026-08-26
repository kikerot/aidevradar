/**
 * Build full n8n AI Radar — Developer News Collector workflow.
 * Process Code loaded from scripts/n8n-news-collector-process.js
 * Usage: node scripts/patch-news-collector.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const outPath = join(root, "n8n", "ai-radar-developer-news-collector.json");
const PG = { id: "radar-postgres-local", name: "Radar Postgres" };
const PROCESS_CODE = readFileSync(
  join(root, "scripts", "n8n-news-collector-process.js"),
  "utf8",
);

const sticky = `## AI Radar — Developer News Collector

Cadence: every 1 hour (Europe/Madrid).

1. Credentials: **Radar Postgres** + **Groq** (\`GROQ_API_KEY\` en \`.env\` → env_file n8n).
2. Env: \`NEWS_COLLECTOR_LIMIT\`, \`NEWS_COLLECTOR_ANALYZE_LIMIT\`, \`RADAR_WEB_URL\`, \`REVALIDATE_SECRET\`.
3. Process Code: fetch RSS → prefilter → Groq DATA-wrapper → score determinista → SQL.
4. Impact Score never from LLM. Continue on per-source failure.
5. Sync: \`node scripts/patch-news-collector.mjs\` (source: \`scripts/n8n-news-collector-process.js\`).

Contract: \`specs/005-developer-news-intelligence/contracts/n8n-developer-news-collector.md\``;

const wf = {
  id: "aiRadarDeveloperNewsCollector",
  name: "AI Radar — Developer News Collector",
  active: false,
  nodes: [
    {
      parameters: { content: sticky, height: 460, width: 420, color: 5 },
      id: "note-setup",
      name: "Setup",
      type: "n8n-nodes-base.stickyNote",
      typeVersion: 1,
      position: [-480, 40],
    },
    {
      parameters: {},
      id: "manual-trigger",
      name: "When clicking Test workflow",
      type: "n8n-nodes-base.manualTrigger",
      typeVersion: 1,
      position: [0, 200],
    },
    {
      parameters: {
        rule: { interval: [{ field: "hours", hoursInterval: 1 }] },
      },
      id: "schedule-trigger",
      name: "Schedule every 1 hour",
      type: "n8n-nodes-base.scheduleTrigger",
      typeVersion: 1.2,
      position: [0, 400],
    },
    {
      parameters: {
        jsCode:
          "const limit = Number($env.NEWS_COLLECTOR_LIMIT || 0);\nreturn [{ json: { workflow: 'collector', limit: limit > 0 ? limit : null, startedAt: new Date().toISOString(), groq: Boolean(String($env.GROQ_API_KEY || '').trim()) } }];",
      },
      id: "init-run",
      name: "Init run metadata",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [280, 300],
    },
    {
      parameters: {
        operation: "executeQuery",
        query:
          "={{ (() => { const meta = JSON.stringify($json).replace(/'/g, \"''\"); return \"insert into public.news_ingestion_runs (workflow, status, metadata) values ('collector', 'running', '\" + meta + \"'::jsonb) returning id;\"; })() }}",
        options: {},
      },
      id: "insert-run",
      name: "Insert ingestion_run",
      type: "n8n-nodes-base.postgres",
      typeVersion: 2.5,
      position: [520, 300],
      credentials: { postgres: PG },
    },
    {
      parameters: {
        operation: "executeQuery",
        query:
          "={{ (() => { const lim = Number($env.NEWS_COLLECTOR_LIMIT || 0); const n = lim > 0 ? Math.floor(lim) : 1000; return `select id, slug, domain, fetch_method, source_url, feed_url, authority_tier, authority_score, etag, last_modified, category_hint\\nfrom public.news_sources\\nwhere active = true\\n  and fetch_method <> 'COMMUNITY_API'\\n  and (last_checked_at is null or last_checked_at + make_interval(mins => poll_interval_minutes) <= now())\\norder by last_checked_at nulls first\\nlimit ${n}`; })() }}",
        options: {},
      },
      id: "load-sources",
      name: "Load due sources",
      type: "n8n-nodes-base.postgres",
      typeVersion: 2.5,
      position: [760, 300],
      alwaysOutputData: true,
      credentials: { postgres: PG },
    },
    {
      parameters: { jsCode: PROCESS_CODE },
      id: "process-sources",
      name: "Process sources",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [1000, 300],
    },
    {
      parameters: {
        operation: "executeQuery",
        query: "={{ $json.persistSql }}",
        options: {},
      },
      id: "apply-writes",
      name: "Apply story writes",
      type: "n8n-nodes-base.postgres",
      typeVersion: 2.5,
      position: [1240, 300],
      credentials: { postgres: PG },
    },
    {
      parameters: {
        operation: "executeQuery",
        query: "={{ $('Process sources').item.json.completeSql }}",
        options: {},
      },
      id: "complete-run",
      name: "Complete ingestion_run",
      type: "n8n-nodes-base.postgres",
      typeVersion: 2.5,
      position: [1480, 300],
      credentials: { postgres: PG },
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "strict" },
          conditions: [
            {
              id: "dirty",
              leftValue: "={{ $('Process sources').item.json.dirty }}",
              rightValue: true,
              operator: { type: "boolean", operation: "true", singleValue: true },
            },
          ],
          combinator: "and",
        },
        options: {},
      },
      id: "if-dirty",
      name: "If dirty",
      type: "n8n-nodes-base.if",
      typeVersion: 2,
      position: [1720, 300],
    },
    {
      parameters: {
        method: "POST",
        url: "={{ ($env.RADAR_WEB_URL || 'http://host.docker.internal:3001').replace(/\\/$/, '') + '/api/revalidate' }}",
        sendHeaders: true,
        headerParameters: {
          parameters: [
            { name: "content-type", value: "application/json" },
            { name: "x-radar-secret", value: "={{ $env.REVALIDATE_SECRET }}" },
          ],
        },
        sendBody: true,
        specifyBody: "json",
        jsonBody: '={{ JSON.stringify({ paths: ["/", "/news", "/en", "/en/news"] }) }}',
        options: { timeout: 10000 },
      },
      id: "revalidate",
      name: "Revalidate web",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1960, 220],
      continueOnFail: true,
    },
  ],
  connections: {
    "When clicking Test workflow": {
      main: [[{ node: "Init run metadata", type: "main", index: 0 }]],
    },
    "Schedule every 1 hour": {
      main: [[{ node: "Init run metadata", type: "main", index: 0 }]],
    },
    "Init run metadata": {
      main: [[{ node: "Insert ingestion_run", type: "main", index: 0 }]],
    },
    "Insert ingestion_run": {
      main: [[{ node: "Load due sources", type: "main", index: 0 }]],
    },
    "Load due sources": {
      main: [[{ node: "Process sources", type: "main", index: 0 }]],
    },
    "Process sources": {
      main: [[{ node: "Apply story writes", type: "main", index: 0 }]],
    },
    "Apply story writes": {
      main: [[{ node: "Complete ingestion_run", type: "main", index: 0 }]],
    },
    "Complete ingestion_run": {
      main: [[{ node: "If dirty", type: "main", index: 0 }]],
    },
    "If dirty": {
      main: [[{ node: "Revalidate web", type: "main", index: 0 }], []],
    },
  },
  settings: { executionOrder: "v1", timezone: "Europe/Madrid" },
  meta: { templateCredsSetupCompleted: true },
  tags: [],
};

writeFileSync(outPath, `${JSON.stringify(wf, null, 2)}\n`);
console.log("Wrote", outPath, "processChars", PROCESS_CODE.length);
