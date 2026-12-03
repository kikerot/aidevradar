import type { Metadata } from "next";
import { ChangesView } from "@/components/radar/changes/changes-view";
import { querySignalEvents } from "@/lib/radar/signals/queries";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";

export const revalidate = 900;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function defaultSince(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString();
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/changes", ...PAGE_COPY.changes[locale] });
}

export default async function ChangesPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Math.max(1, Number(readParam(params.page) ?? 1) || 1);
  const since = readParam(params.since) ?? defaultSince();
  const until = readParam(params.until);
  const type = readParam(params.type) ?? "all";
  const entity = readParam(params.entity) ?? "all";

  const result = await querySignalEvents({ since, until, type, entity, page, pageSize: 25 });

  return (
    <ChangesView
      result={result}
      query={{ since, until, type, entity, page }}
    />
  );
}
