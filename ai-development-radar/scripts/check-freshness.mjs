import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });

const q = async (label, query) => {
  try {
    const rows = await sql.unsafe(query);
    console.log(label, "→", JSON.stringify(rows[0] ?? null));
  } catch (e) {
    console.log(label, "→ ERROR:", e.message.slice(0, 120));
  }
};

await q("radar_trending (latest):", `select name, analyzed_at, trend_score from public.radar_trending order by analyzed_at desc limit 1`);
await q("skill_growth latest metric_date:", `select max(metric_date)::text as max_date from public.skill_growth`);
await q("llm_price_changes latest metric_date:", `select max(metric_date)::text as max_date from public.llm_price_changes`);
await q("radar_items latest first_seen:", `select max(first_seen)::text as max_first_seen from public.radar_items`);
await q("youtube_video_radar latest analyzed:", `select max(analyzed_at)::text as max_analyzed from public.youtube_video_radar`);
await q("tool_events latest detected:", `select max(detected_at)::text as max_detected from public.tool_events`);
await q("radar_daily latest:", `select max(radar_date)::text as max_date from public.radar_daily`);

await sql.end();
