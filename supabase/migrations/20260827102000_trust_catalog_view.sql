-- Phase 0 trust: expose score_readiness, data_confidence, authoritative_radar_score on radar_catalog

drop view if exists public.radar_catalog cascade;

create or replace view public.radar_catalog as
select
  ri.id,
  ri.name,
  ri.type,
  ri.source,
  ri.url,
  ri.slug,
  ri.seo_title,
  ri.seo_description,
  ri.seo_indexable,
  ri.content_updated_at,
  ri.description,
  ri.ai_summary,
  ri.why_it_matters,
  ri.main_use_cases,
  ri.stars,
  ri.forks,
  ri.installs,
  ri.language,
  ri.provider,
  ri.context_length,
  ri.price_input,
  ri.price_output,
  ri.is_free,
  ri.supports_tools,
  ri.supports_reasoning,
  ri.supports_structured_outputs,
  ri.recommendation,
  ri.category,
  ri.first_seen,
  ri.external_id,
  ri.canonical_slug,
  ri.install_url,
  ri.version,
  ri.is_remote,
  rs.trend_score,
  rs.developer_value_score,
  rs.hype_risk,
  rs.radar_score,
  rs.radar_priority,
  rt.stars_gained,
  rt.growth_percentage as stars_growth_percentage,
  sg.installs_gained,
  sg.growth_percentage as installs_growth_percentage,
  lt.weekly_rank,
  lt.price_input_per_million,
  lt.price_output_per_million,
  ri.video_id,
  ri.channel_id,
  ri.channel_name,
  ri.thumbnail_url,
  ri.duration_seconds,
  ri.views,
  ri.likes,
  ri.comments,
  ri.views_per_hour,
  ri.channel_baseline_views,
  ri.channel_relative_performance,
  ri.youtube_impact_score,
  ri.developer_relevance_score,
  ri.video_format,
  ri.published_at,
  ri.is_breakout,
  ri.best_explanation,
  ri.video_recommendation,
  ri.engagement_rate,
  ri.views_gained,
  ri.growth_velocity,
  ri.acceleration,
  ri.short_description,
  ri.pricing_url,
  ri.docs_url,
  ri.changelog_url,
  ri.github_url,
  ri.official_domain,
  ri.pricing_labels,
  ri.free_available,
  ri.free_type,
  ri.free_plan_name,
  ri.free_limit_value,
  ri.free_limit_unit,
  ri.free_limit_period,
  ri.free_limit_text,
  ri.cheapest_paid_price,
  ri.cheapest_paid_currency,
  ri.cheapest_paid_period,
  ri.self_hosted,
  ri.byok,
  ri.is_open_source,
  ri.pricing_verified_at,
  ri.publish_status,
  ri.needs_review,
  ri.analysis_status,
  ri.adoption_score,
  ri.updates_score,
  ri.price_value_score,
  ri.maturity_score,
  ri.community_score,
  ri.documentation_score,
  tv.verification_status,
  public.radar_score_readiness(
    ri.type,
    rs.trend_score,
    rs.developer_value_score,
    rs.hype_risk,
    ri.youtube_impact_score,
    ri.developer_relevance_score,
    ri.adoption_score,
    ri.updates_score,
    ri.price_value_score,
    ri.analysis_status
  ) as score_readiness,
  public.radar_data_confidence(
    ri.type,
    public.radar_score_readiness(
      ri.type,
      rs.trend_score,
      rs.developer_value_score,
      rs.hype_risk,
      ri.youtube_impact_score,
      ri.developer_relevance_score,
      ri.adoption_score,
      ri.updates_score,
      ri.price_value_score,
      ri.analysis_status
    ),
    ri.analysis_status,
    tv.verification_status
  ) as data_confidence,
  public.radar_authoritative_score(
    public.radar_score_readiness(
      ri.type,
      rs.trend_score,
      rs.developer_value_score,
      rs.hype_risk,
      ri.youtube_impact_score,
      ri.developer_relevance_score,
      ri.adoption_score,
      ri.updates_score,
      ri.price_value_score,
      ri.analysis_status
    ),
    rs.radar_score
  ) as authoritative_radar_score
from public.radar_items as ri
join public.radar_scores as rs
  on rs.id = ri.id
left join public.radar_trending as rt
  on rt.item_id = ri.id
 and ri.type = 'repo'
left join public.skill_growth as sg
  on sg.item_id = ri.id
 and sg.metric_date = (timezone('Europe/Madrid', now()))::date
 and ri.type = 'skill'
left join public.llm_trending as lt
  on lt.item_id = ri.id
 and ri.type = 'llm'
left join public.tool_verification as tv
  on tv.tool_id = ri.id
 and ri.type = 'tool';

comment on view public.radar_catalog is
  'Catálogo público con campos trust Phase 0: score_readiness, data_confidence, authoritative_radar_score.';

grant select on table public.radar_catalog to anon, authenticated, service_role;
