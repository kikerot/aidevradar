/**
 * Backfill English editorial text for the daily radar (/en pages).
 * The daily edition is authored in Spanish; this translates the editorial
 * fields into *_en keys inside the radar_daily JSONB columns so the English
 * locale renders English instead of leaking Spanish.
 *
 * Usage:
 *   node --env-file=.env.local scripts/translate-radar-en.mjs
 *   node --env-file=.env.local scripts/translate-radar-en.mjs --limit=3
 *   node --env-file=.env.local scripts/translate-radar-en.mjs --missing
 *   node --env-file=.env.local scripts/translate-radar-en.mjs --dry-run
 */
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const ONLY_MISSING = process.argv.includes("--missing");
const LIMIT = Number(process.argv.find((arg) => arg.startsWith("--limit="))?.split("=")[1] ?? 5);
const MODEL = "openai/gpt-oss-20b";
const BATCH = 12;

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });
const groqKey = process.env.GROQ_API_KEY;
if (!groqKey) throw new Error("Missing GROQ_API_KEY");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function dateKey(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

async function requestTranslations(texts) {
  const body = {
    model: MODEL,
    temperature: 0.1,
    max_tokens: 4096,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You translate developer-facing editorial text from Spanish to natural, neutral English. " +
          "Translate each string. Keep product names, company names, CLI commands, model names, code, " +
          "file names and technical acronyms unchanged. If a string is already in English, return it unchanged. " +
          "Do not add or remove information and do not use marketing language. " +
          'Return ONLY valid JSON: {"items":["translated1","translated2",...]} with exactly the same ' +
          "number of items, in the same order.",
      },
      { role: "user", content: JSON.stringify(texts) },
    ],
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${groqKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429) {
      await sleep(15_000 * (attempt + 1));
      continue;
    }
    if (res.status === 400 && texts.length > 1) {
      const mid = Math.ceil(texts.length / 2);
      return [
        ...(await requestTranslations(texts.slice(0, mid))),
        ...(await requestTranslations(texts.slice(mid))),
      ];
    }
    if (!res.ok) {
      const bodyText = await res.text();
      throw new Error(`Groq HTTP ${res.status}: ${bodyText.slice(0, 400)}`);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    return parsed?.items ?? [];
  }
  return [];
}

async function translateBatch(texts) {
  const out = new Array(texts.length).fill("");
  for (let offset = 0; offset < texts.length; offset += BATCH) {
    const slice = texts.slice(offset, offset + BATCH);
    let items = await requestTranslations(slice);
    // Retry missing once, then one-by-one.
    if (items.length < slice.length) items = [...items, ...(await requestTranslations(slice.slice(items.length)))];
    for (let i = 0; i < slice.length; i++) {
      out[offset + i] = String(items[i] ?? "").trim();
    }
  }
  return out;
}

function collectTargets(edition) {
  const targets = [];
  const push = (obj, field, text) => {
    if (typeof text === "string" && text.trim()) targets.push({ obj, field, text: text.trim() });
  };

  for (const col of ["repos", "skills", "mcps", "llms"]) {
    for (const it of Array.isArray(edition[col]) ? edition[col] : []) {
      push(it, "summary", it.summary);
      push(it, "why_it_matters", it.why_it_matters);
      push(it, "selection_reason", it.selection_reason);
    }
  }
  for (const it of Array.isArray(edition.price_changes) ? edition.price_changes : []) {
    push(it, "why_it_matters", it.why_it_matters);
  }
  for (const it of Array.isArray(edition.try_this_week) ? edition.try_this_week : []) {
    push(it, "reason", it.reason);
  }
  for (const it of Array.isArray(edition.tools) ? edition.tools : []) {
    push(it, "why_it_matters", it.why_it_matters);
  }
  return targets;
}

const editions = await sql`
  select radar_date, repos, skills, mcps, llms, price_changes, try_this_week, tools
  from public.radar_daily
  order by radar_date desc
  limit ${LIMIT}
`;

let updated = 0;
const failures = [];

for (const edition of editions) {
  const dk = dateKey(edition.radar_date);
  const targets = collectTargets(edition);
  const pending = ONLY_MISSING
    ? targets.filter((t) => !t.obj[`${t.field}_en`]?.trim())
    : targets;

  if (!pending.length) {
    console.log(`${dk}: nothing to translate`);
    continue;
  }

  try {
    const translated = await translateBatch(pending.map((t) => t.text));
    for (let i = 0; i < pending.length; i++) {
      pending[i].obj[`${pending[i].field}_en`] = translated[i] || null;
    }
    if (!DRY_RUN) {
      await sql`
        update public.radar_daily
        set repos = ${sql.json(edition.repos)},
            skills = ${sql.json(edition.skills)},
            mcps = ${sql.json(edition.mcps)},
            llms = ${sql.json(edition.llms)},
            price_changes = ${sql.json(edition.price_changes)},
            try_this_week = ${sql.json(edition.try_this_week)},
            tools = ${sql.json(edition.tools)}
        where radar_date = ${dk}::date
      `;
    }
    updated += pending.length;
    console.log(`${dk}: translated ${pending.length} fields`);
  } catch (error) {
    failures.push({ date: dk, error: String(error?.message ?? error) });
  }
}

console.log(DRY_RUN ? "DRY RUN" : "TRANSLATED", updated, "fields across", editions.length, "editions; FAILED", failures.length);
if (failures.length) console.log(failures);
await sql.end();
