/**
 * Reclassify skills into a stable, developer-friendly category taxonomy.
 * Batches 10 skills per Groq request and writes the result to radar_items.category.
 *
 * Usage:
 *   node --env-file=.env.local scripts/classify-skills.mjs
 *   node --env-file=.env.local scripts/classify-skills.mjs --dry-run
 */
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const MODEL = "openai/gpt-oss-120b";
const BATCH = 10;

const CATEGORIES = [
  "Diseño y UI",
  "Frontend",
  "Testing y QA",
  "SEO",
  "Anti-slop",
  "Vídeo y media",
  "Datos y bases de datos",
  "Cloud e infraestructura",
  "Seguridad",
  "IA y modelos",
  "Agentes y automatización",
  "Desarrollo y arquitectura",
  "Documentación y escritura",
  "Marketing y contenido",
  "Mobile",
  "Productividad",
];

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });
const groqKey = process.env.GROQ_API_KEY;
if (!groqKey) throw new Error("Missing GROQ_API_KEY");

const rows = await sql`
  select slug, name, description, ai_summary, category
  from public.radar_items
  where type = 'skill'
  order by installs desc nulls last
`;

const results = new Map();

function overrideCategory(name, description, fallback) {
  const n = name.toLowerCase();
  if (/\bslop\b|anti-prose/.test(n)) return "Anti-slop";
  if (/\bseo\b/.test(n)) return "SEO";
  if (/twitter|reddit/.test(n)) return "Marketing y contenido";
  if (/video|image|avatar|music|media|hyperframes|remotion|slideshow|style-sampling/.test(n)) {
    return "Vídeo y media";
  }
  if (/design|figma|\bui\b|\bux\b/.test(n) && !/codebase-design/.test(n)) {
    return "Diseño y UI";
  }
  if (/azure|aks|appservice|kubernetes|entra|airunway|python-appservice|bicep|terraform/.test(n)) {
    if (/azure-ai|aigateway|foundry/.test(n)) return "IA y modelos";
    if (/storage|kusto/.test(n)) return "Datos y bases de datos";
    if (/compliance|app-registration/.test(n)) return "Seguridad";
    return "Cloud e infraestructura";
  }
  if (/\btdd\b|testing/.test(n)) return "Testing y QA";
  return fallback;
}

for (let offset = 0; offset < rows.length; offset += BATCH) {
  const batch = rows.slice(offset, offset + BATCH);
  const payload = batch.map((row) => ({
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    summary: (row.ai_summary ?? "").slice(0, 600),
  }));

  const body = {
    model: MODEL,
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You classify agent skills for a developer radar. Choose exactly one category per skill from this list:\n" +
          CATEGORIES.join("\n") +
          "\n\nRules: cloud hosting, deployment, Kubernetes, Azure infrastructure, quotas, migrations and server operations go to 'Cloud e infraestructura'. Code review, planning, tickets, debugging workflows, architecture and implementation go to 'Desarrollo y arquitectura'. Skill discovery, browsers, MCP orchestration and meta-agent workflows go to 'Agentes y automatización'. Azure AI/OpenAI/Search services go to 'IA y modelos'. Azure Storage/Kusto go to 'Datos y bases de datos'. Writing docs, skills or prompts go to 'Documentación y escritura'. UI mockups, visual design, typography and Figma go to 'Diseño y UI'. Return JSON: {\"items\":[{\"slug\":\"...\",\"category\":\"...\"}]}.",
      },
      { role: "user", content: JSON.stringify(payload) },
    ],
  };

  let parsed = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${groqKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 15_000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    parsed = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    break;
  }

  for (const item of parsed?.items ?? []) {
    if (typeof item.slug === "string" && CATEGORIES.includes(item.category)) {
      results.set(item.slug, item.category);
    }
  }
  process.stdout.write(".");
}

process.stdout.write("\n");

let updated = 0;
for (const row of rows) {
  const llmCategory = results.get(row.slug);
  if (!llmCategory) continue;
  const next = overrideCategory(row.name, row.description ?? "", llmCategory);
  if (next === row.category) continue;
  if (!DRY_RUN) {
    await sql`update public.radar_items set category = ${next} where slug = ${row.slug} and type = 'skill'`;
  }
  updated += 1;
  console.log(`${row.slug}: ${row.category ?? "—"} -> ${next}`);
}

console.log(DRY_RUN ? "DRY RUN" : "RECLASSIFIED", updated, "of", rows.length);
await sql.end();
