import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityView } from "@/components/radar/entity-view";
import {
  getAlternatives,
  getIndexableSlugs,
  getItemBySlug,
  getItemMetrics,
  type RadarCatalogItem,
} from "@/lib/radar";
import { itemPath, type RadarType } from "@/lib/site";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { entitySeoDescription, entitySeoTitle, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function entityMetadata(type: RadarType, item: RadarCatalogItem): Promise<Metadata> {
  const locale = await getRequestLocale();
  const slug = item.slug!;
  const path = itemPath(type, slug);
  const title = entitySeoTitle(item.name, locale, item.seo_title);
  const description = entitySeoDescription(item.name, locale, item.seo_description);
  return pageMetadata({
    locale,
    path,
    title,
    description,
    index: Boolean(item.seo_indexable),
    ogType: "article",
  });
}

export async function entityStaticParams(type: RadarType) {
  const slugs = await getIndexableSlugs(type);
  return slugs.map((slug) => ({ slug }));
}

export async function EntityPage({ type, slug }: { type: RadarType; slug: string }) {
  const item = await getItemBySlug(type, slug);
  if (!item) notFound();

  const [metrics, alternatives] = await Promise.all([
    getItemMetrics(item.id),
    getAlternatives(item),
  ]);

  return <EntityView type={type} item={item} metrics={metrics} alternatives={alternatives} />;
}
