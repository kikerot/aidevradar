alter table public.radar_items
  add column if not exists forks integer,
  add column if not exists language text;

comment on column public.radar_items.forks is
  'Forks actuales del repositorio (GitHub forks_count).';
comment on column public.radar_items.language is
  'Lenguaje principal detectado por GitHub.';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'radar_items_url_unique'
      and conrelid = 'public.radar_items'::regclass
  ) then
    alter table public.radar_items
      add constraint radar_items_url_unique unique (url);
  end if;
end $$;
