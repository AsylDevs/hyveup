-- An event without a stated price is not a free event.
--
-- Partner events taken from an organizer's website often name no price (prices = '[]'), and
-- min_price is 0 for them as it is for free events. The map functions therefore returned them for
-- "0 € to 5 €". Now a price filter leaves them out; without one they show as before. The app does
-- the same in src/lib/filters.ts. Signatures, grants and stored events don't change.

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
    and ((coalesce(p_price_min, 0) <= 0 and p_price_max is null) or c.prices <> '[]'::jsonb)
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
    and ((coalesce(p_price_min, 0) <= 0 and p_price_max is null) or c.prices <> '[]'::jsonb)
  order by st_distance(e.location, st_setsrid(st_makepoint(p_longitude, p_latitude), 4326)::geography);
$$;
