/**
 * Extract a logo and a header image from each tool's official website.
 * Images are downloaded, normalized with sharp and stored under
 * public/tools/{logo,hero}/<slug>.webp so the site never hotlinks them.
 *
 * Usage:
 *   node --env-file=.env.local scripts/enrich-tool-visuals.mjs
 *   node --env-file=.env.local scripts/enrich-tool-visuals.mjs --force
 *   node --env-file=.env.local scripts/enrich-tool-visuals.mjs --slug=claude-code
 *   node --env-file=.env.local scripts/enrich-tool-visuals.mjs --dry-run
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import sharp from "sharp";

const DRY_RUN = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const ONLY_SLUG = process.argv.find((arg) => arg.startsWith("--slug="))?.split("=")[1] ?? null;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const MAX_BYTES = 12 * 1024 * 1024;

const root = process.cwd();
const heroDir = path.join(root, "public", "tools", "hero");
const logoDir = path.join(root, "public", "tools", "logo");

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 15 });

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&#38;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function absolute(base, href) {
  try {
    return new URL(decodeEntities(href), base).toString();
  } catch {
    return null;
  }
}

function metaContent(html, name) {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return null;
}

function iconCandidates(html, base) {
  const out = [];
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\bicon\b/i.test(tag)) continue;
    const rel = tag.match(/rel=["']([^"']+)["']/i)?.[1]?.toLowerCase() ?? "";
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    const sizes = tag.match(/sizes=["']([^"']+)["']/i)?.[1] ?? "";
    const size = Number(sizes.match(/(\d+)x\d+/)?.[1] ?? 0);
    const url = absolute(base, href);
    if (!url) continue;
    out.push({ url, size, apple: rel.includes("apple-touch-icon") });
  }
  out.sort((a, b) => Number(b.apple) - Number(a.apple) || b.size - a.size);
  return out;
}

function heroCandidates(html, base) {
  const out = [];
  for (const key of ["og:image", "og:image:secure_url", "twitter:image", "twitter:image:src"]) {
    const value = metaContent(html, key);
    const url = value ? absolute(base, value) : null;
    if (url && !out.includes(url)) out.push(url);
  }
  if (!out.length) {
    const images = [...html.matchAll(/<img\b[^>]*>/gi)]
      .map((match) => match[0])
      .map((tag) => ({
        src: tag.match(/src=["']([^"']+)["']/i)?.[1] ?? tag.match(/data-src=["']([^"']+)["']/i)?.[1],
        alt: tag.match(/alt=["']([^"']*)["']/i)?.[1] ?? "",
        width: Number(tag.match(/width=["']?(\d+)/i)?.[1] ?? 0),
      }))
      .filter((image) => image.src && /hero|banner|screenshot|dashboard|product|app/i.test(`${image.src} ${image.alt}`))
      .sort((a, b) => b.width - a.width);
    for (const image of images.slice(0, 2)) {
      const url = absolute(base, image.src);
      if (url) out.push(url);
    }
  }
  return out;
}

async function fetchBuffer(url, referer) {
  const res = await fetch(url, {
    headers: {
      "user-agent": UA,
      accept: "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*,*/*;q=0.8",
      ...(referer ? { referer } : {}),
    },
    redirect: "follow",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`not an image (${type || "no content-type"})`);
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) throw new Error(`too large (${Math.round(length / 1024)} KB)`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.byteLength > MAX_BYTES) throw new Error(`too large (${Math.round(buffer.byteLength / 1024)} KB)`);
  return buffer;
}

async function toHeroWebp(buffer) {
  return sharp(buffer, { animated: false })
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}

async function hasTransparency(buffer) {
  try {
    const { data } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function edgeColor(webp) {
  const meta = await sharp(webp).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (!w || !h) return null;
  const left = Math.round(w * 0.1);
  const width = Math.max(4, Math.round(w * 0.8));
  const bandHeight = Math.max(2, Math.round(h * 0.06));
  const bands = [
    { left, top: Math.max(0, Math.round(h * 0.02)), width, height: bandHeight },
    { left, top: Math.max(0, h - bandHeight - Math.round(h * 0.02)), width, height: bandHeight },
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (const region of bands) {
    const { data, info } = await sharp(webp)
      .removeAlpha()
      .extract(region)
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 0; i + info.channels - 1 < data.length; i += info.channels) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n += 1;
    }
  }
  if (!n) return null;
  const hex = (value) => Math.round(value / n).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

async function toLogoWebp(buffer) {
  let image = sharp(buffer, { animated: false }).rotate();
  if (await hasTransparency(buffer)) {
    try {
      const trimmed = await image.trim({ threshold: 12 }).toBuffer({ resolveWithObject: true });
      if (trimmed.info.width >= 16 && trimmed.info.height >= 16) image = sharp(trimmed.data);
    } catch {
      // Keep the original when trimming is not possible (uniform or fully transparent).
    }
  }
  return image
    .resize({ width: 128, height: 128, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90 })
    .toBuffer();
}

function googleFavicon(domain) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

const tools = await sql`
  select id, slug, name, url, official_domain, logo_url, hero_image_url, github_url
  from public.radar_items
  where type = 'tool' and publish_status = 'published'
    ${ONLY_SLUG ? sql`and slug = ${ONLY_SLUG}` : sql``}
    ${FORCE || ONLY_SLUG ? sql`` : sql`and (logo_url is null or hero_image_url is null)`}
  order by name
`;

if (!tools.length) {
  console.log("Nothing to enrich. Use --force to redo everything.");
  await sql.end();
  process.exit(0);
}

await mkdir(heroDir, { recursive: true });
await mkdir(logoDir, { recursive: true });
console.log(`enriching ${tools.length} tools`);

for (const tool of tools) {
  console.log(`\n== ${tool.name} (${tool.slug})`);
  let page = { html: "", finalUrl: tool.url };
  try {
    const res = await fetch(tool.url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(25_000),
    });
    page = { html: (await res.text()).slice(0, 900_000), finalUrl: res.url };
    console.log(`  page ${res.status} ${page.html.length} chars`);
  } catch (error) {
    console.log(`  page failed: ${error?.message ?? error}`);
  }

  const github = String(tool.github_url ?? "").match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  const heroes = heroCandidates(page.html, page.finalUrl);
  if (github) heroes.push(`https://opengraph.githubassets.com/1/${github[1]}/${github[2]}`);
  let heroSaved = false;
  let heroColor = null;
  for (const candidate of heroes) {
    try {
      const buffer = await fetchBuffer(candidate, page.finalUrl);
      const webp = await toHeroWebp(buffer);
      if (webp.byteLength < 4_000) throw new Error("image too small");
      heroColor = await edgeColor(webp);
      if (!DRY_RUN) await writeFile(path.join(heroDir, `${tool.slug}.webp`), webp);
      console.log(
        `  hero <- ${candidate.slice(0, 80)} (${Math.round(webp.byteLength / 1024)} KB, ${heroColor ?? "no color"})`,
      );
      heroSaved = true;
      break;
    } catch (error) {
      console.log(`  hero skip ${candidate.slice(0, 70)}: ${error?.message ?? error}`);
    }
  }
  if (!heroSaved) console.log("  hero: none (fallback gradient)");

  let logoSaved = false;
  const candidates = iconCandidates(page.html, page.finalUrl);
  if (github) candidates.push({ url: `https://github.com/${github[1]}.png?size=128`, size: 128, apple: false });
  const domain = tool.official_domain ?? (() => {
    try { return new URL(tool.url).host; } catch { return null; }
  })();
  if (domain) {
    candidates.push({ url: `https://${domain}/apple-touch-icon.png`, size: 180, apple: true });
    candidates.push({ url: `https://${domain}/favicon.ico`, size: 32, apple: false });
    candidates.push({ url: googleFavicon(domain), size: 128, apple: false });
  }
  for (const candidate of candidates) {
    try {
      const buffer = await fetchBuffer(candidate.url, page.finalUrl);
      const webp = await toLogoWebp(buffer);
      if (webp.byteLength < 120) throw new Error("logo too small");
      if (!DRY_RUN) await writeFile(path.join(logoDir, `${tool.slug}.webp`), webp);
      console.log(`  logo <- ${candidate.url.slice(0, 80)} (${Math.round(webp.byteLength / 1024)} KB)`);
      logoSaved = true;
      break;
    } catch (error) {
      console.log(`  logo skip ${candidate.url.slice(0, 70)}: ${error?.message ?? error}`);
    }
  }
  if (!logoSaved) console.log("  logo: none");

  if (DRY_RUN) continue;
  await sql`
    update public.radar_items set
      logo_url = ${logoSaved ? `/tools/logo/${tool.slug}.webp` : tool.logo_url},
      hero_image_url = ${heroSaved ? `/tools/hero/${tool.slug}.webp` : tool.hero_image_url},
      hero_color = ${heroSaved ? heroColor : null}
    where id = ${tool.id}
  `;
}

await sql.end();
console.log("\ndone");
