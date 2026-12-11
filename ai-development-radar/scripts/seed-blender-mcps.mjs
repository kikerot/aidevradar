/**
 * One-off seed: Blender MCP cluster as new radar items (+ today's metrics).
 *
 * Why: the MCP collector only ingests servers the registry reports as updated in
 * the last 2 days, and /new only shows the latest batch. This adds the Blender
 * cluster as genuinely new-to-the-radar items so they can be tracked.
 *
 * Daily tracking afterwards is handled by the WATCHLIST step in
 * run-daily-pipeline.mjs (scripts/radar-watchlist.json).
 *
 * Run from ai-development-radar/:
 *   node --env-file=../.env --env-file=.env.local scripts/seed-blender-mcps.mjs --dry-run
 *   node --env-file=../.env --env-file=.env.local scripts/seed-blender-mcps.mjs
 */
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const DB = process.env.DATABASE_URL;
if (!DB) throw new Error("Missing DATABASE_URL");
if (!DRY_RUN && /localhost|127\.0\.0\.1/.test(DB)) {
  throw new Error("DATABASE_URL must point to Supabase (production), not localhost.");
}

const sql = postgres(DB, { max: 2, prepare: false, connect_timeout: 20 });
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const REGISTRY = "https://registry.modelcontextprotocol.io/v0.1/servers";

const MCPS = [
  { registry: "io.github.mifsopo1/mifblender", slug: "mifblender" },
  { registry: "com.blenderbridge/blender-bridge", slug: "blender-bridge" },
  { registry: "io.github.Ker102/vipermesh-blender", slug: "vipermesh-blender" },
  { registry: "io.github.khoap1220-hue/blender-mcp-suite", slug: "blender-mcp-suite" },
  { registry: "io.github.mohakmalviya/frugal-blender-mcp", slug: "frugal-blender-mcp" },
  { registry: "io.github.nirholas/blender-mcp", slug: "three-ws-blender" },
  { registry: "io.github.pzalutski-pixel/blenderlens", slug: "blenderlens" },
];

// Reference implementation: not published in the MCP registry, tracked as a repo.
const REPOS = [{ full: "ahujasid/blender-mcp", slug: "blender-mcp" }];

const madridDate = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function esc(v) {
  if (v === null || v === undefined || v === "") return "NULL";
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (Array.isArray(v) || typeof v === "object") return "'" + JSON.stringify(v).replace(/'/g, "''") + "'::jsonb";
  return "'" + String(v).replace(/'/g, "''") + "'";
}

async function registryEntry(name) {
  const res = await fetch(`${REGISTRY}?search=${encodeURIComponent(name)}&version=latest&limit=50`);
  if (!res.ok) throw new Error(`registry HTTP ${res.status} for ${name}`);
  const data = await res.json();
  return (
    (data?.servers || []).find(
      (e) =>
        e.server?.name === name &&
        e._meta?.["io.modelcontextprotocol.registry/official"]?.isLatest !== false,
    ) ?? null
  );
}

async function githubRepo(fullName) {
  const res = await fetch(`https://api.github.com/repos/${fullName}`, {
    headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json" },
  });
  if (!res.ok) return null;
  return res.json();
}

// first_seen and slug are only written on insert: re-running must not reset them.
async function upsertItem(item) {
  const cols = Object.keys(item);
  const updates = cols
    .filter((c) => c !== "source" && c !== "external_id" && c !== "slug" && c !== "first_seen")
    .map((c) => `${c}=EXCLUDED.${c}`);
  const rows = await sql.unsafe(
    `INSERT INTO public.radar_items (${cols.join(",")})
     VALUES (${Object.values(item).map(esc).join(",")})
     ON CONFLICT (source, external_id) DO UPDATE SET ${updates.join(",")}
     RETURNING id, (xmax = 0) AS was_inserted`,
  );
  return Array.isArray(rows) ? rows[0] : rows;
}

async function upsertMetric(itemId, stars, forks) {
  await sql.unsafe(
    `INSERT INTO public.radar_metrics (item_id, metric_date, stars, forks)
     VALUES ('${itemId}'::uuid, '${madridDate()}'::date, ${esc(stars)}, ${esc(forks)})
     ON CONFLICT (item_id, metric_date)
     DO UPDATE SET stars=EXCLUDED.stars, forks=EXCLUDED.forks`,
  );
}

const md = madridDate();
console.log(`seed Blender MCPs · metric_date=${md}${DRY_RUN ? " · DRY RUN" : ""}\n`);

for (const cfg of MCPS) {
  const entry = await registryEntry(cfg.registry);
  if (!entry) {
    console.log(`SKIP  ${cfg.registry} (not found in registry)`);
    continue;
  }
  const s = entry.server;
  const meta = entry._meta?.["io.modelcontextprotocol.registry/official"] || {};
  const repoUrl = s.repository?.url || null;
  const m = String(repoUrl || "").match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  const full = m ? `${m[1]}/${m[2].replace(/\.git$/, "")}` : null;
  const gh = full ? await githubRepo(full) : null;

  const item = {
    name: s.title || s.name,
    type: "mcp",
    source: "mcp-registry",
    url: s.websiteUrl || repoUrl || s.remotes?.[0]?.url || null,
    external_id: s.name,
    description: s.description ?? null,
    version: s.version ?? null,
    repository_url: repoUrl,
    website_url: s.websiteUrl ?? null,
    package_registry: s.packages?.[0]?.registryType ?? null,
    transport_type: s.remotes?.[0]?.type || s.packages?.[0]?.transport?.type || null,
    is_remote: (s.remotes?.length || 0) > 0,
    requires_credentials: (s.remotes || []).some((r) => (r.headers || []).some((h) => h.isSecret || h.isRequired)),
    published_at: meta.publishedAt ?? null,
    source_updated_at: meta.updatedAt ?? null,
    registry_status: meta.status ?? null,
    is_open_source: Boolean(full),
    stars: gh?.stargazers_count ?? null,
    forks: gh?.forks_count ?? null,
    language: gh?.language ?? null,
    raw_data: entry,
    slug: cfg.slug,
    last_seen: new Date().toISOString(),
  };

  if (DRY_RUN) {
    console.log(`PLAN  ${colPad(item.name, 34)} ${colPad(`/${cfg.slug}`, 22)} ${gh ? gh.stargazers_count + "★" : "no repo"}`);
    continue;
  }
  const row = await upsertItem(item);
  if (gh) await upsertMetric(row.id, gh.stargazers_count ?? null, gh.forks_count ?? null);
  console.log(`${row.was_inserted ? "NEW " : "UPD "} ${colPad(item.name, 34)} ${colPad(`/${cfg.slug}`, 22)} ${gh ? gh.stargazers_count + "★" : "no repo"}`);
}

for (const cfg of REPOS) {
  const gh = await githubRepo(cfg.full);
  if (!gh) {
    console.log(`SKIP  ${cfg.full} (GitHub HTTP error)`);
    continue;
  }
  const item = {
    name: gh.full_name,
    type: "repo",
    source: "github",
    url: gh.html_url,
    external_id: gh.full_name,
    description: gh.description ?? null,
    stars: gh.stargazers_count ?? null,
    forks: gh.forks_count ?? null,
    language: gh.language ?? null,
    is_free: true,
    is_open_source: true,
    slug: cfg.slug,
    last_seen: new Date().toISOString(),
  };

  if (DRY_RUN) {
    console.log(`PLAN  ${colPad(item.name, 34)} ${colPad(`/${cfg.slug}`, 22)} ${gh.stargazers_count}★`);
    continue;
  }
  const row = await upsertItem(item);
  await upsertMetric(row.id, gh.stargazers_count ?? null, gh.forks_count ?? null);
  console.log(`${row.was_inserted ? "NEW " : "UPD "} ${colPad(item.name, 34)} ${colPad(`/${cfg.slug}`, 22)} ${gh.stargazers_count}★`);
}

function colPad(value, width) {
  const s = String(value ?? "");
  return s.length >= width ? s.slice(0, width - 1) + "…" : s.padEnd(width, " ");
}

if (!DRY_RUN) {
  const refreshed = await sql`select public.refresh_radar_seo() as updated`;
  console.log(`\nrefresh_radar_seo → ${refreshed[0]?.updated ?? "?"} rows updated`);

  const rows = await sql`
    select type, name, slug, stars, seo_indexable, radar_score
    from public.radar_catalog
    where slug in (
      'mifblender','blender-bridge','vipermesh-blender','blender-mcp-suite',
      'frugal-blender-mcp','three-ws-blender','blenderlens','blender-mcp'
    )
    order by type, radar_score desc nulls last`;
  console.table(rows);
}

await sql.end();
