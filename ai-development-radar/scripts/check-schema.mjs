import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });

const tables = ["radar_trending","skill_growth","mcp_trending","llm_trending","llm_price_changes","radar_metrics","radar_items","radar_daily","tool_events","youtube_video_radar"];
const rows = await sql`
  select c.relname, c.relkind
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = any(${tables})
`;
const kind = { r: "TABLE", v: "VIEW", m: "MATVIEW" };
for (const r of rows) {
  console.log(`${r.relname.padEnd(24)} → ${kind[r.relkind] ?? r.relkind}`);
}
await sql.end();
