import "server-only";

import { getSql, withDbTimeout } from "@/lib/db";
import { itemPath } from "@/lib/site";
import type { SignalTaxonomyType } from "@/lib/radar/signals/taxonomy";

export type SignalEvent = {
  id: string;
  signalType: SignalTaxonomyType | string;
  entityType: string;
  entityId: string | null;
  entitySlug: string | null;
  title: string;
  summary: string | null;
  magnitude: number | null;
  detectedAt: string;
  verified: boolean;
  sourceTable: string;
  sourceId: string;
  href: string | null;
};

export type SignalEventsQuery = {
  since?: string;
  until?: string;
  type?: string;
  entity?: string;
  page?: number;
  pageSize?: number;
};

export type SignalEventsResult = {
  events: SignalEvent[];
  page: number;
  pageSize: number;
  total: number;
  stale: boolean;
};

const DEFAULT_PAGE_SIZE = 25;

type SignalEventRow = {
  id: string;
  signal_type: string;
  entity_type: string;
  entity_id: string | null;
  entity_slug: string | null;
  title: string;
  summary: string | null;
  magnitude: number | null;
  detected_at: Date | string;
  verified: boolean;
  source_table: string;
  source_id: string;
};

function rowHref(row: SignalEventRow): string | null {
  if (row.entity_type === "news" && row.entity_slug) return `/news/${row.entity_slug}`;
  if (row.entity_slug && row.entity_type !== "news") {
    try {
      return itemPath(row.entity_type as "repo" | "tool" | "llm" | "skill" | "mcp" | "video", row.entity_slug);
    } catch {
      return null;
    }
  }
  return null;
}

function mapRow(row: SignalEventRow): SignalEvent {
  return {
    id: row.id,
    signalType: row.signal_type,
    entityType: row.entity_type,
    entityId: row.entity_id,
    entitySlug: row.entity_slug,
    title: row.title,
    summary: row.summary,
    magnitude: row.magnitude == null ? null : Number(row.magnitude),
    detectedAt:
      row.detected_at instanceof Date ? row.detected_at.toISOString() : String(row.detected_at),
    verified: row.verified,
    sourceTable: row.source_table,
    sourceId: row.source_id,
    href: rowHref(row),
  };
}

export async function syncSignalEventsSince(since: Date): Promise<number> {
  const sql = getSql();
  const rows = await sql<{ sync_signal_events_since: number }[]>`
    select public.sync_signal_events_since(${since.toISOString()}::timestamptz) as sync_signal_events_since
  `;
  return Number(rows[0]?.sync_signal_events_since ?? 0);
}

export async function getLatestSignalEventAt(): Promise<string | null> {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql<{ detected_at: Date | null }[]>`
      select max(detected_at) as detected_at from public.signal_events
    `;
    const value = rows[0]?.detected_at;
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : String(value);
  }, null);
}

export async function querySignalEvents(input: SignalEventsQuery = {}): Promise<SignalEventsResult> {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? DEFAULT_PAGE_SIZE));
  const offset = (page - 1) * pageSize;

  return withDbTimeout(
    async () => {
      const sql = getSql();
      const since = input.since ?? null;
      const until = input.until ?? null;
      const typeFilter = input.type && input.type !== "all" ? input.type : null;
      const entityFilter = input.entity && input.entity !== "all" ? input.entity : null;

      const countRows = await sql<{ count: string }[]>`
        select count(*)::text as count
        from public.signal_events se
        where (${since}::timestamptz is null or se.detected_at >= ${since}::timestamptz)
          and (${until}::timestamptz is null or se.detected_at < ${until}::timestamptz)
          and (${typeFilter}::text is null or se.signal_type = ${typeFilter})
          and (${entityFilter}::text is null or se.entity_type = ${entityFilter})
      `;
      const total = Number(countRows[0]?.count ?? 0);

      const rows = await sql<SignalEventRow[]>`
        select
          se.id,
          se.signal_type,
          se.entity_type,
          se.entity_id,
          se.entity_slug,
          se.title,
          se.summary,
          se.magnitude,
          se.detected_at,
          se.verified,
          se.source_table,
          se.source_id
        from public.signal_events se
        where (${since}::timestamptz is null or se.detected_at >= ${since}::timestamptz)
          and (${until}::timestamptz is null or se.detected_at < ${until}::timestamptz)
          and (${typeFilter}::text is null or se.signal_type = ${typeFilter})
          and (${entityFilter}::text is null or se.entity_type = ${entityFilter})
        order by se.detected_at desc, abs(coalesce(se.magnitude, 0)) desc
        limit ${pageSize}
        offset ${offset}
      `;

      const latest = await getLatestSignalEventAt();
      const stale =
        latest != null && Date.now() - new Date(latest).getTime() > 36 * 60 * 60 * 1000;

      return {
        events: rows.map(mapRow),
        page,
        pageSize,
        total,
        stale,
      };
    },
    { events: [], page, pageSize, total: 0, stale: false },
  );
}

export async function getTopSignalEvents(limit = 5, since?: string): Promise<SignalEvent[]> {
  const result = await querySignalEvents({ since, page: 1, pageSize: limit });
  return result.events;
}

export async function getBiggestSignalEvent(since?: string): Promise<SignalEvent | null> {
  const events = await getTopSignalEvents(1, since);
  return events[0] ?? null;
}
