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
      <div className="mx-auto max-w-6xl px-5 pt-6">
        <nav className="flex flex-wrap gap-3 text-sm">
          <a
            href={withLocalePath("/compare", locale)}
            className="rounded-full border border-signal/30 px-4 py-2 text-signal hover:bg-signal/10"
          >
            {es ? "Comparativas cara a cara" : "Head-to-head comparisons"}
          </a>
          <a
            href={withLocalePath("/how-we-test", locale)}
            className="rounded-full border border-white/15 px-4 py-2 text-zinc-200 hover:bg-white/5"
          >
            {es ? "Cómo probamos los modelos" : "How we test models"}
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
