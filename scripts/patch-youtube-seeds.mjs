import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = join(import.meta.dirname, "..", "n8n", "ai-radar-youtube-collector.json");
const wf = JSON.parse(readFileSync(path, "utf8"));

const seeds = [
  { channelId: "UC8LeXCWOalN8SxlrPcG-PaQ", name: "midudev" },
  { channelId: "UC4FHiPgS1KXkUMx3dxBUtPg", name: "HolaMundo" },
  { channelId: "UCxPD7bsocoAMq8Dj18kmGyQ", name: "MoureDev" },
  { channelId: "UCX9NJ471o7Wie1DQe94RVIg", name: "Fazt" },
  { channelId: "UCMn28O1sQGochG94HdlthbA", name: "Fazt Code" },
  { channelId: "UCVsiHnTNORDqa9558-x9RSw", name: "Fatz Dev" },
  { channelId: "UCl5-lvQyfILb-l2abPk4Ntg", name: "Inteligencia Artificial" },
  { channelId: "UCOTko-zmnQTcOxSRdg5_uOQ", name: "Dot CSV Lab" },
  { channelId: "UCy5znSnfMsDwaLlROnZ7Qbg", name: "Dot CSV" },
];

const idsLiteral = JSON.stringify(seeds.map((s) => s.channelId));

const emit = wf.nodes.find((n) => n.name === "Emit Search Queries");
const score = wf.nodes.find((n) => n.name === "Score Videos");
if (!emit || !score) throw new Error("missing nodes");

emit.parameters.jsCode = emit.parameters.jsCode.replace(
  /const seeds = \[[\s\S]*?\];/,
  `const seeds = ${JSON.stringify(seeds)};`,
);

const before = score.parameters.jsCode;
score.parameters.jsCode = score.parameters.jsCode.replace(
  /\["UC8LeXCWOalN8SxlrPcG-PaQ"[^\]]*\]/g,
  idsLiteral,
);
if (score.parameters.jsCode === before) {
  throw new Error("Score Videos seed array not found");
}

new Function(emit.parameters.jsCode);
new Function(score.parameters.jsCode);

writeFileSync(path, `${JSON.stringify(wf, null, 2)}\n`);
console.log("seeds", seeds.length);
console.log("emit ok", emit.parameters.jsCode.includes("dotCSVlab") || emit.parameters.jsCode.includes("Dot CSV Lab"));
console.log("fatz in score", score.parameters.jsCode.includes("UCVsiHnTNORDqa9558-x9RSw"));
