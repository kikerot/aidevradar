import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { attachSkillTranslations, getCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/skills", ...PAGE_COPY.skills[locale] });
}

export default async function SkillsPage() {
  const items = await attachSkillTranslations(await getCatalog({ type: "skill", limit: 40 }));
  return (
    <CatalogView
      items={items}
      columns="skills"
      kickerKey="pages.skillsKicker"
      titleKey="pages.skillsTitle"
    />
  );
}
