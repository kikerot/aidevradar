-- Spanish AI/dev YouTube channels added to the monitored set.
-- The collector reads these rows from public.youtube_channels; seeds are idempotent.

insert into public.youtube_channels (channel_id, handle, name, language, priority, notes)
values
  ('UCeHLJ4KCTC9GT5afsl9DY7A', 'Jorge_Marfil', 'Jorge Marfil', 'es', 100, 'IA, hardware y programación'),
  ('UCCJlFHWLtyoILfWLjtlyc7Q', 'jorgemarfil_ia', 'Marfil Lab', 'es', 110, 'Canal técnico de Jorge Marfil'),
  ('UCwYlw2jpIeEC7l9bH9BQMZQ', 'EugeOller', 'Euge Oller', 'es', 120, 'IA y negocios')
on conflict (channel_id) do update
  set handle = excluded.handle,
      name = excluded.name,
      language = excluded.language,
      notes = excluded.notes,
      updated_at = now();
