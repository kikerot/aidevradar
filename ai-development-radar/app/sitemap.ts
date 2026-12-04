import type { MetadataRoute } from "next";
import { getIndexableSitemapRows, getRadarHistory, getIndexableNewsSitemapRows } from "@/lib/radar/server";
import { COMPARISONS } from "@/lib/radar/comparisons";
import { languageAlternates } from "@/lib/seo";
import { getSiteUrl, TYPE_SECTION, type RadarType } from "@/lib/site";
import { withLocalePath } from "@/lib/i18n/routing";
import type { Locale } from "@/lib/i18n/config";

// Keep the sitemap static and revalidate hourly. Googlebot should never wait
// for the database pooler when fetching it.
export const revalidate = 3600;
export const dynamic = "force-static";

function entry(
  path: string,
  extras: Partial<MetadataRoute.Sitemap[number]> = {},
): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const locales: Locale[] = ["es", "en"];
  return locales.map((locale) => ({
    url: `${base}${withLocalePath(path, locale)}`,
    alternates: { languages: languageAlternates(path) },
    changeFrequency: "daily",
    priority: 0.7,
    ...extras,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let items: Awaited<ReturnType<typeof getIndexableSitemapRows>> = [];
  let editions: Awaited<ReturnType<typeof getRadarHistory>> = [];
  let newsRows: Awaited<ReturnType<typeof getIndexableNewsSitemapRows>> = [];
  try {
    [items, editions, newsRows] = await Promise.all([
      getIndexableSitemapRows(),
      getRadarHistory(90),
      getIndexableNewsSitemapRows(),
    ]);
  } catch (error) {
    console.warn("sitemap data unavailable:", error instanceof Error ? error.message : error);
  }

  const itemRoutes = items.flatMap((item) => {
    const section = TYPE_SECTION[(item.type as RadarType)] ?? "models";
    const path = `/${section}/${item.slug}`;
    return entry(path, {
      lastModified: item.content_updated_at ? new Date(item.content_updated_at) : new Date(),
      changeFrequency: "daily",
      priority: 0.6,
    });
  });

  const newsDetailRoutes = newsRows.flatMap((row) =>
    entry(`/news/${row.slug}`, {
      lastModified: row.updatedAt ? new Date(row.updatedAt) : new Date(),
      changeFrequency: "hourly",
      priority: 0.6,
    }),
  );

  const editionRoutes = editions.flatMap((edition) =>
    entry(`/radar/${edition.radar_date}`, {
      lastModified: new Date(edition.radar_date),
      changeFrequency: "weekly",
      priority: 0.8,
    }),
  );

  const comparisonRoutes = COMPARISONS.flatMap((comparison) =>
    entry(`/compare/${comparison.slug}`, {
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  );

  return [
    ...entry("/", { lastModified: new Date(), priority: 1, changeFrequency: "hourly" }),
    ...entry("/radar", { lastModified: new Date(), priority: 0.9, changeFrequency: "daily" }),
    ...entry("/trending", { lastModified: new Date(), priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/new", { lastModified: new Date(), priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/news", { lastModified: new Date(), priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/methodology", { lastModified: new Date(), priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/about", { lastModified: new Date(), priority: 0.7, changeFrequency: "monthly" }),
    ...entry("/how-we-test", { lastModified: new Date(), priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/changes", { lastModified: new Date(), priority: 0.6, changeFrequency: "daily" }),
    ...entry("/rising", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/price-drops", { lastModified: new Date(), priority: 0.6, changeFrequency: "daily" }),
    ...entry("/repositories", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/skills", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/mcp", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/models", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/compare", { lastModified: new Date(), priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/tools", { lastModified: new Date(), priority: 0.7, changeFrequency: "daily" }),
    ...entry("/videos", { lastModified: new Date(), priority: 0.7, changeFrequency: "hourly" }),
    ...entry("/legal", { lastModified: new Date(), priority: 0.2, changeFrequency: "yearly" }),
    ...entry("/privacy", { lastModified: new Date(), priority: 0.2, changeFrequency: "yearly" }),
    ...editionRoutes,
    ...itemRoutes,
    ...newsDetailRoutes,
    ...comparisonRoutes,
  ];
}
