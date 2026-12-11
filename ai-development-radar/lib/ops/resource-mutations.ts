"use server";

import { revalidatePath } from "next/cache";
import { getSql, withDbTimeout } from "@/lib/db";
import { requireOperator } from "@/lib/ops/require-operator";

export type ResourceMutationResult = { ok: true; id?: string } | { ok: false; error: string };

const PRICING_VALUES = new Set(["gratis", "freemium", "de_pago"]);
const TAG_VALUES = new Set(["diseno", "visual", "prompt", "tipos", "herramienta"]);

function clean(value: string | undefined | null): string {
  return (value ?? "").trim();
}

function slugify(value: string): string {
  return clean(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseTags(raw: string | undefined): string[] {
  return Array.from(
    new Set(
      (raw ?? "")
        .split(",")
        .map((t) => clean(t).toLowerCase())
        .filter((t) => TAG_VALUES.has(t)),
    ),
  );
}

function parsePricing(raw: string | undefined): string {
  const p = clean(raw).toLowerCase();
  return PRICING_VALUES.has(p) ? p : "freemium";
}

function normalizeSortOrder(value: number | undefined): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(0, Math.min(10000, Math.round(Number(value))));
}

function refresh() {
  try {
    revalidatePath("/recursos");
    revalidatePath("/");
    revalidatePath("/ops/resources");
  } catch {
    // ignore
  }
}

export async function saveResource(input: {
  id?: string;
  name: string;
  url: string;
  pricing: string;
  tags: string;
  tagline_es?: string;
  tagline_en?: string;
  description_es?: string;
  description_en?: string;
  source_label?: string;
  source_url?: string;
  sort_order?: number;
}): Promise<ResourceMutationResult> {
  await requireOperator();
  const name = clean(input.name);
  const url = clean(input.url);
  if (!name) return { ok: false, error: "El nombre es obligatorio" };
  if (!/^https?:\/\//i.test(url)) return { ok: false, error: "La URL debe empezar por http(s)://" };

  const pricing = parsePricing(input.pricing);
  const tags = parseTags(input.tags);
  const sortOrder = normalizeSortOrder(input.sort_order);
  const id = input.id;
  const sql = getSql();

  try {
    if (id) {
      const ok = await withDbTimeout(async () => {
        await sql`
          update public.design_resources set
            name = ${name},
            url = ${url},
            pricing = ${pricing},
            tags = ${sql.array(tags)},
            tagline_es = ${clean(input.tagline_es) || null},
            tagline_en = ${clean(input.tagline_en) || null},
            description_es = ${clean(input.description_es) || null},
            description_en = ${clean(input.description_en) || null},
            source_label = ${clean(input.source_label) || null},
            source_url = ${clean(input.source_url) || null},
            sort_order = ${sortOrder},
            updated_at = now()
          where id = ${id}::uuid
        `;
        return true;
      }, false);
      refresh();
      return ok ? { ok: true, id } : { ok: false, error: "No se pudo actualizar" };
    }

    const rows = await withDbTimeout(
      () => sql<{ id: string }[]>`
        insert into public.design_resources
          (slug, name, url, pricing, tags, tagline_es, tagline_en,
           description_es, description_en, source_label, source_url, sort_order)
        values (
          ${slugify(name)},
          ${name},
          ${url},
          ${pricing},
          ${sql.array(tags)},
          ${clean(input.tagline_es) || null},
          ${clean(input.tagline_en) || null},
          ${clean(input.description_es) || null},
          ${clean(input.description_en) || null},
          ${clean(input.source_label) || null},
          ${clean(input.source_url) || null},
          ${sortOrder}
        )
        returning id::text
      `,
      [] as { id: string }[],
    );
    refresh();
    return rows[0] ? { ok: true, id: rows[0].id } : { ok: false, error: "No se pudo crear" };
  } catch {
    return { ok: false, error: "No se pudo guardar (¿slug duplicado?)" };
  }
}

export async function toggleResource(input: {
  id: string;
  active: boolean;
}): Promise<ResourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.design_resources
      set active = ${input.active}, updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo cambiar el estado" };
}

export async function deleteResource(input: { id: string }): Promise<ResourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`delete from public.design_resources where id = ${input.id}::uuid`;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo borrar" };
}
