import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-tools-collector.json");
const wf = JSON.parse(readFileSync(path, "utf8"));
const sanitize = wf.nodes.find((n) => n.name === "Sanitize + classify");
if (!sanitize) throw new Error("Sanitize node missing");
const from = String.raw`/\$\s*(\d+(?:\.\d+)?)\s*(?:\/\s*|per\s*)(mo(?:nth)?|yr|year|annual)/gi`;
const to = String.raw`/\$\s*(\d+(?:\.\d+)?)\.?\s*(?:\/\s*|per\s*)(mo(?:nth)?|yr|year|annual)/gi`;
if (!sanitize.parameters.jsCode.includes(from)) {
  // already patched?
  if (sanitize.parameters.jsCode.includes(to)) {
    console.log("already patched");
  } else {
    throw new Error("dollar regex not found");
  }
} else {
  sanitize.parameters.jsCode = sanitize.parameters.jsCode.replace(from, to);
  writeFileSync(path, JSON.stringify(wf, null, 2) + "\n");
  console.log("patched collector sanitize dollar regex");
}
