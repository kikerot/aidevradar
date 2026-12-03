-- Curated frontier model pages are the only LLM detail pages we want indexed.
-- Broad model catalogs are thin; these 21 pages have editorial notes in the app.

update public.radar_items
set
  developer_value_score = greatest(coalesce(developer_value_score, 0), 75),
  seo_indexable = true,
  seo_title = replace(name, ' (batch)', '') || ': precio, contexto y análisis',
  seo_description = replace(name, ' (batch)', '') || ': ' ||
    coalesce(price_input::text, '—') || '$/M input, ' ||
    case
      when context_length is null then 'contexto no disponible'
      when context_length >= 1000000 then round(context_length / 1000000.0, 1)::text || 'M de contexto'
      else round(context_length / 1000.0)::text || 'K de contexto'
    end ||
    '. Ficha, capacidades y comparativa para developers.',
  content_updated_at = coalesce(content_updated_at, now())
where type = 'llm'
  and slug in (
    'openai-gpt-6-2-astra-pro-20261117',
    'openai-gpt-6-2-astra-20261117',
    'openai-gpt-6-2-sol-pro-20261117',
    'openai-gpt-6-2-sol-20261117',
    'anthropic-claude-opus-5-5-20260921',
    'anthropic-claude-opus-5-20260723',
    'anthropic-claude-fable-5-2-20261109',
    'anthropic-claude-fable-5-1-20260831',
    'google-gemini-4-neon-20261118',
    'google-gemini-4-hydrogen-20261112',
    'google-gemini-4-carbon-20261110',
    'google-gemini-4-argon-20261013',
    'x-ai-grok-4-7-20260916',
    'x-ai-grok-4-6-20260810',
    'deepseek-deepseek-v4-pro-20260813',
    'deepseek-deepseek-v4-pro-20260423',
    'deepseek-deepseek-v4-1-flash-20261017',
    'deepseek-deepseek-v4-1-flash-20260910',
    'meta-muse-wonder-20261012',
    'meta-muse-ember-20261109',
    'moonshotai-kimi-k3-1-pro-20261023'
  );
