import "server-only";

import { getSql, withDbTimeout } from "@/lib/db";

export type OpsYoutubeChannel = {
  id: string;
  channel_id: string;
  handle: string | null;
  name: string;
  language: string;
  active: boolean;
  priority: number;
  notes: string | null;
  created_at: string;
};

export type OpsYoutubeQuery = {
  id: string;
  query: string;
  language: string;
  active: boolean;
  priority: number;
  notes: string | null;
  created_at: string;
};

export type OpsNewsSource = {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  source_url: string | null;
  feed_url: string | null;
  language: string | null;
  active: boolean;
  last_status: string | null;
  last_checked_at: string | null;
};

export async function listYoutubeChannels(): Promise<OpsYoutubeChannel[]> {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql<OpsYoutubeChannel[]>`
      select id::text, channel_id, handle, name, language, active, priority, notes,
             created_at::text
      from public.youtube_channels
      order by active desc, priority asc, name asc
    `) as OpsYoutubeChannel[];
  }, [] as OpsYoutubeChannel[]);
}

export async function listYoutubeQueries(): Promise<OpsYoutubeQuery[]> {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql<OpsYoutubeQuery[]>`
      select id::text, query, language, active, priority, notes, created_at::text
      from public.youtube_queries
      order by active desc, priority asc, query asc
    `) as OpsYoutubeQuery[];
  }, [] as OpsYoutubeQuery[]);
}

export async function listNewsSources(): Promise<OpsNewsSource[]> {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql<OpsNewsSource[]>`
      select id::text, name, slug, domain, source_url, feed_url, language, active,
             last_status, last_checked_at::text
      from public.news_sources
      order by active desc, name asc
      limit 250
    `) as OpsNewsSource[];
  }, [] as OpsNewsSource[]);
}
