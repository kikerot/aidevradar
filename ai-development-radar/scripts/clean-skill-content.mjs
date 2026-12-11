import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });

function clean(value) {
  return String(value ?? "")
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const rows = await sql`
  select id, slug, ai_summary, why_it_matters, main_use_cases,
         ai_summary_es, why_it_matters_es, main_use_cases_es
  from public.radar_items
  where type = 'skill'
`;

function normalizeCases(value) {
  let useCases = value;
  if (typeof useCases === "string") {
    try {
      useCases = JSON.parse(useCases);
    } catch {
      useCases = [];
    }
  }
  if (!Array.isArray(useCases)) useCases = [];
  return useCases.map(clean).filter(Boolean);
}

let updated = 0;
for (const row of rows) {
  const cleanedCases = normalizeCases(row.main_use_cases);
  const cleanedCasesEs = normalizeCases(row.main_use_cases_es);
  const summary = row.ai_summary ? clean(row.ai_summary) : null;
  const why = row.why_it_matters ? clean(row.why_it_matters) : null;
  const summaryEs = row.ai_summary_es ? clean(row.ai_summary_es) : null;
  const whyEs = row.why_it_matters_es ? clean(row.why_it_matters_es) : null;
  const before = JSON.stringify([
    row.ai_summary,
    row.why_it_matters,
    row.main_use_cases,
    row.ai_summary_es,
    row.why_it_matters_es,
    row.main_use_cases_es,
  ]);
  const after = JSON.stringify([summary, why, cleanedCases, summaryEs, whyEs, cleanedCasesEs]);
  if (before === after) continue;
  await sql`
    update public.radar_items
    set ai_summary = ${summary},
        why_it_matters = ${why},
        main_use_cases = ${sql.json(cleanedCases)},
        ai_summary_es = ${summaryEs},
        why_it_matters_es = ${whyEs},
        main_use_cases_es = ${sql.json(cleanedCasesEs)}
    where id = ${row.id}
  `;
  updated += 1;
}

console.log("cleaned", updated, "of", rows.length);
await sql.end();
