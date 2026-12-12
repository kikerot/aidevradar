import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityView } from "@/components/radar/entity-view";
import {
  getAlternatives,
  getIndexableSlugs,
  getItemBySlug,
  getItemMetrics,
  getItemsBySlugs,
  getSkillProfile,
} from "@/lib/radar/server";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { getFrontierModel } from "@/lib/radar/frontier-models";
import { COMPARISONS, findComparison } from "@/lib/radar/comparisons";
import { withLocalePath } from "@/lib/i18n/routing";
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
  try {
    const slugs = await getIndexableSlugs(type);
    return slugs.map((slug) => ({ slug }));
  } catch (error) {
    console.warn("entityStaticParams failed:", error instanceof Error ? error.message : error);
    return [];
  }
}

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function EntityPage({ type, slug }: { type: RadarType; slug: string }) {
  const item = await getItemBySlug(type, slug);
  if (!item) notFound();

  const frontierNote = getFrontierModel(slug);
  const [metrics, alternatives, comparisons, skillProfile] = await Promise.all([
    getItemMetrics(String(item.id)),
    getAlternatives(item),
    frontierNote && type === "llm"
      ? getItemsBySlugs("llm", frontierNote.compare)
      : Promise.resolve([]),
    type === "skill" ? getSkillProfile(String(item.id)) : Promise.resolve(null),
  ]);
  const comparison =
    type === "llm"
      ? comparisons.map((other) => findComparison(slug, other.slug ?? "")).find(Boolean) ?? null
      : null;

  const related = type === "llm" ? COMPARISONS.filter((entry) => entry.left === slug || entry.right === slug) : [];
  const locale = await getRequestLocale();
  return (
    <>
    <EntityView
      type={type}
      item={toClientData(item)}
      metrics={toClientData(metrics)}
      alternatives={toClientData(alternatives)}
      frontierNote={toClientData(frontierNote)}
      comparisons={toClientData(comparisons)}
      comparisonSlug={comparison?.slug ?? null}
      skillProfile={toClientData(skillProfile)}
    />
    {related.length > 0 && <section className="mx-auto max-w-[1440px] px-4 pb-10 md:px-page-margin">
      <h2 className="text-xl font-semibold text-on-surface">{locale === "en" ? "Head-to-head comparisons" : "Comparativas de este modelo"}</h2>
      <ul className="mt-3 space-y-2 text-sm">{related.map((entry) => <li key={entry.slug}><a className="text-primary underline" href={withLocalePath(`/compare/${entry.slug}`, locale)}>{locale === "en" ? entry.titleEn : entry.titleEs}</a></li>)}</ul>
    </section>}
    </>
  );
}
