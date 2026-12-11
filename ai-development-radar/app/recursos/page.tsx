import type { Metadata } from "next";
import { ResourcesView } from "@/components/radar/resources/resources-view";
import { getActiveDesignResources } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/recursos", ...PAGE_COPY.recursos[locale] });
}

export default async function RecursosPage() {
  const resources = await getActiveDesignResources();
  return <ResourcesView resources={toClientData(resources)} />;
}
