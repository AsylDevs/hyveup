-- Events that are over leave the map, and the sample events never look old.
--
-- 1. event_ends_at(): when an event is over, in München time: its end time (the next day when the
--    end is before the start, e.g. 22:00–04:00), or the end of its day without an end time. Same
--    rule as the app (src/lib/upcoming.ts).
-- 2. events_in_view() and events_near() (map and "in deiner Nähe") leave out ended events. The
--    event_cards view keeps them, so an event page still opens by link and an organizer's own list
--    still shows its past events; the app's list query skips them itself.
-- 3. move_sample_events(): the sample events from seed.sql (created_by is null; January 2025 in the
--    design) move forward together so the earliest is today, keeping the days between them. Runs
--    once now and every hour through pg_cron (a no-op once they are current), until real partner
--    events exist and the sample events are removed.

create function public.event_ends_at(p_starts_on date, p_start_time time, p_end_time time)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (
    case
      when p_end_time is null then p_starts_on + 1 + time '00:00'
      when p_end_time < p_start_time then p_starts_on + 1 + p_end_time
      else p_starts_on + p_end_time
    end
  ) at time zone 'Europe/Berlin';
$$;

comment on function public.event_ends_at(date, time, time) is
  'When an event is over (München time): the end time, the next day for an end before the start, or midnight without an end.';

revoke all on function public.event_ends_at(date, time, time) from public;
grant execute on function public.event_ends_at(date, time, time) to anon, authenticated;

create or replace function public.events_in_view(
  p_south double precision,
  p_west double precision,
  p_north double precision,
  p_east double precision,
  p_categories public.event_category[] default null,
  p_on date default null,
  p_price_min numeric default 0,
  p_price_max numeric default null
)
returns setof public.event_cards
language sql
stable
set search_path = public, extensions
as $$
  select c.*
  from public.event_cards c
  join public.events e on e.id = c.id
  -- The box test uses the spatial index; the latitude/longitude test makes the edges exact.
  where e.location && st_makeenvelope(p_west, p_south, p_east, p_north, 4326)::geography
    and e.latitude between p_south and p_north
    and e.longitude between p_west and p_east
    -- An event can only still be on if it started at most a day ago (index on starts_on).
    and e.starts_on >= (now() at time zone 'Europe/Berlin')::date - 1
    and public.event_ends_at(e.starts_on, e.start_time, e.end_time) > now()
    and (p_categories is null or cardinality(p_categories) = 0 or c.category = any (p_categories))
    and (p_on is null or c.starts_on = p_on)
    and c.min_price >= coalesce(p_price_min, 0)
    and (p_price_max is null or c.min_price <= p_price_max)
  order by c.starts_on, c.start_time;
$$;

create or replace function public.events_near(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_m double precision default 10000,
  p_categories public.event_category[] default null,
  p_on date default null,
  p_price_min numeric default 0,
  p_price_max numeric default null
)
returns setof public.event_cards
language sql
stable
set search_path = public, extensions
as $$
  select c.*
  from public.event_cards c
  join public.events e on e.id = c.id
  where st_dwithin(e.location, st_setsrid(st_makepoint(p_longitude, p_latitude), 4326)::geography, p_radius_m)
    and e.starts_on >= (now() at time zone 'Europe/Berlin')::date - 1
    and public.event_ends_at(e.starts_on, e.start_time, e.end_time) > now()
    and (p_categories is null or cardinality(p_categories) = 0 or c.category = any (p_categories))
    and (p_on is null or c.starts_on = p_on)
    and c.min_price >= coalesce(p_price_min, 0)
    and (p_price_max is null or c.min_price <= p_price_max)
  order by st_distance(e.location, st_setsrid(st_makepoint(p_longitude, p_latitude), 4326)::geography);
$$;

-- Moves the sample events forward so the earliest is on p_today; returns the number of days moved
-- (0 when they are already current or there are none). Never moves them back.
create function public.move_sample_events(p_today date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shift integer;
begin
  select coalesce(p_today, (now() at time zone 'Europe/Berlin')::date) - min(e.starts_on)
  into v_shift
  from public.events e
  where e.created_by is null;

  if v_shift is null or v_shift <= 0 then
    return 0;
  end if;

  update public.events set starts_on = starts_on + v_shift where created_by is null;
  return v_shift;
end;
$$;

comment on function public.move_sample_events(date) is
  'Moves the seed events (created_by is null) forward so the earliest is today; run hourly by pg_cron.';

revoke all on function public.move_sample_events(date) from public, anon, authenticated;

select public.move_sample_events();

-- Hourly job on the live project. pg_cron exists on Supabase but not in the PGlite tests; if it
-- can't be set up, the migration still applies (the sample events then move with the next one).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron with schema pg_catalog;
      perform cron.schedule('move-sample-events', '7 * * * *', 'select public.move_sample_events()');
    exception when others then
      raise notice 'pg_cron job not set up: %', sqlerrm;
    end;
  end if;
end;
$$;
