import type { Metadata } from "next";
import { MethodologyView } from "@/components/radar/methodology/methodology-view";
import { getCurrentMethodology } from "@/lib/methodology/content";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/methodology", ...PAGE_COPY.methodology[locale] });
}

export default async function MethodologyPage() {
  const content = await getCurrentMethodology();
  return <MethodologyView content={content} />;
}
