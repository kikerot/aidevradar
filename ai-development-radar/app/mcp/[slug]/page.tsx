import type { Metadata } from "next";
import { EntityPage, entityMetadata, entityStaticParams } from "@/components/radar/entity-page";
import { getItemBySlug } from "@/lib/radar/server";

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return entityStaticParams("mcp");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug("mcp", slug);
  if (!item) return { title: "MCP", robots: { index: false, follow: true } };
  return entityMetadata("mcp", item);
}

export default async function McpItemPage({ params }: Props) {
  const { slug } = await params;
  return <EntityPage type="mcp" slug={slug} />;
}
