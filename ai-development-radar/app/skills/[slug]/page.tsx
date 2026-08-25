import type { Metadata } from "next";
import { EntityPage, entityMetadata, entityStaticParams } from "@/components/radar/entity-page";
import { getItemBySlug } from "@/lib/radar/server";

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return entityStaticParams("skill");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug("skill", slug);
  if (!item) return { title: "Skill", robots: { index: false, follow: true } };
  return entityMetadata("skill", item);
}

export default async function SkillPage({ params }: Props) {
  const { slug } = await params;
  return <EntityPage type="skill" slug={slug} />;
}
