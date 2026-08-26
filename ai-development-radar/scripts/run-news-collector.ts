/**
 * Local Developer News Collector (fetch → cluster → analyze → score).
 *
 * Usage (from ai-development-radar):
 *   npx tsx --env-file=.env.local scripts/run-news-collector.ts
 *
 * Env:
 *   DATABASE_URL (required)
 *   NEWS_COLLECTOR_LIMIT — max sources (default 3)
 *   NEWS_COLLECTOR_ANALYZE_LIMIT — max LLM/fallback analyses per source (default 3)
 *   GROQ_API_KEY — optional; falls back to extractive dual editorial
 *   RADAR_WEB_URL + REVALIDATE_SECRET — optional dirty revalidate
 */
import postgres from "postgres";
import { analyzeNewsItem } from "../lib/news/analyze";
import {
  prepareFeedEntries,
  radarSlugify,
  scoreAnalyzedStory,
  type ExistingStoryRow,
  type SourceRow,
} from "../lib/news/collector-pipeline";
import { isSafeFetchUrl } from "../lib/news/ssrf";
import { parseFeedXml } from "../lib/news/rss";

const sql = postgres(process.env.DATABASE_URL!, {
  max: 4,
  prepare: false,
});

const sourceLimit = Math.max(1, Number(process.env.NEWS_COLLECTOR_LIMIT || 3));
const analyzeLimit = Math.max(
  1,
  Number(process.env.NEWS_COLLECTOR_ANALYZE_LIMIT || 3),
);

type Counters = {
  sourcesProcessed: number;
  sourcesOk: number;
  sourcesFailed: number;
  entriesDiscovered: number;
  mentionsInserted: number;
  duplicates: number;
  storiesCreated: number;
  storiesUpdated: number;
  aiAnalyses: number;
  highSignal: number;
  breakouts: number;
  dirty: boolean;
  errors: { slug: string; error: string }[];
};

async function loadExistingStories(): Promise<ExistingStoryRow[]> {
  const rows = await sql<
    {
      id: string;
      slug: string;
      primary_url: string | null;
      story_fingerprint: string | null;
      published_at: string | null;
      urls: string[] | null;
    }[]
  >`
    select s.id, s.slug, s.primary_url, s.story_fingerprint, s.published_at,
      coalesce(
        (select array_agg(distinct m.normalized_url)
         from public.news_mentions m where m.news_story_id = s.id),
        '{}'::text[]
      ) as urls
    from public.news_stories s
    where s.published_at is null or s.published_at > now() - interval '14 days'
  `;
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    primaryUrl: r.primary_url,
    fingerprint: r.story_fingerprint,
    publishedAt: r.published_at,
    normalizedUrls: r.urls || [],
  }));
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base.slice(0, 80);
  for (let i = 0; i < 8; i++) {
    const hit = await sql`select 1 from public.news_stories where slug = ${slug} limit 1`;
    if (!hit.length) return slug;
    slug = `${base.slice(0, 70)}-${i + 2}`;
  }
  return `${base.slice(0, 60)}-${Date.now().toString(36)}`;
}

async function processSource(
  source: SourceRow,
  existing: ExistingStoryRow[],
  counters: Counters,
): Promise<void> {
  const feedUrl = source.feedUrl || source.sourceUrl;
  if (!feedUrl || !isSafeFetchUrl(feedUrl)) {
    throw new Error("Missing or unsafe feed_url");
  }
  if (source.fetchMethod !== "RSS" && source.fetchMethod !== "ATOM") {
    throw new Error(`Unsupported fetch_method ${source.fetchMethod}`);
  }

  const headers: Record<string, string> = {
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
    "User-Agent": "AIDevRadar-NewsCollector/1.0 (+https://aidevradar.com)",
  };
  if (source.etag) headers["If-None-Match"] = source.etag;
  if (source.lastModified) headers["If-Modified-Since"] = source.lastModified;

  const res = await fetch(feedUrl, {
    headers,
    redirect: "follow",
    signal: AbortSignal.timeout(20_000),
  });

  if (res.status === 304) {
    await sql`
      update public.news_sources set
        last_checked_at = now(),
        last_success_at = now(),
        consecutive_failures = 0,
        last_status = 'NOT_MODIFIED',
        updated_at = now()
      where id = ${source.id}::uuid
    `;
    return;
  }

  if (!res.ok) {
    const status =
      res.status === 429 ? "RATE_LIMITED" : res.status >= 500 ? "SOURCE_UNAVAILABLE" : "FETCH_FAILED";
    await sql`
      update public.news_sources set
        last_checked_at = now(),
        last_failure_at = now(),
        consecutive_failures = consecutive_failures + 1,
        last_status = ${status},
        updated_at = now()
      where id = ${source.id}::uuid
    `;
    throw new Error(`HTTP ${res.status}`);
  }

  const xml = await res.text();
  let entries;
  try {
    entries = parseFeedXml(xml);
  } catch {
    await sql`
      update public.news_sources set
        last_checked_at = now(),
        last_failure_at = now(),
        consecutive_failures = consecutive_failures + 1,
        last_status = 'PARSE_FAILED',
        updated_at = now()
      where id = ${source.id}::uuid
    `;
    throw new Error("PARSE_FAILED");
  }

  const etag = res.headers.get("etag");
  const lastModified = res.headers.get("last-modified");
  const prepared = prepareFeedEntries(entries, source, existing);
  counters.entriesDiscovered += prepared.length;

  const viable = prepared.filter((p) => p.passPrefilter).slice(0, analyzeLimit);
  for (const item of viable) {
    const already =
      item.matchedStoryId &&
      existing.find((e) => e.id === item.matchedStoryId);

    let storyId = item.matchedStoryId;
    if (storyId) {
      const existingMention = await sql`
        select id from public.news_mentions
        where source_id = ${source.id}::uuid
          and normalized_url = ${item.normalizedUrl}
        limit 1
      `;
      if (existingMention.length) {
        counters.duplicates += 1;
        continue;
      }
      await sql`
        insert into public.news_mentions (
          news_story_id, source_id, title, url, normalized_url,
          published_at, is_primary, source_role, external_id, raw_metadata
        ) values (
          ${storyId}::uuid, ${source.id}::uuid, ${item.title}, ${item.url},
          ${item.normalizedUrl}, ${item.publishedAt}, false, 'DISCOVERY',
          ${item.externalId}, ${sql.json({ excerpt: item.summary.slice(0, 400) })}
        )
        on conflict (source_id, normalized_url) do nothing
      `;
      counters.mentionsInserted += 1;
      await sql`
        update public.news_stories set last_seen_at = now(), updated_at = now()
        where id = ${storyId}::uuid
      `;
      counters.storiesUpdated += 1;
      counters.dirty = true;
      const editorial = await sql<{ summary_es: string | null; summary_en: string | null }[]>`
        select summary_es, summary_en from public.news_stories where id = ${storyId}::uuid
      `;
      const hasEditorial =
        Boolean(editorial[0]?.summary_es?.trim()) &&
        Boolean(editorial[0]?.summary_en?.trim());
      if (hasEditorial || already) continue;
    }

    const { analysis, via } = await analyzeNewsItem({
      title: item.title,
      summary: item.summary,
      url: item.url,
      categoryHint: source.categoryHint,
      sourceName: source.slug,
    });
    counters.aiAnalyses += 1;
    if (via === "fallback") {
      console.log(`  analyze fallback: ${item.title.slice(0, 60)}`);
    } else {
      console.log(`  analyze groq: ${item.title.slice(0, 60)}`);
    }

    const scored = scoreAnalyzedStory(
      analysis,
      Number(source.authorityScore),
      0,
      item.normalizedUrl,
    );
    if (scored.newsImpact >= 60) counters.highSignal += 1;
    if (scored.isBreakout) counters.breakouts += 1;

    if (!storyId) {
      const slug = await uniqueSlug(radarSlugify(item.title));
      const inserted = await sql<{ id: string }[]>`
        insert into public.news_stories (
          slug, original_title, display_title, primary_source_id, primary_url,
          category, published_at, summary_es, summary_en, why_it_matters_es, why_it_matters_en,
          key_facts, affected_areas,
          developer_relevance_score, technical_impact_score, novelty_score,
          source_authority_score, community_bonus, news_impact_score,
          radar_status, is_breakout, seo_indexable, content_language,
          story_fingerprint, breakout_flags
        ) values (
          ${slug}, ${item.title}, ${item.title}, ${source.id}::uuid, ${item.normalizedUrl},
          ${analysis.categorySlug}, ${item.publishedAt},
          ${analysis.summaryEs}, ${analysis.summaryEn},
          ${analysis.whyItMattersEs}, ${analysis.whyItMattersEn},
          ${sql.json(analysis.keyFacts as postgres.JSONValue)}, ${analysis.affectedAreas},
          ${analysis.developerRelevance}, ${analysis.technicalImpact}, ${analysis.novelty},
          ${Number(source.authorityScore)}, 0, ${scored.newsImpact},
          ${scored.radarStatus}, ${scored.isBreakout}, ${scored.seoIndexable}, 'en',
          ${item.fingerprint},
          ${sql.json({
            major_platform_launch: Boolean(analysis.extraordinary.majorPlatformLaunch),
            major_hardware_launch: Boolean(analysis.extraordinary.majorHardwareLaunch),
            industry_changing: Boolean(analysis.extraordinary.industryChanging),
            high_dev_and_tech: Boolean(analysis.extraordinary.highDevAndTech),
            exceptional_velocity: Boolean(analysis.extraordinary.exceptionalVelocity),
            multi_source_confirm: Boolean(analysis.extraordinary.multiSourceConfirm),
          })}
        )
        returning id
      `;
      storyId = inserted[0]!.id;
      counters.storiesCreated += 1;
      existing.push({
        id: storyId,
        slug,
        primaryUrl: item.normalizedUrl,
        fingerprint: item.fingerprint,
        publishedAt: item.publishedAt?.toISOString() ?? null,
        normalizedUrls: [item.normalizedUrl],
      });

      await sql`
        insert into public.news_mentions (
          news_story_id, source_id, title, url, normalized_url,
          published_at, is_primary, source_role, external_id, raw_metadata
        ) values (
          ${storyId}::uuid, ${source.id}::uuid, ${item.title}, ${item.url},
          ${item.normalizedUrl}, ${item.publishedAt}, true, 'PRIMARY',
          ${item.externalId}, ${sql.json({ excerpt: item.summary.slice(0, 400) })}
        )
        on conflict (source_id, normalized_url) do nothing
      `;
      counters.mentionsInserted += 1;
      counters.dirty = true;
    } else {
      await sql`
        update public.news_stories set
          summary_es = coalesce(nullif(summary_es, ''), ${analysis.summaryEs}),
          summary_en = coalesce(nullif(summary_en, ''), ${analysis.summaryEn}),
          why_it_matters_es = coalesce(nullif(why_it_matters_es, ''), ${analysis.whyItMattersEs}),
          why_it_matters_en = coalesce(nullif(why_it_matters_en, ''), ${analysis.whyItMattersEn}),
          developer_relevance_score = ${analysis.developerRelevance},
          technical_impact_score = ${analysis.technicalImpact},
          novelty_score = ${analysis.novelty},
          source_authority_score = ${Number(source.authorityScore)},
          news_impact_score = ${scored.newsImpact},
          radar_status = ${scored.radarStatus},
          is_breakout = ${scored.isBreakout},
          seo_indexable = ${scored.seoIndexable},
          last_seen_at = now(),
          updated_at = now()
        where id = ${storyId}::uuid
      `;
      counters.storiesUpdated += 1;
      counters.dirty = true;
    }
  }

  await sql`
    update public.news_sources set
      last_checked_at = now(),
      last_success_at = now(),
      consecutive_failures = 0,
      last_status = 'ok',
      etag = coalesce(${etag}, etag),
      last_modified = coalesce(${lastModified}, last_modified),
      updated_at = now()
    where id = ${source.id}::uuid
  `;
}

async function revalidateIfDirty(dirty: boolean): Promise<boolean> {
  if (!dirty) return false;
  const base = process.env.RADAR_WEB_URL?.replace(/\/$/, "");
  const secret = process.env.REVALIDATE_SECRET;
  if (!base || !secret) {
    console.log("Skip revalidate (missing RADAR_WEB_URL / REVALIDATE_SECRET)");
    return false;
  }
  try {
    const res = await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-radar-secret": secret,
      },
      body: JSON.stringify({ paths: ["/", "/news", "/en", "/en/news"] }),
      signal: AbortSignal.timeout(10_000),
    });
    console.log("Revalidate", res.status);
    return res.ok;
  } catch (err) {
    console.warn("Revalidate failed", err instanceof Error ? err.message : err);
    return false;
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Missing DATABASE_URL");
  }

  const counters: Counters = {
    sourcesProcessed: 0,
    sourcesOk: 0,
    sourcesFailed: 0,
    entriesDiscovered: 0,
    mentionsInserted: 0,
    duplicates: 0,
    storiesCreated: 0,
    storiesUpdated: 0,
    aiAnalyses: 0,
    highSignal: 0,
    breakouts: 0,
    dirty: false,
    errors: [],
  };

  const run = await sql<{ id: string }[]>`
    insert into public.news_ingestion_runs (workflow, status, metadata)
    values ('collector', 'running', ${sql.json({
      limit: sourceLimit,
      analyzeLimit,
      groq: Boolean(process.env.GROQ_API_KEY?.trim()),
      runner: "scripts/run-news-collector.ts",
    })})
    returning id
  `;
  const runId = run[0]!.id;

  const sources = await sql<
    {
      id: string;
      slug: string;
      domain: string;
      authority_tier: string;
      authority_score: number;
      feed_url: string | null;
      source_url: string | null;
      fetch_method: string;
      etag: string | null;
      last_modified: string | null;
      category_hint: string | null;
    }[]
  >`
    select id, slug, domain, authority_tier, authority_score,
           feed_url, source_url, fetch_method, etag, last_modified, category_hint
    from public.news_sources
    where active = true
      and fetch_method <> 'COMMUNITY_API'
      and (last_checked_at is null
           or last_checked_at + make_interval(mins => poll_interval_minutes) <= now())
    order by last_checked_at nulls first
    limit ${sourceLimit}
  `;

  const existing = await loadExistingStories();
  console.log(`Run ${runId}: ${sources.length} due sources (limit ${sourceLimit})`);

  for (const row of sources) {
    counters.sourcesProcessed += 1;
    const source: SourceRow = {
      id: row.id,
      slug: row.slug,
      domain: row.domain,
      authorityTier: row.authority_tier,
      authorityScore: Number(row.authority_score),
      feedUrl: row.feed_url,
      sourceUrl: row.source_url,
      fetchMethod: row.fetch_method,
      etag: row.etag,
      lastModified: row.last_modified,
      categoryHint: row.category_hint,
    };
    try {
      console.log(`→ ${source.slug}`);
      await processSource(source, existing, counters);
      counters.sourcesOk += 1;
    } catch (err) {
      counters.sourcesFailed += 1;
      const msg = err instanceof Error ? err.message : String(err);
      counters.errors.push({ slug: source.slug, error: msg.slice(0, 200) });
      console.warn(`✗ ${source.slug}: ${msg}`);
    }
    await new Promise((r) => setTimeout(r, 1200));
  }

  const revalidated = await revalidateIfDirty(counters.dirty);
  const status =
    counters.sourcesFailed === 0
      ? "ok"
      : counters.sourcesOk > 0
        ? "partial"
        : "failed";

  await sql`
    update public.news_ingestion_runs set
      completed_at = now(),
      status = ${status},
      sources_processed = ${counters.sourcesProcessed},
      sources_ok = ${counters.sourcesOk},
      sources_failed = ${counters.sourcesFailed},
      entries_discovered = ${counters.entriesDiscovered},
      mentions_inserted = ${counters.mentionsInserted},
      duplicates = ${counters.duplicates},
      stories_created = ${counters.storiesCreated},
      stories_updated = ${counters.storiesUpdated},
      ai_analyses = ${counters.aiAnalyses},
      high_signal = ${counters.highSignal},
      breakouts = ${counters.breakouts},
      revalidated = ${revalidated},
      errors = ${sql.json(counters.errors)}
    where id = ${runId}::uuid
  `;

  console.log(JSON.stringify({ runId, status, ...counters, revalidated }, null, 2));
  await sql.end({ timeout: 5 });
}

main().catch(async (err) => {
  console.error(err);
  try {
    await sql.end({ timeout: 2 });
  } catch {
    /* ignore */
  }
  process.exit(1);
});
