import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolDetailView } from "@/components/radar/tools/tool-detail-view";
import {
  getToolBySlug,
  getToolEvents,
  getToolPlans,
  getToolRelations,
  getToolSnapshots,
  getToolSources,
} from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { pageMetadata, toolSeoDescription, toolSeoTitle } from "@/lib/seo";
import { itemPath } from "@/lib/site";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getToolBySlug(slug);
  if (!item) return { title: "Tool", robots: { index: false, follow: true } };
  const locale = await getRequestLocale();
  return pageMetadata({
    locale,
    path: itemPath("tool", item.slug!),
    title: toolSeoTitle(item.name, locale, item.seo_title),
    description: toolSeoDescription(item.name, locale, {
      purpose: item.short_description ?? item.description,
      verifiedAt: item.pricing_verified_at,
      stored: item.seo_description,
    }),
    index: Boolean(item.seo_indexable),
    ogType: "article",
  });
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const item = await getToolBySlug(slug);
  if (!item) notFound();

  const [plans, sources, snapshots, events, relations] = await Promise.all([
    getToolPlans(String(item.id)),
    getToolSources(String(item.id)),
    getToolSnapshots(String(item.id), 40),
    getToolEvents(String(item.id), 20),
    getToolRelations(String(item.id)),
  ]);

  return (
    <ToolDetailView
      item={toClientData(item)}
      plans={toClientData(plans)}
      sources={toClientData(sources)}
      snapshots={toClientData(snapshots)}
      events={toClientData(events)}
      relations={toClientData(relations)}
    />
  );
}
