import type { MetadataRoute } from "next";
import { getIndexableSitemapRows, getRadarHistory, getIndexableNewsSitemapRows } from "@/lib/radar/server";
import { COMPARISONS } from "@/lib/radar/comparisons";
import { languageAlternates, localizedUrl } from "@/lib/seo";
import { TYPE_SECTION, type RadarType } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";

// Read the current eligibility flags, just like the dynamic detail pages.
export const dynamic = "force-dynamic";

function entry(
  path: string,
  extras: Partial<MetadataRoute.Sitemap[number]> = {},
): MetadataRoute.Sitemap {
  const locales: Locale[] = ["es", "en"];
  return locales.map((locale) => ({
    url: localizedUrl(path, locale),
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
      lastModified: item.content_updated_at ? new Date(item.content_updated_at) : undefined,
      changeFrequency: "daily",
      priority: 0.6,
    });
  });

  const newsDetailRoutes = newsRows.flatMap((row) =>
    entry(`/news/${row.slug}`, {
      lastModified: row.updatedAt ? new Date(row.updatedAt) : undefined,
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
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  );

  return [
    ...entry("/", { priority: 1, changeFrequency: "hourly" }),
    ...entry("/radar", { priority: 0.9, changeFrequency: "daily" }),
    ...entry("/hemeroteca", { priority: 0.8, changeFrequency: "daily" }),
    ...entry("/trending", { priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/new", { priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/news", { priority: 0.9, changeFrequency: "hourly" }),
    ...entry("/methodology", { priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/about", { priority: 0.7, changeFrequency: "monthly" }),
    ...entry("/how-we-test", { priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/changes", { priority: 0.6, changeFrequency: "daily" }),
    ...entry("/rising", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/price-drops", { priority: 0.6, changeFrequency: "daily" }),
    ...entry("/repositories", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/skills", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/mcp", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/models", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/compare", { priority: 0.8, changeFrequency: "monthly" }),
    ...entry("/tools", { priority: 0.7, changeFrequency: "daily" }),
    ...entry("/videos", { priority: 0.7, changeFrequency: "hourly" }),
    ...entry("/legal", { priority: 0.2, changeFrequency: "yearly" }),
    ...entry("/privacy", { priority: 0.2, changeFrequency: "yearly" }),
    ...editionRoutes,
    ...itemRoutes,
    ...newsDetailRoutes,
    ...comparisonRoutes,
  ];
}
