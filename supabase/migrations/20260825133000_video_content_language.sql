-- Video content language vs repo programming language on radar_items.language.
-- Public video lists require language IN ('en','es') (fail-closed for NULL/other).

comment on column public.radar_items.language is
  'For type=repo: programming language. For type=video: spoken/content language (ISO 639-1; public lists allow only en/es).';

-- Provisional: known ES seed channels → es until the collector rewrites with API/heuristics.
update public.radar_items
set language = 'es'
where type = 'video'
  and language is null
  and channel_id in (
    'UC8LeXCWOalN8SxlrPcG-PaQ',
    'UC4FHiPgS1KXkUMx3dxBUtPg',
    'UCxPD7bsocoAMq8Dj18kmGyQ',
    'UCX9NJ471o7Wie1DQe94RVIg',
    'UCMn28O1sQGochG94HdlthbA',
    'UCVsiHnTNORDqa9558-x9RSw',
    'UCl5-lvQyfILb-l2abPk4Ntg',
    'UCOTko-zmnQTcOxSRdg5_uOQ',
    'UCy5znSnfMsDwaLlROnZ7Qbg'
  );

-- Mark explicitly non-en/es videos as ignore (NULL language stays until re-collect fills en/es).
update public.radar_items
set video_recommendation = 'ignore'
where type = 'video'
  and coalesce(video_recommendation, 'watch') <> 'ignore'
  and language is not null
  and language not in ('en', 'es');
