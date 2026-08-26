export type FeedEntry = {
  title: string;
  url: string;
  publishedAt: Date | null;
  summary: string;
  guid: string | null;
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = Number.parseInt(h, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

function stripTags(raw: string): string {
  return decodeXmlEntities(raw).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function tagContent(block: string, tag: string): string | null {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i");
  const m = re.exec(block);
  return m ? decodeXmlEntities(m[1]) : null;
}

function attr(block: string, tag: string, name: string): string | null {
  const re = new RegExp(`<${tag}[^>]*\\s${name}=["']([^"']+)["'][^>]*/?>`, "i");
  const m = re.exec(block);
  return m ? m[1] : null;
}

function parseDate(raw: string | null): Date | null {
  if (!raw) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseItemBlock(block: string): FeedEntry | null {
  const title = stripTags(tagContent(block, "title") || "");
  const link =
    tagContent(block, "link") ||
    attr(block, "link", "href") ||
    tagContent(block, "id") ||
    tagContent(block, "guid");
  const url = link ? stripTags(link).trim() : "";
  if (!title || !url || !/^https?:\/\//i.test(url)) return null;
  const publishedAt = parseDate(
    tagContent(block, "pubDate") ||
      tagContent(block, "published") ||
      tagContent(block, "updated") ||
      tagContent(block, "dc:date"),
  );
  const summary = stripTags(
    tagContent(block, "description") ||
      tagContent(block, "summary") ||
      tagContent(block, "content:encoded") ||
      tagContent(block, "content") ||
      "",
  ).slice(0, 2000);
  const guidRaw = tagContent(block, "guid") || tagContent(block, "id");
  return {
    title,
    url,
    publishedAt,
    summary,
    guid: guidRaw ? stripTags(guidRaw).slice(0, 500) : null,
  };
}

/** Minimal RSS 2.0 / Atom parser (no full DOM). */
export function parseFeedXml(xml: string): FeedEntry[] {
  const text = String(xml || "");
  const items: FeedEntry[] = [];
  const itemRe = /<item\b[\s\S]*?<\/item>/gi;
  const entryRe = /<entry\b[\s\S]*?<\/entry>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(text))) {
    const entry = parseItemBlock(m[0]);
    if (entry) items.push(entry);
  }
  while ((m = entryRe.exec(text))) {
    const entry = parseItemBlock(m[0]);
    if (entry) items.push(entry);
  }
  return items;
}
