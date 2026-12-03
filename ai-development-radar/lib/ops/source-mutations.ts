"use server";

import { revalidatePath } from "next/cache";
import { getSql, withDbTimeout } from "@/lib/db";
import { requireOperator } from "@/lib/ops/require-operator";

export type SourceMutationResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{20,30}$/;

function clean(value: string | undefined | null): string {
  return (value ?? "").trim();
}

function priority(value: number | undefined): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(0, Math.min(10000, Math.round(Number(value))));
}

function refresh() {
  try {
    revalidatePath("/ops/sources");
  } catch {
    // ignore
  }
}

export async function createYoutubeChannel(input: {
  channel_id: string;
  name: string;
  handle?: string;
  language?: string;
  priority?: number;
  notes?: string;
}): Promise<SourceMutationResult<{ id: string }>> {
  await requireOperator();
  const channelId = clean(input.channel_id);
  const name = clean(input.name);
  if (!CHANNEL_ID_RE.test(channelId)) {
    return { ok: false, error: "Channel ID inválido (debe empezar por UC y tener ~24 caracteres)" };
  }
  if (!name) return { ok: false, error: "El nombre es obligatorio" };

  const sql = getSql();
  try {
    const rows = await withDbTimeout(
      () => sql<{ id: string }[]>`
        insert into public.youtube_channels (channel_id, handle, name, language, priority, notes)
        values (
          ${channelId},
          ${clean(input.handle) || null},
          ${name},
          ${clean(input.language) || "es"},
          ${priority(input.priority)},
          ${clean(input.notes) || null}
        )
        returning id::text
      `,
      [] as { id: string }[],
    );
    refresh();
    return rows[0] ? { ok: true, id: rows[0].id } : { ok: false, error: "No se pudo crear" };
  } catch {
    return { ok: false, error: "No se pudo crear (¿canal duplicado?)" };
  }
}

export async function updateYoutubeChannel(input: {
  id: string;
  channel_id: string;
  name: string;
  handle?: string;
  language?: string;
  priority?: number;
  notes?: string;
  active?: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const channelId = clean(input.channel_id);
  const name = clean(input.name);
  if (!CHANNEL_ID_RE.test(channelId)) return { ok: false, error: "Channel ID inválido" };
  if (!name) return { ok: false, error: "El nombre es obligatorio" };

  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.youtube_channels set
        channel_id = ${channelId},
        name = ${name},
        handle = ${clean(input.handle) || null},
        language = ${clean(input.language) || "es"},
        priority = ${priority(input.priority)},
        notes = ${clean(input.notes) || null},
        active = ${input.active ?? true},
        updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo actualizar" };
}

export async function toggleYoutubeChannel(input: {
  id: string;
  active: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.youtube_channels
      set active = ${input.active}, updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo cambiar el estado" };
}

export async function deleteYoutubeChannel(input: { id: string }): Promise<SourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`delete from public.youtube_channels where id = ${input.id}::uuid`;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo borrar" };
}

export async function createYoutubeQuery(input: {
  query: string;
  language?: string;
  priority?: number;
  notes?: string;
}): Promise<SourceMutationResult<{ id: string }>> {
  await requireOperator();
  const query = clean(input.query);
  if (query.length < 5) return { ok: false, error: "La búsqueda es demasiado corta" };

  const sql = getSql();
  try {
    const rows = await withDbTimeout(
      () => sql<{ id: string }[]>`
        insert into public.youtube_queries (query, language, priority, notes)
        values (
          ${query},
          ${clean(input.language) || "es"},
          ${priority(input.priority)},
          ${clean(input.notes) || null}
        )
        returning id::text
      `,
      [] as { id: string }[],
    );
    refresh();
    return rows[0] ? { ok: true, id: rows[0].id } : { ok: false, error: "No se pudo crear" };
  } catch {
    return { ok: false, error: "No se pudo crear (¿búsqueda duplicada?)" };
  }
}

export async function updateYoutubeQuery(input: {
  id: string;
  query: string;
  language?: string;
  priority?: number;
  notes?: string;
  active?: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const query = clean(input.query);
  if (query.length < 5) return { ok: false, error: "La búsqueda es demasiado corta" };

  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.youtube_queries set
        query = ${query},
        language = ${clean(input.language) || "es"},
        priority = ${priority(input.priority)},
        notes = ${clean(input.notes) || null},
        active = ${input.active ?? true},
        updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo actualizar" };
}

export async function toggleYoutubeQuery(input: {
  id: string;
  active: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.youtube_queries
      set active = ${input.active}, updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo cambiar el estado" };
}

export async function deleteYoutubeQuery(input: { id: string }): Promise<SourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`delete from public.youtube_queries where id = ${input.id}::uuid`;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo borrar" };
}

export async function updateNewsSource(input: {
  id: string;
  name: string;
  feed_url: string | null;
  source_url: string | null;
  active: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const name = clean(input.name);
  if (!name) return { ok: false, error: "El nombre es obligatorio" };
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.news_sources set
        name = ${name},
        feed_url = ${clean(input.feed_url) || null},
        source_url = ${clean(input.source_url) || null},
        active = ${input.active},
        updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo actualizar" };
}

export async function toggleNewsSource(input: {
  id: string;
  active: boolean;
}): Promise<SourceMutationResult> {
  await requireOperator();
  const sql = getSql();
  const ok = await withDbTimeout(async () => {
    await sql`
      update public.news_sources set active = ${input.active}, updated_at = now()
      where id = ${input.id}::uuid
    `;
    return true;
  }, false);
  refresh();
  return ok ? { ok: true } : { ok: false, error: "No se pudo cambiar el estado" };
}
