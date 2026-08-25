import type { Metadata } from "next";
import { LegalDoc } from "@/components/radar/legal-doc";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/privacy", ...PAGE_COPY.privacy[locale] });
}

export default function PrivacyPage() {
  return <LegalDoc doc="privacy" />;
}
