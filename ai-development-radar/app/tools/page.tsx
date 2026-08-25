import type { Metadata } from "next";
import { ToolsView } from "@/components/radar/tools/tools-view";
import { getDirectoryTools, getToolCategories } from "@/lib/radar/server";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";
import { directoryImpliesNoindex, parseDirectoryQuery } from "@/lib/tools/directory-query";

export const revalidate = 3600;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await getRequestLocale();
  const query = parseDirectoryQuery(await searchParams);
  return pageMetadata({
    locale,
    path: "/tools",
    ...PAGE_COPY.tools[locale],
    index: !directoryImpliesNoindex(query),
  });
}

export default async function ToolsPage({ searchParams }: Props) {
  const query = parseDirectoryQuery(await searchParams);
  const [directory, categories] = await Promise.all([getDirectoryTools(query), getToolCategories()]);

  return (
    <ToolsView
      items={toClientData(directory.items)}
      total={directory.total}
      featured={toClientData(directory.featured)}
      bestFree={toClientData(directory.bestFree)}
      openSource={toClientData(directory.openSource)}
      selfHosted={toClientData(directory.selfHosted)}
      categories={toClientData(categories)}
      query={query}
    />
  );
}
