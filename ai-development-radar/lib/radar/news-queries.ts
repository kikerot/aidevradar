import "server-only";

import { cache } from "react";
import { getSql, withDbTimeout } from "@/lib/db";
import {
  NEWS_LISTING_DAYS,
  NEWS_LISTING_FLOOR,
  NEWS_PAGE_SIZE,
  NEWS_TOP_STORY_HOURS,
} from "@/lib/news/constants";
import type { NewsDirectoryQuery } from "@/lib/news/filters";
import type {
  NewsCategoryRow,
  NewsMentionRow,
  NewsRelatedEntity,
  NewsStoryCard,
  NewsStoryDetail,
} from "@/lib/radar/types";

type StoryRow = {
  id: string;
  slug: string;
  original_title: string | null;
  display_title: string | null;
  primary_url: string | null;
  category: string | null;
  category_label_en: string | null;
  category_label_es: string | null;
  published_at: string;
  summary_es: string | null;
  summary_en: string | null;
  why_it_matters_es: string | null;
  why_it_matters_en: string | null;
  key_facts: unknown;
  affected_areas: string[] | null;
  developer_relevance_score: number | null;
  technical_impact_score: number | null;
  novelty_score: number | null;
  source_authority_score: number | null;
  community_bonus: number | null;
  news_impact_score: number;
  radar_status: string;
  is_breakout: boolean;
  seo_indexable: boolean;
  primary_source_name: string | null;
  mention_count: number | null;
  hn_points: number | null;
  hn_comments: number | null;
};

function mapCard(row: StoryRow): NewsStoryCard {
  return {
    id: row.id,
    slug: row.slug,
    originalTitle: row.original_title,
    displayTitle: row.display_title ?? row.original_title,
    primaryUrl: row.primary_url,
    categorySlug: row.category,
    categoryLabelEn: row.category_label_en ?? null,
    categoryLabelEs: row.category_label_es ?? null,
    publishedAt: row.published_at,
    summaryEs: row.summary_es,
    summaryEn: row.summary_en,
    whyItMattersEs: row.why_it_matters_es,
    whyItMattersEn: row.why_it_matters_en,
    newsImpact: Number(row.news_impact_score),
    radarStatus: row.radar_status,
    isBreakout: Boolean(row.is_breakout),
    seoIndexable: Boolean(row.seo_indexable),
    primarySourceName: row.primary_source_name ?? null,
    mentionCount: Number(row.mention_count ?? 1),
    hnPoints: row.hn_points != null ? Number(row.hn_points) : null,
    hnComments: row.hn_comments != null ? Number(row.hn_comments) : null,
  };
}

export const getNewsCategories = cache(async (): Promise<NewsCategoryRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select slug, label_en, label_es, sort_order, active
      from public.news_categories
      where active = true
      order by sort_order, slug
    `;
    return rows.map((r) => ({
      slug: String(r.slug),
      labelEn: String(r.label_en),
      labelEs: String(r.label_es),
      sortOrder: Number(r.sort_order ?? 100),
      active: Boolean(r.active),
    }));
  }, [] as NewsCategoryRow[]);
});

export const getTopNewsCandidates = cache(async (): Promise<NewsStoryCard[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        s.id,
        s.slug,
        s.original_title,
        s.display_title,
        s.primary_url,
        s.category,
        c.label_en as category_label_en,
        c.label_es as category_label_es,
        s.published_at,
        s.summary_es,
        s.summary_en,
        s.why_it_matters_es,
        s.why_it_matters_en,
        s.key_facts,
        s.affected_areas,
        s.developer_relevance_score,
        s.technical_impact_score,
        s.novelty_score,
        s.source_authority_score,
        s.community_bonus,
        s.news_impact_score,
        s.radar_status,
        s.is_breakout,
        s.seo_indexable,
        src.name as primary_source_name,
        (select count(*)::int from public.news_mentions m where m.news_story_id = s.id) as mention_count,
        (
          select m.hn_points from public.news_metrics m
          where m.news_story_id = s.id
          order by m.snapshot_hour desc nulls last, m.captured_at desc
          limit 1
        ) as hn_points,
        (
          select m.hn_comments from public.news_metrics m
          where m.news_story_id = s.id
          order by m.snapshot_hour desc nulls last, m.captured_at desc
          limit 1
        ) as hn_comments
      from public.news_stories s
      left join public.news_categories c on c.slug = s.category
      left join public.news_sources src on src.id = s.primary_source_id
      where s.news_impact_score >= ${NEWS_LISTING_FLOOR}
        and s.radar_status <> 'ignore'
        and s.primary_url is not null
        and nullif(btrim(coalesce(s.summary_es, '')), '') is not null
        and nullif(btrim(coalesce(s.summary_en, '')), '') is not null
        and nullif(btrim(coalesce(s.why_it_matters_es, '')), '') is not null
        and nullif(btrim(coalesce(s.why_it_matters_en, '')), '') is not null
        and s.published_at >= now() - make_interval(hours => ${NEWS_TOP_STORY_HOURS + 24})
      order by s.is_breakout desc, s.news_impact_score desc, s.published_at desc
      limit 40
    `;
    return (rows as unknown as StoryRow[]).map(mapCard);
  }, [] as NewsStoryCard[]);
});

export type NewsListingSections = {
  topStory: NewsStoryCard | null;
  mustKnow: NewsStoryCard[];
  breakout: NewsStoryCard[];
  latest: NewsStoryCard[];
  latestTotal: number;
};

export const getNewsListingSections = cache(
  async (query: NewsDirectoryQuery): Promise<NewsListingSections> => {
    const empty: NewsListingSections = {
      topStory: null,
      mustKnow: [],
      breakout: [],
      latest: [],
      latestTotal: 0,
    };
    return withDbTimeout(async () => {
      const sql = getSql();
      const category = query.category;
      const offset = (query.page - 1) * query.pageSize;

      const listed = await sql`
        select
          s.id,
          s.slug,
          s.original_title,
          s.display_title,
          s.primary_url,
          s.category,
          c.label_en as category_label_en,
          c.label_es as category_label_es,
          s.published_at,
          s.summary_es,
          s.summary_en,
          s.why_it_matters_es,
          s.why_it_matters_en,
          s.key_facts,
          s.affected_areas,
          s.developer_relevance_score,
          s.technical_impact_score,
          s.novelty_score,
          s.source_authority_score,
          s.community_bonus,
          s.news_impact_score,
          s.radar_status,
          s.is_breakout,
          s.seo_indexable,
          src.name as primary_source_name,
          (select count(*)::int from public.news_mentions m where m.news_story_id = s.id) as mention_count,
          (
            select m.hn_points from public.news_metrics m
            where m.news_story_id = s.id
            order by m.snapshot_hour desc nulls last, m.captured_at desc
            limit 1
          ) as hn_points,
          (
            select m.hn_comments from public.news_metrics m
            where m.news_story_id = s.id
            order by m.snapshot_hour desc nulls last, m.captured_at desc
            limit 1
          ) as hn_comments
        from public.news_stories s
        left join public.news_categories c on c.slug = s.category
        left join public.news_sources src on src.id = s.primary_source_id
        where s.news_impact_score >= ${NEWS_LISTING_FLOOR}
          and s.radar_status <> 'ignore'
          and s.published_at >= now() - make_interval(days => ${NEWS_LISTING_DAYS})
          and (${category}::text is null or s.category = ${category})
        order by s.is_breakout desc,
          (s.news_impact_score * power(2::numeric, -extract(epoch from (now() - s.published_at)) / 86400.0)) desc,
          s.published_at desc
        limit 80
      `;
      const cards = (listed as unknown as StoryRow[]).map(mapCard);
      const topStory = cards[0] ?? null;
      const topId = topStory?.id ?? null;

      const mustKnow = cards.filter(
        (c) =>
          c.id !== topId &&
          !c.isBreakout &&
          (c.radarStatus === "must_know" || (c.newsImpact >= 90 && c.newsImpact < 95)),
      );
      const breakout = cards.filter((c) => c.isBreakout);

      const latestRows = await sql`
        select
          s.id,
          s.slug,
          s.original_title,
          s.display_title,
          s.primary_url,
          s.category,
          c.label_en as category_label_en,
          c.label_es as category_label_es,
          s.published_at,
          s.summary_es,
          s.summary_en,
          s.why_it_matters_es,
          s.why_it_matters_en,
          s.key_facts,
          s.affected_areas,
          s.developer_relevance_score,
          s.technical_impact_score,
          s.novelty_score,
          s.source_authority_score,
          s.community_bonus,
          s.news_impact_score,
          s.radar_status,
          s.is_breakout,
          s.seo_indexable,
          src.name as primary_source_name,
          (select count(*)::int from public.news_mentions m where m.news_story_id = s.id) as mention_count,
          (
            select m.hn_points from public.news_metrics m
            where m.news_story_id = s.id
            order by m.snapshot_hour desc nulls last, m.captured_at desc
            limit 1
          ) as hn_points,
          (
            select m.hn_comments from public.news_metrics m
            where m.news_story_id = s.id
            order by m.snapshot_hour desc nulls last, m.captured_at desc
            limit 1
          ) as hn_comments
        from public.news_stories s
        left join public.news_categories c on c.slug = s.category
        left join public.news_sources src on src.id = s.primary_source_id
        where s.news_impact_score >= ${NEWS_LISTING_FLOOR}
          and s.radar_status <> 'ignore'
          and s.published_at >= now() - make_interval(days => ${NEWS_LISTING_DAYS})
          and (${category}::text is null or s.category = ${category})
          and (${topId}::uuid is null or s.id <> ${topId}::uuid)
        order by s.published_at desc, s.news_impact_score desc
        limit ${query.pageSize}
        offset ${offset}
      `;
      const countRows = await sql`
        select count(*)::int as n
        from public.news_stories s
        where s.news_impact_score >= ${NEWS_LISTING_FLOOR}
          and s.radar_status <> 'ignore'
          and s.published_at >= now() - make_interval(days => ${NEWS_LISTING_DAYS})
          and (${category}::text is null or s.category = ${category})
          and (${topId}::uuid is null or s.id <> ${topId}::uuid)
      `;

      return {
        topStory,
        mustKnow,
        breakout,
        latest: (latestRows as unknown as StoryRow[]).map(mapCard),
        latestTotal: Number(countRows[0]?.n ?? 0),
      };
    }, empty);
  },
);

export const getNewsBySlug = cache(async (slug: string): Promise<NewsStoryDetail | null> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        s.id,
        s.slug,
        s.original_title,
        s.display_title,
        s.primary_url,
        s.category,
        c.label_en as category_label_en,
        c.label_es as category_label_es,
        s.published_at,
        s.summary_es,
        s.summary_en,
        s.why_it_matters_es,
        s.why_it_matters_en,
        s.key_facts,
        s.affected_areas,
        s.developer_relevance_score,
        s.technical_impact_score,
        s.novelty_score,
        s.source_authority_score,
        s.community_bonus,
        s.news_impact_score,
        s.radar_status,
        s.is_breakout,
        s.seo_indexable,
        src.name as primary_source_name,
        (select count(*)::int from public.news_mentions m where m.news_story_id = s.id) as mention_count,
        (
          select m.hn_points from public.news_metrics m
          where m.news_story_id = s.id
          order by m.snapshot_hour desc nulls last, m.captured_at desc
          limit 1
        ) as hn_points,
        (
          select m.hn_comments from public.news_metrics m
          where m.news_story_id = s.id
          order by m.snapshot_hour desc nulls last, m.captured_at desc
          limit 1
        ) as hn_comments
      from public.news_stories s
      left join public.news_categories c on c.slug = s.category
      left join public.news_sources src on src.id = s.primary_source_id
      where s.slug = ${slug}
        and s.news_impact_score >= ${NEWS_LISTING_FLOOR}
        and s.radar_status <> 'ignore'
      limit 1
    `;
    const row = rows[0] as unknown as StoryRow | undefined;
    if (!row) return null;

    const mentions = await sql`
      select
        m.id,
        m.title,
        m.url,
        m.source_role,
        m.is_primary,
        m.published_at,
        src.name as source_name,
        src.authority_tier
      from public.news_mentions m
      join public.news_sources src on src.id = m.source_id
      where m.news_story_id = ${row.id}
      order by
        case m.source_role
          when 'PRIMARY' then 0
          when 'DISCOVERY' then 1
          when 'ANALYSIS' then 2
          else 3
        end,
        m.discovered_at desc nulls last
    `;

    const related = await sql`
      select
        e.item_id,
        e.confidence,
        e.evidence,
        i.name,
        i.slug,
        i.type
      from public.news_story_entities e
      join public.radar_items i on i.id = e.item_id
      where e.news_story_id = ${row.id}
        and e.confidence >= 0.8
      order by e.confidence desc
      limit 8
    `;

    const card = mapCard(row);
    return {
      ...card,
      keyFacts: row.key_facts ?? null,
      affectedAreas: row.affected_areas ?? null,
      developerRelevance:
        row.developer_relevance_score != null ? Number(row.developer_relevance_score) : null,
      technicalImpact:
        row.technical_impact_score != null ? Number(row.technical_impact_score) : null,
      novelty: row.novelty_score != null ? Number(row.novelty_score) : null,
      sourceAuthority:
        row.source_authority_score != null ? Number(row.source_authority_score) : null,
      communityBonus: row.community_bonus != null ? Number(row.community_bonus) : null,
      mentions: mentions.map(
        (m): NewsMentionRow => ({
          id: String(m.id),
          title: (m.title as string) ?? null,
          url: String(m.url),
          sourceRole: String(m.source_role),
          isPrimary: Boolean(m.is_primary),
          publishedAt: (m.published_at as string) ?? null,
          sourceName: String(m.source_name),
          authorityTier: String(m.authority_tier),
        }),
      ),
      related: related.map(
        (r): NewsRelatedEntity => ({
          itemId: String(r.item_id),
          name: String(r.name),
          slug: (r.slug as string) ?? null,
          type: String(r.type),
          confidence: Number(r.confidence),
          evidence: (r.evidence as string) ?? null,
        }),
      ),
    };
  }, null);
});

export const getIndexableNewsSitemapRows = cache(
  async (): Promise<Array<{ slug: string; updatedAt: string | null }>> => {
    return withDbTimeout(async () => {
      const sql = getSql();
      const rows = await sql`
        select slug, coalesce(updated_at, published_at) as updated_at
        from public.news_stories
        where seo_indexable = true
        order by published_at desc
        limit 500
      `;
      return rows.map((r) => ({
        slug: String(r.slug),
        updatedAt: r.updated_at ? String(r.updated_at) : null,
      }));
    }, [] as Array<{ slug: string; updatedAt: string | null }>);
  },
);

export type RssNewsRow = {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
};

export const getRssNews = cache(async (limit = 40): Promise<RssNewsRow[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql`
      select
        slug,
        coalesce(display_title, original_title, slug) as title,
        coalesce(summary_es, summary_en, why_it_matters_es, why_it_matters_en, '') as summary,
        coalesce(published_at, updated_at, created_at) as published_at
      from public.news_stories
      where seo_indexable = true
      order by published_at desc nulls last
      limit ${limit}
    `;
    return rows.map((row) => ({
      slug: String(row.slug),
      title: String(row.title),
      summary: String(row.summary),
      publishedAt: new Date(row.published_at).toISOString(),
    }));
  }, [] as RssNewsRow[]);
});

export { NEWS_PAGE_SIZE };
