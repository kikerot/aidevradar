"use server";

import { getSql, withDbTimeout } from "@/lib/db";
import { requireOperator, OpsAuthError } from "@/lib/ops/require-operator";
import { classifyPricingUrlAuthority } from "@/lib/ops/tier2-hosts";
import { duplicateKeysForCreate, matchesExistingTool } from "@/lib/ops/duplicates";
import { findDuplicateCandidates } from "@/lib/ops/tools-queries";
import { nameAliasKey } from "@/lib/tools/canonicalize";
import { normalizeHomepage, officialDomain, parseOfficialUrl } from "@/lib/tools/url";
import { revalidatePath } from "next/cache";

export type MutationResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string; code?: string; existing_id?: string; existing_slug?: string };

function validateHttpsUrl(raw: string): string | null {
  const parsed = parseOfficialUrl(raw);
  if (!parsed) return null;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  parsed.protocol = "https:";
  return parsed.toString();
}

async function revalidateToolsPublic() {
  try {
    revalidatePath("/tools");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
  } catch {
    // ignore
  }
}

export async function setPricingSource(input: {
  tool_id: string;
  url: string;
}): Promise<MutationResult<{ authoritative: boolean; warning?: string }>> {
  await requireOperator();
  const url = validateHttpsUrl(input.url);
  if (!url) {
    return { ok: false, error: "URL inválida", code: "INVALID_URL" };
  }

  const sql = getSql();
  const tools = await withDbTimeout(
    () => sql<{ official_domain: string | null }[]>`
      select official_domain from public.radar_items
      where id = ${input.tool_id}::uuid and type = 'tool' limit 1
    `,
    [] as { official_domain: string | null }[],
  );
  if (!tools[0]) return { ok: false, error: "Tool no encontrada", code: "NOT_FOUND" };

  const authority = classifyPricingUrlAuthority(url, tools[0].official_domain);
  const wrote = await withDbTimeout(async () => {
    await sql.begin(async (tx) => {
      await tx`
        insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
        values (${input.tool_id}::uuid, 'pricing', ${url}, ${authority.authoritative}, true, 'ok')
        on conflict (tool_id, source_type) do update set
          url = excluded.url,
          authoritative = excluded.authoritative,
          active = true,
          error_message = null
      `;
      await tx`
        update public.radar_items
        set pricing_url = ${url},
            pricing_source_url = ${url},
            updated_at = now()
        where id = ${input.tool_id}::uuid
      `;
    });
    return true;
  }, false);

  if (!wrote) return { ok: false, error: "No se pudo guardar (DB)" };

  return {
    ok: true,
    authoritative: authority.authoritative,
    warning: authority.authoritative
      ? undefined
      : "URL de agregador (Tier 2): se guarda, pero no se verificarán precios desde esta fuente.",
  };
}

export async function createTool(input: {
  name: string;
  slug?: string;
  short_description: string;
  homepage_url?: string;
  pricing_url: string;
  primary_category?: string;
  secondary_categories?: string[];
}): Promise<MutationResult<{ tool_id: string; slug: string; warnings: string[] }>> {
  await requireOperator();
  const name = input.name.trim();
  const short = input.short_description.trim();
  if (!name || !short) {
    return { ok: false, error: "Nombre y descripción corta son obligatorios" };
  }
  const pricingUrl = validateHttpsUrl(input.pricing_url);
  if (!pricingUrl) {
    return { ok: false, error: "URL de precios inválida", code: "INVALID_URL" };
  }
  const homepage = input.homepage_url ? normalizeHomepage(input.homepage_url) : null;
  const keys = duplicateKeysForCreate({
    name,
    homepageUrl: homepage,
    pricingUrl,
  });
  const candidates = await findDuplicateCandidates(keys.nameKey, keys.domainKey);
  const dup = matchesExistingTool(keys, candidates);
  if (dup) {
    return {
      ok: false,
      error: `Ya existe «${dup.name}»`,
      code: "DUPLICATE_TOOL",
      existing_id: dup.toolId,
      existing_slug: dup.slug,
    };
  }

  const slug =
    (input.slug?.trim() || nameAliasKey(name)).replace(/^-+|-+$/g, "") || nameAliasKey(name);
  const domain = keys.domainKey;
  const authority = classifyPricingUrlAuthority(pricingUrl, domain);
  const warnings: string[] = [];
  if (!authority.authoritative) {
    warnings.push(
      "URL de agregador (Tier 2): se guarda, pero no se verificarán precios desde esta fuente.",
    );
  }

  const secondary = input.secondary_categories?.length ? input.secondary_categories : null;
  const primary = input.primary_category || null;
  const sql = getSql();

  const rows = await withDbTimeout(async () => {
    return sql.begin(async (tx) => {
      const inserted = await tx<{ id: string; slug: string }[]>`
        insert into public.radar_items (
          name, type, source, url, slug, short_description, official_domain,
          category, categories, pricing_url, pricing_source_url,
          publish_status, needs_review, seo_indexable
        ) values (
          ${name},
          'tool',
          'ops-panel',
          ${homepage},
          ${slug},
          ${short},
          ${domain},
          ${primary},
          ${secondary},
          ${pricingUrl},
          ${pricingUrl},
          'candidate',
          true,
          false
        )
        returning id::text, slug
      `;
      const tool = inserted[0];
      if (!tool) throw new Error("insert failed");
      await tx`
        insert into public.tool_sources (tool_id, source_type, url, authoritative, active, status)
        values (${tool.id}::uuid, 'pricing', ${pricingUrl}, ${authority.authoritative}, true, 'ok')
      `;
      await tx`
        insert into public.tool_aliases (tool_id, alias_type, alias_value)
        values (${tool.id}::uuid, 'name', ${keys.nameKey})
        on conflict (alias_type, alias_value) do nothing
      `;
      if (domain) {
        await tx`
          insert into public.tool_aliases (tool_id, alias_type, alias_value)
          values (${tool.id}::uuid, 'domain', ${domain})
          on conflict (alias_type, alias_value) do nothing
        `;
      }
      return tool;
    });
  }, null as { id: string; slug: string } | null);

  if (!rows) {
    return { ok: false, error: "No se pudo crear (DB o slug duplicado)", code: "DUPLICATE_TOOL" };
  }

  return { ok: true, tool_id: rows.id, slug: rows.slug, warnings };
}

export async function updateToolIdentity(input: {
  tool_id: string;
  name: string;
  short_description: string;
  homepage_url: string | null;
  docs_url: string | null;
  changelog_url: string | null;
  github_url: string | null;
}): Promise<MutationResult> {
  await requireOperator();
  const homepage = input.homepage_url ? normalizeHomepage(input.homepage_url) : null;
  const domain = homepage ? officialDomain(homepage) : null;
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.radar_items set
        name = ${input.name.trim()},
        short_description = ${input.short_description.trim()},
        url = ${homepage},
        official_domain = ${domain},
        docs_url = ${input.docs_url},
        changelog_url = ${input.changelog_url},
        github_url = ${input.github_url},
        updated_at = now()
      where id = ${input.tool_id}::uuid and type = 'tool'
    `;
    return true;
  }, false);
  return ok ? { ok: true } : { ok: false, error: "Update falló" };
}

export async function setPublishStatus(input: {
  tool_id: string;
  publish_status: "candidate" | "published";
}): Promise<MutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.radar_items
      set publish_status = ${input.publish_status},
          needs_review = ${input.publish_status === "candidate"},
          updated_at = now()
      where id = ${input.tool_id}::uuid and type = 'tool'
    `;
    return true;
  }, false);
  if (!ok) return { ok: false, error: "Publish falló" };
  await revalidateToolsPublic();
  return { ok: true };
}

export async function setCategories(input: {
  tool_id: string;
  primary_category: string | null;
  secondary_categories?: string[];
}): Promise<MutationResult> {
  await requireOperator();
  const sql = getSql();
  if (input.primary_category) {
    const cats = await withDbTimeout(
      () => sql<{ slug: string }[]>`
        select slug from public.tool_categories
        where slug = ${input.primary_category} and active = true
      `,
      [] as { slug: string }[],
    );
    if (!cats[0]) return { ok: false, error: "Categoría primaria inválida" };
  }
  const secondary = input.secondary_categories?.length ? input.secondary_categories : null;
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.radar_items
      set category = ${input.primary_category},
          categories = ${secondary},
          updated_at = now()
      where id = ${input.tool_id}::uuid and type = 'tool'
    `;
    return true;
  }, false);
  if (!ok) return { ok: false, error: "Categorías no guardadas" };
  await revalidateToolsPublic();
  return { ok: true };
}

export async function createCategory(input: {
  slug: string;
  label_en: string;
  label_es: string;
  sort_order?: number;
}): Promise<MutationResult<{ slug?: string }>> {
  await requireOperator();
  const slug = nameAliasKey(input.slug || input.label_en);
  if (!slug) return { ok: false, error: "Slug inválido" };
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      insert into public.tool_categories (slug, label_en, label_es, sort_order, active)
      values (${slug}, ${input.label_en.trim()}, ${input.label_es.trim()}, ${input.sort_order ?? 500}, true)
    `;
    return true;
  }, false);
  return ok ? { ok: true, slug } : { ok: false, error: "No se pudo crear (¿slug duplicado?)" };
}

export async function renameCategory(input: {
  slug: string;
  label_en: string;
  label_es: string;
}): Promise<MutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.tool_categories
      set label_en = ${input.label_en.trim()}, label_es = ${input.label_es.trim()}
      where slug = ${input.slug}
    `;
    return true;
  }, false);
  return ok ? { ok: true } : { ok: false, error: "Rename falló" };
}

export async function deleteCategory(input: { slug: string }): Promise<MutationResult> {
  await requireOperator();
  const sql = getSql();
  const refs = await withDbTimeout(
    () => sql<{ n: number }[]>`
      select count(*)::int as n from public.radar_items
      where type = 'tool'
        and (category = ${input.slug} or ${input.slug} = any(coalesce(categories, array[]::text[])))
    `,
    [{ n: 1 }] as { n: number }[],
  );
  if ((refs[0]?.n ?? 0) > 0) {
    return { ok: false, error: "Reasigna las tools antes de borrar la categoría" };
  }
  const ok = await withDbTimeout(async () => {
    await sql`delete from public.tool_categories where slug = ${input.slug}`;
    return true;
  }, false);
  return ok ? { ok: true } : { ok: false, error: "Delete falló" };
}

export async function checkToolNow(input: {
  tool_id: string;
}): Promise<MutationResult<{ queued: boolean }>> {
  await requireOperator();
  const webhook = process.env.N8N_TOOLS_MONITOR_WEBHOOK_URL?.trim();
  const secret =
    process.env.N8N_OPS_WEBHOOK_SECRET?.trim() || process.env.REVALIDATE_SECRET?.trim();
  if (!webhook) {
    return { ok: false, error: "N8N_TOOLS_MONITOR_WEBHOOK_URL no configurada", code: "NO_WEBHOOK" };
  }
  if (!secret) {
    return { ok: false, error: "Falta secreto de webhook", code: "NO_SECRET" };
  }

  const res = await fetch(webhook, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-radar-secret": secret,
    },
    body: JSON.stringify({ tool_id: input.tool_id }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, error: `Webhook ${res.status}: ${text.slice(0, 200)}` };
  }
  return { ok: true, queued: true };
}

export async function safeRequireOperator(): Promise<MutationResult<{ email: string }>> {
  try {
    const op = await requireOperator();
    return { ok: true, email: op.email };
  } catch (err) {
    if (err instanceof OpsAuthError) {
      return { ok: false, error: err.message, code: String(err.status) };
    }
    throw err;
  }
}
