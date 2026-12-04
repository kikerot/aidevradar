/**
 * Translate skill summaries, rationale and use cases to neutral Spanish.
 * Reads the English fields and writes the *_es columns.
 *
 * Usage:
 *   node --env-file=.env.local scripts/translate-skills.mjs
 *   node --env-file=.env.local scripts/translate-skills.mjs --missing
 *   node --env-file=.env.local scripts/translate-skills.mjs --dry-run
 */
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const ONLY_MISSING = process.argv.includes("--missing");
const LIMIT = Number(process.argv.find((arg) => arg.startsWith("--limit="))?.split("=")[1] ?? 0);
const MODEL = "openai/gpt-oss-20b";
const BATCH = 6;

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });
const groqKey = process.env.GROQ_API_KEY;
if (!groqKey) throw new Error("Missing GROQ_API_KEY");

const rows = await sql`
  select slug, name, ai_summary, why_it_matters, main_use_cases
  from public.radar_items
  where type = 'skill' and ai_summary is not null
  ${ONLY_MISSING ? sql`and (ai_summary_es is null or why_it_matters_es is null)` : sql``}
  order by installs desc nulls last
  ${LIMIT > 0 ? sql`limit ${LIMIT}` : sql``}
`;

const translations = new Map();

function toCases(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function promptFor(payload) {
  return {
    model: MODEL,
    temperature: 0.1,
    max_tokens: 4096,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You translate developer content from English to natural, neutral Spanish. " +
          "Translate ALL three fields: summary, why and every string in use_cases. " +
          "Do not copy English text into the output; the only allowed English is product names, company names, CLI commands, model names, code, file names and technical acronyms. " +
          "Keep 'skill' as 'skill' (do not translate it as 'habilidad'). " +
          "Avoid literal calques: translate meaning, not word by word. " +
          "Do not add or remove information and do not use marketing language. " +
          "Return valid JSON: {\"items\":[{\"slug\":\"...\",\"summary\":\"...\",\"why\":\"...\",\"use_cases\":[\"...\"]}]}. " +
          "Keep the same number of sentences and the same number of use cases.",
      },
      { role: "user", content: JSON.stringify(payload) },
    ],
  };
}

async function requestTranslations(payload) {
  const body = promptFor(payload);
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
    if (res.status === 400 && payload.length > 1) {
      const mid = Math.ceil(payload.length / 2);
      return [
        ...(await requestTranslations(payload.slice(0, mid))),
        ...(await requestTranslations(payload.slice(mid))),
      ];
    }
    if (!res.ok) {
      const bodyText = await res.text();
      throw new Error(`Groq HTTP ${res.status}: ${bodyText.slice(0, 500)}`);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    return parsed?.items ?? [];
  }
  return [];
}

let updated = 0;
const failures = [];
for (let offset = 0; offset < rows.length; offset += BATCH) {
  const payload = rows.slice(offset, offset + BATCH).map((row) => ({
    slug: row.slug,
    summary: row.ai_summary ?? "",
    why: row.why_it_matters ?? "",
    use_cases: toCases(row.main_use_cases),
  }));

  try {
    let items = await requestTranslations(payload);
    const returned = new Set(items.map((item) => item?.slug));
    const missing = payload.filter((item) => !returned.has(item.slug));
    if (missing.length) {
      const retry = await requestTranslations(missing);
      items = [...items, ...retry];
    }
    const returnedAfterRetry = new Set(items.map((item) => item?.slug));
    for (const item of payload.filter((entry) => !returnedAfterRetry.has(entry.slug))) {
      items = [...items, ...(await requestTranslations([item]))];
    }
    for (const item of items) {
      if (typeof item.slug !== "string") continue;
      const summary = String(item.summary ?? "").trim();
      const why = String(item.why ?? "").trim();
      const useCases = Array.isArray(item.use_cases)
        ? item.use_cases.map((value) => String(value).trim()).filter(Boolean)
        : [];
      if (!summary) continue;
      translations.set(item.slug, { summary, why, useCases });
      if (!DRY_RUN) {
        await sql`
          update public.radar_items
          set ai_summary_es = ${summary},
              why_it_matters_es = ${why || null},
              main_use_cases_es = ${sql.json(useCases)}
          where slug = ${item.slug} and type = 'skill'
        `;
      }
      updated += 1;
    }
  } catch (error) {
    failures.push({ offset, error: String(error?.message ?? error) });
  }
  process.stdout.write(".");
}

process.stdout.write("\n");

console.log(DRY_RUN ? "DRY RUN" : "TRANSLATED", updated, "of", rows.length, "FAILED", failures.length);
if (failures.length) console.log(failures);
if (translations.size) {
  const first = rows.find((row) => translations.has(row.slug));
  if (first) console.log(JSON.stringify({ slug: first.slug, ...translations.get(first.slug) }, null, 2));
}
await sql.end();
