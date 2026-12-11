alter table public.radar_items
  add column if not exists hero_color text;

comment on column public.radar_items.hero_color is
  'Color de fondo (hex) calculado a partir de la imagen de cabecera para completar el ancho de pantalla.';
