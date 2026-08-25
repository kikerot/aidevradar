import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-youtube-collector.json");
const wf = JSON.parse(readFileSync(path, "utf8"));

const SEED_IDS = [
  "UC8LeXCWOalN8SxlrPcG-PaQ",
  "UC4FHiPgS1KXkUMx3dxBUtPg",
  "UCxPD7bsocoAMq8Dj18kmGyQ",
  "UCX9NJ471o7Wie1DQe94RVIg",
  "UCMn28O1sQGochG94HdlthbA",
  "UCVsiHnTNORDqa9558-x9RSw",
  "UCl5-lvQyfILb-l2abPk4Ntg",
  "UCOTko-zmnQTcOxSRdg5_uOQ",
  "UCy5znSnfMsDwaLlROnZ7Qbg",
];

const flat = wf.nodes.find((n) => n.name === "Flatten Videos");
const emit = wf.nodes.find((n) => n.name === "Emit Search Queries");
if (!flat || !emit) throw new Error("missing nodes");

let code = flat.parameters.jsCode;
if (!code.includes("SEED_CHANNELS")) {
  code = code.replace(
    "const MIN_CONTENT = 180;",
    `const MIN_CONTENT = 180;\nconst SEED_CHANNELS = new Set(${JSON.stringify(SEED_IDS)});`,
  );
  code = code.replace(
    "function reject(title, description, duration) {",
    "function reject(title, description, duration, channelId) {",
  );
  code = code.replace(
    "if ((duration != null && duration < MIN_CONTENT) || /#shorts?\\b/i.test(t) || /#shorts?\\b/i.test(d) || /\\bshorts\\b/i.test(t)) return true;\n  if (CLICKBAIT.test(t) || HASHTAG_SPAM.test(t)) return true;",
    "if ((duration != null && duration < MIN_CONTENT) || /#shorts?\\b/i.test(t) || /#shorts?\\b/i.test(d) || /\\bshorts\\b/i.test(t)) return true;\n  if (SEED_CHANNELS.has(channelId)) return false;\n  if (CLICKBAIT.test(t) || HASHTAG_SPAM.test(t)) return true;",
  );
  code = code.replace(
    "if (reject(title, description, duration)) continue;",
    'if (reject(title, description, duration, snippet.channelId || "")) continue;',
  );
  flat.parameters.jsCode = code;
}

emit.parameters.jsCode = emit.parameters.jsCode
  .replace(/hours: 168/g, "hours: 336")
  .replace(/hours: 336/g, "hours: 336"); // noop idempotent

new Function(flat.parameters.jsCode);
new Function(emit.parameters.jsCode);
writeFileSync(path, `${JSON.stringify(wf, null, 2)}\n`);
console.log("ok seed-bypass", flat.parameters.jsCode.includes("SEED_CHANNELS.has(channelId)"));
console.log("seed window", (emit.parameters.jsCode.match(/hours: 336/g) || []).length);
