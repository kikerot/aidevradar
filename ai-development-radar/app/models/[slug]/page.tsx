import type { Metadata } from "next";
import { EntityPage, entityMetadata, entityStaticParams } from "@/components/radar/entity-page";
import { getItemBySlug } from "@/lib/radar/server";

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return entityStaticParams("llm");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug("llm", slug);
  if (!item) return { title: "Modelo", robots: { index: false, follow: true } };
  return entityMetadata("llm", item);
}

export default async function ModelPage({ params }: Props) {
  const { slug } = await params;
  return <EntityPage type="llm" slug={slug} />;
}
