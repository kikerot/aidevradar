import type { Metadata } from "next";
import { EntityPage, entityMetadata, entityStaticParams } from "@/components/radar/entity-page";
import { getItemBySlug } from "@/lib/radar/server";

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return entityStaticParams("repo");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug("repo", slug);
  if (!item) return { title: "Repositorio", robots: { index: false, follow: true } };
  return entityMetadata("repo", item);
}

export default async function RepositoryPage({ params }: Props) {
  const { slug } = await params;
  return <EntityPage type="repo" slug={slug} />;
}
