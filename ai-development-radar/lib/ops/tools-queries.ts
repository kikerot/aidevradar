import "server-only";
import { getSql, withDbTimeout } from "@/lib/db";

export type OpsToolListItem = {
  id: string;
  slug: string;
  name: string;
  publish_status: string | null;
  category: string | null;
  pricing_url: string | null;
  source_status: string | null;
  source_error: string | null;
  authoritative: boolean | null;
  last_checked_at: string | null;
  missing_pricing_source: boolean;
  needs_category: boolean;
};

export type OpsToolDetail = OpsToolListItem & {
  short_description: string | null;
  url: string | null;
  official_domain: string | null;
  docs_url: string | null;
  changelog_url: string | null;
  github_url: string | null;
  categories: string[] | null;
  pricing_verified_at: string | null;
  http_status: number | null;
};

export type OpsListFilter = "all" | "missing_source" | "needs_category" | "candidate" | "published";

export async function listOpsTools(filter: OpsListFilter = "all"): Promise<OpsToolListItem[]> {
  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<OpsToolListItem[]>`
      select
        i.id::text,
        i.slug,
        i.name,
        i.publish_status,
        i.category,
        coalesce(s.url, i.pricing_url) as pricing_url,
        s.status as source_status,
        s.error_message as source_error,
        s.authoritative,
        s.last_checked_at::text,
        (s.id is null and coalesce(i.pricing_url, '') = '') as missing_pricing_source,
        (i.category is null or btrim(i.category) = '') as needs_category
      from public.radar_items i
      left join public.tool_sources s
        on s.tool_id = i.id and s.source_type = 'pricing' and s.active = true
      where i.type = 'tool'
      order by i.name asc
    `,
    [] as OpsToolListItem[],
  );

  return rows.filter((row) => {
    if (filter === "missing_source") return row.missing_pricing_source;
    if (filter === "needs_category") return row.needs_category;
    if (filter === "candidate") return row.publish_status === "candidate";
    if (filter === "published") return row.publish_status === "published";
    return true;
  });
}

export async function getOpsToolById(id: string): Promise<OpsToolDetail | null> {
  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<OpsToolDetail[]>`
      select
        i.id::text,
        i.slug,
        i.name,
        i.publish_status,
        i.category,
        i.categories,
        i.short_description,
        i.url,
        i.official_domain,
        i.docs_url,
        i.changelog_url,
        i.github_url,
        i.pricing_verified_at::text,
        coalesce(s.url, i.pricing_url) as pricing_url,
        s.status as source_status,
        s.error_message as source_error,
        s.authoritative,
        s.last_checked_at::text,
        s.http_status,
        (s.id is null and coalesce(i.pricing_url, '') = '') as missing_pricing_source,
        (i.category is null or btrim(i.category) = '') as needs_category
      from public.radar_items i
      left join public.tool_sources s
        on s.tool_id = i.id and s.source_type = 'pricing' and s.active = true
      where i.type = 'tool' and i.id = ${id}::uuid
      limit 1
    `,
    [] as OpsToolDetail[],
  );
  return rows[0] ?? null;
}

export async function listToolCategories() {
  const sql = getSql();
  return withDbTimeout(
    () => sql<{ slug: string; label_en: string; label_es: string; sort_order: number; active: boolean }[]>`
      select slug, label_en, label_es, sort_order, active
      from public.tool_categories
      order by sort_order asc, slug asc
    `,
    [] as { slug: string; label_en: string; label_es: string; sort_order: number; active: boolean }[],
  );
}

export async function findDuplicateCandidates(nameKey: string, domainKey: string | null) {
  const sql = getSql();
  return withDbTimeout(
    () => sql<{
      id: string;
      slug: string;
      name: string;
      official_domain: string | null;
      name_alias: string | null;
    }[]>`
      select
        i.id::text,
        i.slug,
        i.name,
        i.official_domain,
        (
          select a.alias_value
          from public.tool_aliases a
          where a.tool_id = i.id and a.alias_type = 'name'
          limit 1
        ) as name_alias
      from public.radar_items i
      where i.type = 'tool'
        and (
          exists (
            select 1 from public.tool_aliases a
            where a.tool_id = i.id and a.alias_type = 'name' and a.alias_value = ${nameKey}
          )
          or (${domainKey}::text is not null and i.official_domain = ${domainKey})
        )
      limit 20
    `,
    [] as {
      id: string;
      slug: string;
      name: string;
      official_domain: string | null;
      name_alias: string | null;
    }[],
  );
}
