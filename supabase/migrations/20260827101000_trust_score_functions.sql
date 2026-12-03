-- Phase 0 trust: readiness, confidence, authoritative score (mirrors lib/radar/trust/*)

create or replace function public.radar_score_readiness(
  p_type text,
  p_trend numeric,
  p_value numeric,
  p_hype numeric,
  p_impact numeric,
  p_relevance numeric,
  p_adoption numeric,
  p_updates numeric,
  p_price_value numeric,
  p_analysis text default 'pending'
) returns text
language sql
immutable
as $$
  select case
    when coalesce(p_analysis, 'pending') = 'failed' then 'unavailable'
    when p_type = 'tool' then
      case
        when p_value is not null and p_adoption is not null
          and p_updates is not null and p_price_value is not null then 'ready'
        when p_value is not null or p_adoption is not null then 'preliminary'
        else 'unavailable'
      end
    when p_type = 'video' then
      case
        when p_impact is not null and p_relevance is not null then 'ready'
        when p_impact is not null or p_relevance is not null then 'preliminary'
        else 'unavailable'
      end
    when p_type in ('repo', 'mcp', 'llm', 'skill') then
      case
        when p_trend is not null and p_value is not null and p_hype is not null then 'ready'
        when p_trend is not null or p_value is not null then 'preliminary'
        else 'unavailable'
      end
    else
      case when p_trend is not null then 'preliminary' else 'unavailable' end
  end;
$$;

create or replace function public.radar_data_confidence(
  p_type text,
  p_readiness text,
  p_analysis text,
  p_verification text
) returns text
language sql
immutable
as $$
  select case
    when p_readiness = 'unavailable' then 'incomplete'
    when coalesce(p_analysis, 'pending') = 'pending' then 'low'
    when p_type = 'tool' and p_readiness = 'ready'
      and p_verification in ('VERIFIED', 'RECENTLY_VERIFIED') then 'high'
    when p_type = 'tool' and p_readiness = 'ready' then 'medium'
    when p_type = 'tool' and p_readiness = 'preliminary' then 'low'
    when p_type = 'video' and p_readiness = 'ready' then 'high'
    when p_type = 'video' and p_readiness = 'preliminary' then 'medium'
    when p_readiness = 'ready' then 'high'
    when p_readiness = 'preliminary' then 'medium'
    else 'incomplete'
  end;
$$;

create or replace function public.radar_authoritative_score(
  p_readiness text,
  p_radar_score numeric
) returns numeric
language sql
immutable
as $$
  select case
    when p_readiness = 'ready' and p_radar_score is not null then p_radar_score
    else null
  end;
$$;

comment on function public.radar_score_readiness is
  'Trust Phase 0: required dimensions present before authoritative score display.';
comment on function public.radar_data_confidence is
  'Trust Phase 0: high/medium/low/incomplete from readiness + verification.';
comment on function public.radar_authoritative_score is
  'Trust Phase 0: null when score not ready — legacy radar_score retained for sort.';

grant execute on function public.radar_score_readiness(
  text, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric, text
) to anon, authenticated, service_role;
grant execute on function public.radar_data_confidence(text, text, text, text)
  to anon, authenticated, service_role;
grant execute on function public.radar_authoritative_score(text, numeric)
  to anon, authenticated, service_role;
