-- Ensure daily edition can store videos + tools JSON (prod may predate these migrations).
alter table public.radar_daily
  add column if not exists videos jsonb;

alter table public.radar_daily
  add column if not exists tools jsonb;

comment on column public.radar_daily.videos is
  'Hasta 3 vídeos de la edición diaria (Breakout / Best Explanation / extra).';

comment on column public.radar_daily.tools is
  'Hasta 5 tools de la edición diaria (señales / precio / watch).';
