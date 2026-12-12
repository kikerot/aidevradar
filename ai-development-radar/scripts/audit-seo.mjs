// Run against a deployed site or local server. No database credentials required.
const base = new URL(process.argv[2] || "https://aidevradar.com");
const agent = "Googlebot";
const get = (url) => fetch(url, { headers: { "User-Agent": agent }, redirect: "manual", signal: AbortSignal.timeout(20000) });
const sitemap = await get(new URL("/sitemap.xml", base));
if (!sitemap.ok) throw new Error(`Sitemap HTTP ${sitemap.status}`);
const xml = await sitemap.text();
const urls = [...new Set([...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(m => m[1].replaceAll("&amp;", "&")))];
if (!urls.length) throw new Error("Empty sitemap");
let failed = 0, cursor = 0;
async function worker() {
  while (cursor < urls.length) {
    const canonical = urls[cursor++];
    try {
      const expected = new URL(canonical);
      const target = new URL(expected.pathname + expected.search, base);
      const res = await get(target);
      const html = await res.text();
      const tags = html.match(/<meta\b[^>]*>/gi) || [];
      const restrictive = tags.some(tag => /\bname=["'](?:robots|googlebot)["']/i.test(tag) && /\bcontent=["'][^"']*\bnoindex\b/i.test(tag));
      const link = (html.match(/<link\b[^>]*>/gi) || []).find(tag => /\brel=["']canonical["']/i.test(tag));
      const href = link?.match(/\bhref=["']([^"']+)["']/i)?.[1];
      const problems = [];
      if (res.status !== 200) problems.push(`HTTP ${res.status}`);
      if (restrictive || /\bnoindex\b/i.test(res.headers.get("x-robots-tag") || "")) problems.push("noindex");
      if (!href || new URL(href).href !== expected.href) problems.push(`canonical: ${href || "missing"}`);
      if (problems.length) throw new Error(problems.join(", "));
    } catch (error) {
      failed++;
      console.error(canonical, error.message);
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log(`SEO audit: ${urls.length - failed}/${urls.length} passed, ${failed} failed.`);
process.exitCode = failed ? 1 : 0;
