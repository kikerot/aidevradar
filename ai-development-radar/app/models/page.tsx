import type { Metadata } from "next";
import { CatalogView } from "@/components/radar/catalog-view";
import { getCatalog } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/models", ...PAGE_COPY.models[locale] });
}

export default async function ModelsPage() {
  const [items, locale] = await Promise.all([getCatalog({ type: "llm", limit: 40 }), getRequestLocale()]);
  const es = locale !== "en";
  return (
    <>
      <div className="mx-auto max-w-[1440px] px-4 pt-gutter-lg md:px-page-margin">
        <nav className="flex flex-wrap gap-gutter-lg border-b border-outline-variant pb-gutter-md font-sans text-label-md">
          <a
            href={withLocalePath("/compare", locale)}
            className="text-primary hover:text-on-primary-container"
          >
            {es ? "Comparativas cara a cara →" : "Head-to-head comparisons →"}
          </a>
          <a
            href={withLocalePath("/how-we-test", locale)}
            className="text-on-surface-variant hover:text-on-surface"
          >
            {es ? "Cómo probamos los modelos →" : "How we test models →"}
          </a>
        </nav>
      </div>
      <CatalogView
        items={items}
        columns="models"
        kickerKey="pages.modelsKicker"
        titleKey="pages.modelsTitle"
      />
    </>
  );
}
