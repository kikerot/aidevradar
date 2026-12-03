import { getRssNews } from "@/lib/radar/server";
import { BRAND_NAME } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const revalidate = 1800;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const site = getSiteUrl();
  let items: Awaited<ReturnType<typeof getRssNews>> = [];
  try {
    items = await getRssNews(40);
  } catch (error) {
    console.warn("rss feed unavailable:", error instanceof Error ? error.message : error);
  }

  const lastBuild = items[0]?.publishedAt ?? new Date().toISOString();
  const entries = items
    .map((item) => {
      const url = `${site}/news/${item.slug}`;
      return [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>`,
        `      <description>${escapeXml(item.summary)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(`${BRAND_NAME} — AI news for developers`)}</title>`,
    `    <link>${site}/news</link>`,
    `    <description>${escapeXml(
      "Verified AI news and reproducible tests for developers. Same prompt, same skill, public results.",
    )}</description>`,
    "    <language>es</language>",
    `    <lastBuildDate>${new Date(lastBuild).toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml" />`,
    entries,
    "  </channel>",
    "</rss>",
  ]
    .filter(Boolean)
    .join("\n");

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
