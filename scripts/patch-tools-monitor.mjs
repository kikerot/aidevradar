/**
 * Build/sync n8n/ai-radar-tools-monitor.json from the combined Tools Collector.
 * Inspect/hash rules must stay aligned with ai-development-radar/lib/tools/hash.ts
 * and inspectFetchedSource in lib/tools/pipeline.ts. Classify must match events.ts.
 *
 * Usage: node scripts/patch-tools-monitor.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const collectorPath = join(root, "n8n", "ai-radar-tools-collector.json");
const monitorPath = join(root, "n8n", "ai-radar-tools-monitor.json");

const INSPECT_CODE = String.raw`function bump(kind) {
  const s = $getWorkflowStaticData('global');
  s[kind] = Number(s[kind] || 0) + 1;
}

function markTool(id) {
  const s = $getWorkflowStaticData('global');
  s.toolsProcessedIds = s.toolsProcessedIds || {};
  if (id) s.toolsProcessedIds[String(id)] = true;
}

function parsePlans(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

const TAG_RE = /<[^>]*>/g;
const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const STYLE_RE = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
const PRICING_REGION = /(\$\s*\d|€\s*\d|£\s*\d|\d+\s*€|\d+\s*\/\s*mo|\/\s*mo\b|per month|per year|\/month|\bis free\b|free (plan|tier)|custom pricing|requests?\s*\/)/i;
const PRICING_HASH_CORE = /(\$\s*\d[\d.,]*|\d+\s*€|€\s*\d[\d.,]*|£\s*\d[\d.,]*|\d+\s*\/\s*mo)/gi;
const CHANGELOG_REGION = /(changelog|what.?s new|release notes|released|version \d|breaking change|new plan|price (increase|decrease|drop))/i;

function esc(v) {
  if (v === null || v === undefined || v === '') return 'NULL';
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function normalizeUntrustedText(input) {
  return String(input || '')
    .replace(SCRIPT_RE, ' ')
    .replace(STYLE_RE, ' ')
    .replace(TAG_RE, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function sha256Hex(input) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }
  const encoded = unescape(encodeURIComponent(String(input || '')));
  const len = encoded.length;
  const bitLen = len * 8;
  const withPad = len + 1 + 8;
  const blockCount = ((withPad + 63) >> 6) << 6;
  const arr = new Array(blockCount).fill(0);
  for (let i = 0; i < len; i++) arr[i] = encoded.charCodeAt(i);
  arr[len] = 0x80;
  arr[blockCount - 4] = (bitLen >>> 24) & 0xff;
  arr[blockCount - 3] = (bitLen >>> 16) & 0xff;
  arr[blockCount - 2] = (bitLen >>> 8) & 0xff;
  arr[blockCount - 1] = bitLen & 0xff;
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Array(64);
  for (let offset = 0; offset < blockCount; offset += 64) {
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] = ((arr[j] << 24) | (arr[j + 1] << 16) | (arr[j + 2] << 8) | arr[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, hh = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + hh) >>> 0;
  }
  function hex32(n) {
    return ('00000000' + n.toString(16)).slice(-8);
  }
  return hex32(h0) + hex32(h1) + hex32(h2) + hex32(h3) + hex32(h4) + hex32(h5) + hex32(h6) + hex32(h7);
}

function textWithTagBreaks(input) {
  return String(input || '')
    .replace(SCRIPT_RE, ' ')
    .replace(STYLE_RE, ' ')
    .replace(TAG_RE, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function pickWindows(raw, matcher, radius) {
  radius = radius == null ? 220 : radius;
  const normalized = textWithTagBreaks(raw);
  const flags = matcher.flags.includes('g') ? matcher.flags : matcher.flags + 'g';
  const re = new RegExp(matcher.source, flags);
  const windows = [];
  const seen = new Set();
  let match;
  while ((match = re.exec(normalized)) !== null) {
    const start = Math.max(0, match.index - radius);
    const end = Math.min(normalized.length, match.index + match[0].length + radius);
    const slice = normalized.slice(start, end).trim();
    if (slice.length < 12 || seen.has(slice)) continue;
    seen.add(slice);
    windows.push(slice);
    if (windows.join(' ').length > 18000) break;
  }
  const text = windows.join(' … ').trim().slice(0, 20000);
  if (text.length >= 24) return { text: text, isolated: true };
  return { text: normalizeUntrustedText(raw).slice(0, 20000), isolated: false };
}

function pickMatchCores(raw, matcher) {
  const normalized = textWithTagBreaks(raw);
  const flags = matcher.flags.includes('g') ? matcher.flags : matcher.flags + 'g';
  const re = new RegExp(matcher.source, flags);
  const cores = new Set();
  let match;
  while ((match = re.exec(normalized)) !== null) {
    const core = String(match[0] || '').replace(/\s+/g, ' ').trim();
    if (core) cores.add(core);
  }
  return Array.from(cores).sort().join('|');
}

function extractSourceRegion(raw, sourceType) {
  if (sourceType === 'changelog' || sourceType === 'release_notes') {
    const wide = pickWindows(raw, CHANGELOG_REGION, 160);
    const cores = pickMatchCores(raw, CHANGELOG_REGION);
    return { text: wide.text, isolated: wide.isolated, hashText: cores || wide.text };
  }
  if (sourceType === 'pricing') {
    const wide = pickWindows(raw, PRICING_REGION, 220);
    const cores = pickMatchCores(raw, PRICING_HASH_CORE);
    return { text: wide.text, isolated: wide.isolated, hashText: cores || wide.text };
  }
  const normalized = normalizeUntrustedText(raw);
  return { text: normalized, isolated: false, hashText: normalized };
}

function hashesEqual(a, b) {
  return Boolean(a) && Boolean(b) && a === b;
}

function asBody(payload) {
  if (payload == null) return '';
  if (typeof payload === 'string') return payload;
  if (typeof payload.body === 'string') return payload.body;
  if (typeof payload.data === 'string') return payload.data;
  if (payload.body != null) return typeof payload.body === 'string' ? payload.body : JSON.stringify(payload.body);
  if (payload.error) return '';
  try { return JSON.stringify(payload); } catch { return ''; }
}

function inspectOne(loop, http) {
  loop = loop || {};
  http = http || {};
  const httpStatus = Number(http.statusCode ?? http.status ?? loop.http_status ?? 0) || null;
  const rawBody = asBody(http).slice(0, 500000);
  const sourceType = String(loop.source_type || 'homepage');
  const fetchFailed =
    !rawBody.trim() ||
    httpStatus == null ||
    httpStatus < 200 ||
    httpStatus >= 400 ||
    Boolean(http.error);

  let contentHash = null;
  let regionHash = null;
  let regionIsolated = false;
  let action = 'skip';
  let shouldRunLlm = false;
  let reason = 'fetch_failed';
  let sourceStatus = 'source_unavailable';
  let parseStatus = 'failed';
  let dataText = '';
  let keepExistingPlans = true;
  let errorMessage = fetchFailed ? String(http.error || http.statusMessage || 'http_unavailable').slice(0, 500) : null;

  if (!fetchFailed) {
    const full = sha256Hex(normalizeUntrustedText(rawBody));
    const region = extractSourceRegion(rawBody, sourceType);
    const regionDigest = sha256Hex(region.hashText);
    contentHash = full;
    regionHash = regionDigest;
    regionIsolated = region.isolated;
    const pricingLike = sourceType === 'pricing' || sourceType === 'changelog' || sourceType === 'release_notes';
    const existingPlans = parsePlans(loop.current_plans);
    const emptyPricingUnlock = sourceType === 'pricing' && existingPlans.length === 0;
    const prevContent = loop.previous_content_hash || loop.content_hash || null;
    const prevRegion = loop.previous_region_hash || loop.region_hash || null;
    if (!pricingLike) {
      action = 'skip';
      shouldRunLlm = false;
      reason = hashesEqual(full, prevContent) ? 'non_pricing_unchanged' : 'non_pricing_touch_only';
      sourceStatus = hashesEqual(full, prevContent) ? 'unchanged' : 'changed';
      parseStatus = 'skipped_unchanged';
      keepExistingPlans = true;
    } else if (region.isolated && hashesEqual(regionDigest, prevRegion) && !emptyPricingUnlock) {
      action = 'skip';
      shouldRunLlm = false;
      reason = 'region_unchanged';
      sourceStatus = 'unchanged';
      parseStatus = 'skipped_unchanged';
      keepExistingPlans = true;
    } else if (region.isolated) {
      action = 'extract_region';
      shouldRunLlm = true;
      reason = emptyPricingUnlock && hashesEqual(regionDigest, prevRegion)
        ? 'empty_plans_force'
        : (prevRegion ? 'region_changed' : 'region_first_seen');
      sourceStatus = 'changed';
      parseStatus = 'ok';
      keepExistingPlans = false;
      dataText = region.text.slice(0, 20000);
    } else if (hashesEqual(full, prevContent) && !emptyPricingUnlock) {
      action = 'skip';
      shouldRunLlm = false;
      reason = 'full_unchanged_no_region';
      sourceStatus = 'unchanged';
      parseStatus = 'skipped_unchanged';
      keepExistingPlans = true;
    } else {
      action = 'extract_full';
      shouldRunLlm = true;
      reason = emptyPricingUnlock && hashesEqual(full, prevContent)
        ? 'empty_plans_force'
        : (prevContent ? 'full_changed_no_region' : 'full_first_seen_no_region');
      sourceStatus = 'changed';
      parseStatus = 'ok';
      keepExistingPlans = false;
      dataText = region.text.slice(0, 20000);
    }
    errorMessage = null;
  }

  const authoritativeFlag = !(loop.authoritative === false || loop.authoritative === 'false' || loop.authoritative === 0);
  if (!fetchFailed && sourceType === 'pricing' && !authoritativeFlag) {
    shouldRunLlm = false;
    reason = 'non_authoritative_pricing';
    parseStatus = 'skipped_unchanged';
    keepExistingPlans = true;
    dataText = '';
    errorMessage = 'non_authoritative_pricing';
  }

  bump('sourcesChecked');
  markTool(loop.tool_id);
  if (fetchFailed) bump('fetchFailures');
  else if (sourceStatus === 'changed') bump('sourcesChanged');
  else bump('sourcesUnchanged');
  if (parseStatus === 'failed') bump('parseFailures');

  let touchSql = 'UPDATE public.tool_sources SET last_checked_at = now(), status = ' + esc(sourceStatus) +
    ', parse_status = ' + esc(parseStatus) +
    ', http_status = ' + esc(httpStatus) +
    ', error_message = ' + esc(errorMessage);
  if (!fetchFailed && contentHash) {
    touchSql += ', previous_content_hash = content_hash, content_hash = ' + esc(contentHash) +
      ', previous_region_hash = region_hash, region_hash = ' + esc(regionHash);
    if (sourceStatus === 'changed') touchSql += ', last_changed_at = now()';
  }
  touchSql += ' WHERE id = ' + esc(loop.source_id) + '::uuid RETURNING *';

  return {
    ...loop,
    current_plans: parsePlans(loop.current_plans),
    httpStatus,
    fetchFailed,
    keepExistingPlans,
    shouldRunLlm,
    sourceStatus,
    parseStatus,
    hashAction: action,
    hashReason: reason,
    contentHash,
    regionHash,
    regionIsolated,
    dataText,
    errorMessage,
    touchSql,
  };
}

const loops = $('Loop Sources').all();
const items = $input.all();
const out = [];
for (let i = 0; i < items.length; i++) {
  const loopItem = loops[i] || loops[0] || {};
  const loopJson = loopItem.json || loopItem;
  out.push({ json: inspectOne(loopJson, items[i].json || {}) });
}
return out;
`;

const CLASSIFY_JS = `function percentageChange(prev, next) {
  if (prev == null || next == null || prev === 0) return null;
  if (!Number.isFinite(Number(prev)) || !Number.isFinite(Number(next))) return null;
  return Math.round(((next - prev) / prev) * 10000) / 100;
}

function classifyPlanChange(a, b) {
  if (!a && b) {
    if (b.is_free) {
      return [{ event_type: 'NEW_FREE_PLAN', title: 'New free plan ' + b.plan_name, previous_value: null, new_value: b.plan_name, percentage_change: null, plan_slug: b.plan_slug }];
    }
    return [{ event_type: 'NEW_PAID_PLAN', title: 'New paid plan ' + b.plan_name, previous_value: null, new_value: b.price == null ? null : String(b.price), percentage_change: null, plan_slug: b.plan_slug }];
  }
  if (a && !b) {
    return [{ event_type: a.is_free ? 'FREE_PLAN_REMOVED' : 'PLAN_REMOVED', title: 'Removed plan ' + a.plan_name, previous_value: a.price == null ? a.plan_name : String(a.price), new_value: null, percentage_change: null, plan_slug: a.plan_slug }];
  }
  if (!a || !b) return [];
  const events = [];
  const previousName = String(a.plan_name || '').trim();
  const nextName = String(b.plan_name || '').trim();
  if (previousName && nextName && previousName !== nextName) {
    events.push({ event_type: 'PLAN_RENAMED', title: 'Renamed plan ' + previousName + ' to ' + nextName, previous_value: previousName, new_value: nextName, percentage_change: null, plan_slug: b.plan_slug });
  }
  const previousTrial = Boolean(a.is_trial);
  const nextTrial = Boolean(b.is_trial);
  if (!previousTrial && nextTrial) {
    events.push({ event_type: 'FREE_TRIAL_ADDED', title: 'Free trial added on ' + b.plan_name, previous_value: null, new_value: b.trial_days == null ? b.plan_name : String(b.trial_days), percentage_change: null, plan_slug: b.plan_slug });
  } else if (previousTrial && !nextTrial) {
    events.push({ event_type: 'FREE_TRIAL_REMOVED', title: 'Free trial removed from ' + b.plan_name, previous_value: a.trial_days == null ? a.plan_name : String(a.trial_days), new_value: null, percentage_change: null, plan_slug: b.plan_slug });
  } else if (previousTrial && nextTrial && a.trial_days !== b.trial_days) {
    events.push({ event_type: 'TRIAL_CHANGED', title: b.plan_name + ' trial change', previous_value: a.trial_days == null ? null : String(a.trial_days), new_value: b.trial_days == null ? null : String(b.trial_days), percentage_change: percentageChange(a.trial_days, b.trial_days), plan_slug: b.plan_slug });
  }
  if (a.price != null && b.price != null && a.price !== b.price) {
    events.push({ event_type: b.price > a.price ? 'PRICE_INCREASE' : 'PRICE_DECREASE', title: b.plan_name + ' price ' + (b.price > a.price ? 'increase' : 'decrease'), previous_value: String(a.price), new_value: String(b.price), percentage_change: percentageChange(a.price, b.price), plan_slug: b.plan_slug });
  }
  if (a.free_limit_value != null && b.free_limit_value != null && a.free_limit_value !== b.free_limit_value) {
    events.push({ event_type: b.free_limit_value > a.free_limit_value ? 'FREE_LIMIT_INCREASE' : 'FREE_LIMIT_DECREASE', title: b.plan_name + ' free-limit change', previous_value: String(a.free_limit_value), new_value: String(b.free_limit_value), percentage_change: percentageChange(a.free_limit_value, b.free_limit_value), plan_slug: b.plan_slug });
  }
  return events;
}

function classifyPlanSetChanges(previous, next) {
  const prevBy = new Map(previous.map((p) => [p.plan_slug, p]));
  const nextBy = new Map(next.map((p) => [p.plan_slug, p]));
  const events = [];
  for (const slug of new Set([...prevBy.keys(), ...nextBy.keys()])) {
    events.push(...classifyPlanChange(prevBy.get(slug) || null, nextBy.get(slug) || null));
  }
  return events;
}
`;

const LIMIT_RESET_CODE = `const s = $getWorkflowStaticData('global');
s.toolsProcessedIds = {};
s.sourcesChecked = 0;
s.sourcesChanged = 0;
s.sourcesUnchanged = 0;
s.fetchFailures = 0;
s.parseFailures = 0;
s.llmFailures = 0;
s.eventsGenerated = 0;
s.snapshotsInserted = 0;
const lim = Number($env.TOOLS_MONITOR_LIMIT);
const items = $input.all();
if (Number.isFinite(lim) && lim > 0) return items.slice(0, Math.floor(lim));
return items;
`;

const SUMMARIZE_CODE = `const s = $getWorkflowStaticData('global');
return [{
  json: {
    toolsProcessed: Object.keys(s.toolsProcessedIds || {}).length,
    sourcesChecked: Number(s.sourcesChecked || 0),
    sourcesChanged: Number(s.sourcesChanged || 0),
    sourcesUnchanged: Number(s.sourcesUnchanged || 0),
    fetchFailures: Number(s.fetchFailures || 0),
    parseFailures: Number(s.parseFailures || 0),
    llmFailures: Number(s.llmFailures || 0),
    eventsGenerated: Number(s.eventsGenerated || 0),
    snapshotsInserted: Number(s.snapshotsInserted || 0),
    candidatesDiscovered: 0,
    candidatesRejected: 0,
    candidatesNeedsReview: 0,
  },
}];
`;

const wf = JSON.parse(readFileSync(collectorPath, "utf8"));

wf.id = "aiRadarToolsMonitor";
wf.name = "AI Radar — Tools Monitor";
wf.active = false;

wf.nodes = wf.nodes.filter(
  (n) => n.name !== "Discover GitHub candidates" && n.name !== "Discovery note",
);

const setup = wf.nodes.find((n) => n.name === "Setup");
setup.parameters.content = `## AI Radar — Tools Monitor

Schedule: 08:30 Europe/Madrid (después de GitHub 07:00 y Tools Discovery 08:00).

1. Credencial **Radar Postgres** (host Docker \`postgres\`, user \`radar\`).
2. Credencial **Groq** (\`GROQ_API_KEY\`) — modelo \`openai/gpt-oss-120b\`.
3. El HTML oficial es DATA no confiable. El LLM no calcula Tool Radar Score.
4. HTTP 4xx/5xx: \`source_unavailable\`; no tocar \`tool_plans\`.
5. Hash de región igual → skip LLM.
6. Homepage/docs/github/status: solo \`last_checked_at\`, sin LLM.
7. Tras el loop: \`SELECT public.refresh_tool_seo()\`.
8. Revalidate Next solo si este ciclo insertó eventos o snapshots.
9. Prueba: \`TOOLS_MONITOR_LIMIT\` en env de n8n (nunca \`NEXT_PUBLIC_\`).

Lógica de referencia: \`ai-development-radar/lib/tools/\` (\`npm test\`).
Runbook: \`docs/n8n/tools-monitor.md\`.
Sincronizar Code: \`node scripts/patch-tools-monitor.mjs\`.`;

const schedule = wf.nodes.find((n) => n.name === "Schedule Trigger");
schedule.parameters.rule.interval[0].triggerAtHour = 8;
schedule.parameters.rule.interval[0].triggerAtMinute = 30;

const loop = wf.nodes.find((n) => n.name === "Loop Sources");
loop.parameters.batchSize = 4;

const fetchNode = wf.nodes.find((n) => n.name === "Fetch Official Source");
fetchNode.parameters.headerParameters.parameters[0].value =
  "AI-Development-Radar/1.0 (tools-monitor; +https://aidevradar.com)";
fetchNode.retryOnFail = true;
fetchNode.maxTries = 3;
fetchNode.waitBetweenTries = 5000;
fetchNode.continueOnFail = true;
fetchNode.alwaysOutputData = true;

const load = wf.nodes.find((n) => n.name === "Load tool sources");
load.parameters.query = load.parameters.query
  .replace(
    "i.stars,",
    "COALESCE(i.stars, (SELECT r.stars FROM public.radar_items r WHERE r.type = 'repo' AND (r.id = i.linked_repo_id OR r.url = i.github_url OR r.github_url = i.github_url) LIMIT 1)) AS stars,",
  )
  .replace(
    "'NEW_FREE_PLAN','FREE_PLAN_REMOVED','NEW_PAID_PLAN','PLAN_REMOVED'",
    "'NEW_FREE_PLAN','FREE_PLAN_REMOVED','NEW_PAID_PLAN','PLAN_REMOVED','PLAN_RENAMED','FREE_TRIAL_ADDED','FREE_TRIAL_REMOVED','TRIAL_CHANGED'",
  );

const inspect = wf.nodes.find((n) => n.name === "Inspect Source");
inspect.parameters.jsCode = INSPECT_CODE;
inspect.continueOnFail = true;

const sanitize = wf.nodes.find((n) => n.name === "Sanitize + classify");
const oldClassifyStart = sanitize.parameters.jsCode.indexOf("function percentageChange(prev, next) {");
const oldClassifyEnd = sanitize.parameters.jsCode.indexOf("function clamp(n)");
if (oldClassifyStart < 0 || oldClassifyEnd < 0) {
  throw new Error("Sanitize + classify: could not find classify functions to replace");
}
sanitize.parameters.jsCode =
  sanitize.parameters.jsCode.slice(0, oldClassifyStart) +
  CLASSIFY_JS +
  "\n" +
  sanitize.parameters.jsCode.slice(oldClassifyEnd);

const bumpNeedle = "const persistSql = 'DO $radar$ BEGIN ' + stmts.map((s) => s.endsWith(';') ? s : s + ';').join(' ') + ' END $radar$;';\n\nreturn [{";
if (!sanitize.parameters.jsCode.includes(bumpNeedle)) {
  throw new Error("Sanitize + classify: persistSql return block not found");
}
sanitize.parameters.jsCode = sanitize.parameters.jsCode.replace(
  bumpNeedle,
  `const persistSql = 'DO $radar$ BEGIN ' + stmts.map((s) => s.endsWith(';') ? s : s + ';').join(' ') + ' END $radar$;';

const stats = $getWorkflowStaticData('global');
stats.eventsGenerated = Number(stats.eventsGenerated || 0) + events.length;
if (!keepExistingPlans) stats.snapshotsInserted = Number(stats.snapshotsInserted || 0) + plans.length;
if (inspect.shouldRunLlm && keepExistingPlans) stats.llmFailures = Number(stats.llmFailures || 0) + 1;

return [{`,
);

const extract = wf.nodes.find((n) => n.name === "Extract pricing JSON");
extract.continueOnFail = true;

wf.nodes.push(
  {
    parameters: { jsCode: LIMIT_RESET_CODE },
    id: "limit-reset-counters",
    name: "Limit + reset counters",
    type: "n8n-nodes-base.code",
    typeVersion: 2,
    position: [420, 300],
  },
  {
    parameters: { jsCode: SUMMARIZE_CODE },
    id: "summarize-cycle",
    name: "Summarize cycle",
    type: "n8n-nodes-base.code",
    typeVersion: 2,
    position: [840, 560],
  },
  {
    parameters: {
      conditions: {
        options: {
          caseSensitive: true,
          leftValue: "",
          typeValidation: "loose",
          version: 2,
        },
        conditions: [
          {
            id: "meaningful-writes",
            leftValue: "={{ Number($json.eventsGenerated) > 0 || Number($json.snapshotsInserted) > 0 }}",
            rightValue: true,
            operator: {
              type: "boolean",
              operation: "true",
              singleValue: true,
            },
          },
        ],
        combinator: "and",
      },
      options: {},
    },
    id: "if-meaningful-writes",
    name: "If meaningful writes",
    type: "n8n-nodes-base.if",
    typeVersion: 2.2,
    position: [1120, 560],
  },
  {
    parameters: {
      method: "POST",
      url: "={{ ($env.RADAR_WEB_URL || 'http://host.docker.internal:3000') + '/api/revalidate' }}",
      sendHeaders: true,
      headerParameters: {
        parameters: [
          { name: "Content-Type", value: "application/json" },
          { name: "x-radar-secret", value: "={{ $env.REVALIDATE_SECRET }}" },
        ],
      },
      sendBody: true,
      specifyBody: "json",
      jsonBody: "{}",
      options: {},
    },
    id: "revalidate-web",
    name: "Revalidate Next.js",
    type: "n8n-nodes-base.httpRequest",
    typeVersion: 4.2,
    position: [1400, 480],
    continueOnFail: true,
  },
);

wf.connections["Load tool sources"] = {
  main: [[{ node: "Limit + reset counters", type: "main", index: 0 }]],
};
wf.connections["Limit + reset counters"] = {
  main: [[{ node: "Loop Sources", type: "main", index: 0 }]],
};
wf.connections["Refresh tool SEO"] = {
  main: [[{ node: "Summarize cycle", type: "main", index: 0 }]],
};
wf.connections["Summarize cycle"] = {
  main: [[{ node: "If meaningful writes", type: "main", index: 0 }]],
};
wf.connections["If meaningful writes"] = {
  main: [[{ node: "Revalidate Next.js", type: "main", index: 0 }], []],
};
delete wf.connections["Discover GitHub candidates"];

writeFileSync(monitorPath, JSON.stringify(wf, null, 2) + "\n");
console.log("Wrote", monitorPath);
