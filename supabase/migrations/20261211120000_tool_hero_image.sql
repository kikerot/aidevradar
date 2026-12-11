alter table public.radar_items
  add column if not exists hero_image_url text;

comment on column public.radar_items.hero_image_url is
  'Imagen de cabecera de la ficha (ruta local en /public o URL absoluta). Se extrae de la web oficial.';
