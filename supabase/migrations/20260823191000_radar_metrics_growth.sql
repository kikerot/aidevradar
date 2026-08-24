drop view if exists public.radar_metrics_daily_delta;

alter table public.radar_metrics
  add column if not exists forks integer;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'radar_metrics'
      and column_name = 'date'
  ) then
    alter table public.radar_metrics rename column date to metric_date;
  end if;
end $$;

alter table public.radar_metrics
  alter column metric_date set default current_date;

comment on table public.radar_metrics is
  'Snapshot diario por ítem. Una fila por (item_id, metric_date).';
comment on column public.radar_metrics.metric_date is
  'Fecha de la fotografía diaria (Europe/Madrid en n8n).';
comment on column public.radar_metrics.forks is
  'Forks en esa fecha.';

update public.radar_metrics as m
set forks = i.forks
from public.radar_items as i
where i.id = m.item_id
  and m.forks is null;

create or replace view public.radar_growth as
select
  m.item_id,
  i.name,
  m.metric_date,
  m.stars,
  m.forks,
  lag(m.stars) over (
    partition by m.item_id
    order by m.metric_date
  ) as previous_stars,
  m.stars - lag(m.stars) over (
    partition by m.item_id
    order by m.metric_date
  ) as stars_gained,
  round(
    (
      (
        m.stars - lag(m.stars) over (
          partition by m.item_id
          order by m.metric_date
        )
      )::numeric
      / nullif(
        lag(m.stars) over (
          partition by m.item_id
          order by m.metric_date
        ),
        0
      )
    ) * 100,
    2
  ) as growth_percentage
from public.radar_metrics as m
left join public.radar_items as i
  on i.id = m.item_id;

comment on view public.radar_growth is
  'Crecimiento día a día con lag(): stars_gained y growth_percentage.';

grant select on table public.radar_growth to service_role;
