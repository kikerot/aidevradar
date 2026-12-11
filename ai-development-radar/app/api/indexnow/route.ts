import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { submitToIndexNow } from "@/lib/indexnow";
import { getIndexableNewsSitemapRows, getRadarHistory } from "@/lib/radar/server";

export const maxDuration = 30;

// Authorized by either:
// - Vercel cron (Authorization: Bearer $CRON_SECRET), or
// - the existing revalidation webhook convention (x-radar-secret: $REVALIDATE_SECRET).
function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get("authorization") === `Bearer ${cronSecret}`) {
    return true;
  }
  const secret = process.env.REVALIDATE_SECRET;
  if (secret && request.headers.get("x-radar-secret") === secret) {
    return true;
  }
  return false;
}

function localized(path: string, locale: "es" | "en"): string {
  const site = getSiteUrl();
  return locale === "en" ? `${site}/en${path === "/" ? "" : path}` : `${site}${path}`;
}

// A small, fresh set of the URLs that actually change each morning.
async function collectRecentUrls(): Promise<string[]> {
  const core = [
    "/",
    "/radar",
    "/trending",
    "/new",
    "/news",
    "/hemeroteca",
    "/repositories",
    "/skills",
    "/mcp",
    "/models",
    "/tools",
    "/videos",
  ];
  const urls = new Set<string>();
  for (const path of core) {
    urls.add(localized(path, "es"));
    urls.add(localized(path, "en"));
  }

  try {
    const [editions, newsRows] = await Promise.all([
      getRadarHistory(2),
      getIndexableNewsSitemapRows(),
    ]);
    for (const edition of editions) {
      urls.add(localized(`/radar/${edition.radar_date}`, "es"));
      urls.add(localized(`/radar/${edition.radar_date}`, "en"));
    }
    for (const row of newsRows.slice(0, 10)) {
      urls.add(localized(`/news/${row.slug}`, "es"));
      urls.add(localized(`/news/${row.slug}`, "en"));
    }
  } catch (error) {
    console.warn(
      "IndexNow URL collection skipped:",
      error instanceof Error ? error.message : String(error),
    );
  }

  return [...urls];
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const urls = await collectRecentUrls();
  const result = await submitToIndexNow(urls);
  return NextResponse.json({ submitted: urls.length, ...result });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let urls: string[] = [];
  try {
    const body = (await request.json()) as { urls?: unknown };
    if (Array.isArray(body?.urls) && body.urls.every((u) => typeof u === "string")) {
      urls = body.urls as string[];
    }
  } catch {
    // no JSON body — fall back to the default fresh set
  }
  if (!urls.length) urls = await collectRecentUrls();
  const result = await submitToIndexNow(urls);
  return NextResponse.json({ submitted: urls.length, ...result });
}
