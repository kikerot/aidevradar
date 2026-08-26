import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-tools-monitor.json");
const wf = JSON.parse(readFileSync(path, "utf8"));
const sanitize = wf.nodes.find((n) => n.name === "Sanitize + classify");
if (!sanitize) throw new Error("missing sanitize");

const OLD = `const inspect = $('Inspect Source').item.json;
const llm = $input.first().json || {};
`;

const NEW = `const llmItem = $input.first();
const llm = llmItem.json || {};
const inspectAll = $('Inspect Source').all();
let inspect = (inspectAll[0] && inspectAll[0].json) || {};
try {
  const p = llmItem.pairedItem;
  const idx = typeof p === 'object' && p !== null
    ? (Array.isArray(p) ? p[0]?.item : p.item)
    : 0;
  if (Number.isFinite(idx) && inspectAll[idx]) {
    inspect = inspectAll[idx].json;
  } else {
    const candidates = inspectAll.map((i) => i.json).filter((j) => j && j.shouldRunLlm);
    // Prefer unfinished pricing rows still without plans when multiple LLM branches finish out of order.
    inspect = candidates.find((j) => Array.isArray(j.current_plans) && j.current_plans.length === 0)
      || candidates[candidates.length - 1]
      || inspect;
  }
} catch (e) {
  const candidates = inspectAll.map((i) => i.json).filter((j) => j && j.shouldRunLlm);
  inspect = candidates[candidates.length - 1] || inspect;
}
`;

if (!sanitize.parameters.jsCode.includes(OLD)) {
  if (sanitize.parameters.jsCode.includes("pairedItem")) {
    console.log("already patched");
  } else {
    throw new Error("sanitize header not found");
  }
} else {
  sanitize.parameters.jsCode = sanitize.parameters.jsCode.replace(OLD, NEW);
  writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
  console.log("patched sanitize inspect pairing");
}
