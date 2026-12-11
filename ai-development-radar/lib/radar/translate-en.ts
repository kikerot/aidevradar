import "server-only";
import postgres from "postgres";
import { getSql } from "@/lib/db";
import type { RadarDaily } from "@/lib/radar/types";

const MODEL = "openai/gpt-oss-20b";
const BATCH = 12;

type Target = { obj: Record<string, unknown>; field: string; text: string };

function dateKey(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

function collectTargets(edition: RadarDaily): Target[] {
  const targets: Target[] = [];
  const push = (obj: Record<string, unknown> | null | undefined, field: string, text: unknown) => {
    if (obj && typeof text === "string" && text.trim()) targets.push({ obj, field, text: text.trim() });
  };

  for (const col of ["repos", "skills", "mcps", "llms"] as const) {
    for (const it of Array.isArray(edition[col]) ? (edition[col] as Record<string, unknown>[]) : []) {
      push(it, "summary", it.summary);
      push(it, "why_it_matters", it.why_it_matters);
      push(it, "selection_reason", it.selection_reason);
    }
  }
  for (const it of Array.isArray(edition.price_changes) ? (edition.price_changes as Record<string, unknown>[]) : []) {
    push(it, "why_it_matters", it.why_it_matters);
  }
  for (const it of Array.isArray(edition.try_this_week) ? (edition.try_this_week as Record<string, unknown>[]) : []) {
    push(it, "reason", it.reason);
  }
  for (const it of Array.isArray(edition.tools) ? (edition.tools as Record<string, unknown>[]) : []) {
    push(it, "why_it_matters", it.why_it_matters);
  }
  return targets;
}

async function requestTranslations(texts: string[]): Promise<string[]> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) throw new Error("Missing GROQ_API_KEY");

  const body = {
    model: MODEL,
    temperature: 0.1,
    max_tokens: 4096,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You translate developer-facing editorial text from Spanish to natural, neutral English. " +
          "Translate each string. Keep product names, company names, CLI commands, model names, code, " +
          "file names and technical acronyms unchanged. If a string is already in English, return it unchanged. " +
          "Do not add or remove information and do not use marketing language. " +
          'Return ONLY valid JSON: {"items":["translated1","translated2",...]} with exactly the same ' +
          "number of items, in the same order.",
      },
      { role: "user", content: JSON.stringify(texts) },
    ],
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${groqKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 15_000 * (attempt + 1)));
      continue;
    }
    if (res.status === 400 && texts.length > 1) {
      const mid = Math.ceil(texts.length / 2);
      return [
        ...(await requestTranslations(texts.slice(0, mid))),
        ...(await requestTranslations(texts.slice(mid))),
      ];
    }
    if (!res.ok) {
      const bodyText = await res.text();
      throw new Error(`Groq HTTP ${res.status}: ${bodyText.slice(0, 400)}`);
    }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    return parsed?.items ?? [];
  }
  return [];
}

async function translateBatch(texts: string[]): Promise<string[]> {
  const out = new Array(texts.length).fill("");
  for (let offset = 0; offset < texts.length; offset += BATCH) {
    const slice = texts.slice(offset, offset + BATCH);
    let items = await requestTranslations(slice);
    if (items.length < slice.length) {
      items = [...items, ...(await requestTranslations(slice.slice(items.length)))];
    }
    for (let i = 0; i < slice.length; i++) {
      out[offset + i] = String(items[i] ?? "").trim();
    }
  }
  return out;
}

/**
 * Translate the most recent daily editions' Spanish editorial fields into their
 * *_en variants inside the radar_daily JSONB columns. Idempotent: skips fields
 * that already have a translation.
 */
export async function backfillDailyEn(limit = 2): Promise<{ editions: number; fields: number }> {
  const sql = getSql();
  const editions = (await sql`
    select radar_date, repos, skills, mcps, llms, price_changes, try_this_week, tools
    from public.radar_daily
    order by radar_date desc
    limit ${limit}
  `) as RadarDaily[];

  let fields = 0;
  for (const edition of editions) {
    const dk = dateKey(edition.radar_date);
    const targets = collectTargets(edition).filter(
      (t) => !(t.obj[`${t.field}_en`] as string | undefined)?.trim(),
    );
    if (!targets.length) continue;

    const translated = await translateBatch(targets.map((t) => t.text));
    targets.forEach((t, i) => {
      t.obj[`${t.field}_en`] = translated[i] || null;
    });

    const json = (value: unknown) => sql.json(value as postgres.JSONValue);
    await sql`
      update public.radar_daily
      set repos = ${json(edition.repos)},
          skills = ${json(edition.skills)},
          mcps = ${json(edition.mcps)},
          llms = ${json(edition.llms)},
          price_changes = ${json(edition.price_changes)},
          try_this_week = ${json(edition.try_this_week)},
          tools = ${json(edition.tools)}
      where radar_date = ${dk}::date
    `;
    fields += targets.length;
  }

  return { editions: editions.length, fields };
}
