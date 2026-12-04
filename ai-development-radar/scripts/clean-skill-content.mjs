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
  select id, slug, ai_summary, why_it_matters, main_use_cases
  from public.radar_items
  where type = 'skill'
`;

let updated = 0;
for (const row of rows) {
  let useCases = row.main_use_cases;
  if (typeof useCases === "string") {
    try {
      useCases = JSON.parse(useCases);
    } catch {
      useCases = [];
    }
  }
  if (!Array.isArray(useCases)) useCases = [];
  const cleanedCases = useCases.map(clean).filter(Boolean);
  const summary = row.ai_summary ? clean(row.ai_summary) : null;
  const why = row.why_it_matters ? clean(row.why_it_matters) : null;
  const before = JSON.stringify([row.ai_summary, row.why_it_matters, row.main_use_cases]);
  const after = JSON.stringify([summary, why, cleanedCases]);
  if (before === after) continue;
  await sql`
    update public.radar_items
    set ai_summary = ${summary},
        why_it_matters = ${why},
        main_use_cases = ${sql.json(cleanedCases)}
    where id = ${row.id}
  `;
  updated += 1;
}

console.log("cleaned", updated, "of", rows.length);
await sql.end();
