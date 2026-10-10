-- hyve up: initial database schema for Supabase (region Central EU, Frankfurt).
--
-- Accounts come from Supabase Auth (auth.users). A trigger creates the profile, and for companies the
-- organizer, from the sign-up metadata. Everything is protected by row-level security: everyone may
-- read events and organizers; people only change their own data. Editorial flags, the verification
-- status and computed columns can't be written by the app.
--
-- Tested locally with PGlite (see supabase/tests/), which runs the same SQL on a Supabase stand-in.

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------------------------------

create type public.account_type as enum ('user', 'company');
create type public.verification_status as enum ('pending', 'verified', 'rejected');
create type public.event_category as enum (
  'bildung', 'business', 'familie', 'gesundheit', 'kinder', 'kultur', 'kulinarik', 'musik',
  'party', 'soziales', 'sport', 'technik', 'wirtschaft', 'outdoor', 'festival'
);
create type public.deal_type as enum ('drink', 'food', 'gift', 'ticket', 'discount', 'snack');
create type public.media_kind as enum ('image', 'video');

-- ---------------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------------

-- One profile per account, created by the sign-up trigger below.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  account_type public.account_type not null default 'user',
  first_name text not null default '' check (char_length(first_name) <= 80),
  last_name text not null default '' check (char_length(last_name) <= 80),
  username text check (username is null or char_length(username) between 2 and 30),
  birthday date,
  bio text not null default '' check (char_length(bio) <= 500),
  city text not null default '' check (char_length(city) <= 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username)) where username is not null;

-- Who publishes events: clubs, venues and other companies. Seeded editorial organizers have no owner.
create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  -- Deleting a company account deletes its organizer too.
  owner_id uuid references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 254),
  address text check (char_length(address) <= 200),
  logo_url text,
  verification_status public.verification_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- A company account has exactly one organizer.
create unique index organizers_owner_key on public.organizers (owner_id) where owner_id is not null;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references public.profiles (id) on delete cascade,
  -- Company events are published under the company's organizer; events by people have none.
  organizer_id uuid references public.organizers (id) on delete set null,
  -- Name shown for events without an organizer (the creator's first name), set by a trigger.
  host_name text not null default '',
  title text not null check (char_length(title) between 1 and 120),
  tagline text not null default '' check (char_length(tagline) <= 200),
  description text not null default '' check (char_length(description) <= 5000),
  category public.event_category not null,
  starts_on date not null,
  start_time time not null,
  -- May be earlier than start_time for events that end after midnight.
  end_time time,
  venue text not null default '' check (char_length(venue) <= 120),
  district text not null default '' check (char_length(district) <= 120),
  city text not null default '' check (char_length(city) <= 120),
  address text not null default '' check (char_length(address) <= 200),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(point, 4326) generated always as (
    extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography
  ) stored,
  -- [{ "label": "Studierende", "amount": 5 }, ...]; amounts in euros.
  prices jsonb not null default '[]'::jsonb,
  -- Cheapest price, kept up to date by a trigger; used by the price filter.
  min_price numeric(10, 2) not null default 0,
  website text check (char_length(website) <= 500),
  -- Editorial flags, set by the hyve up team only.
  is_popular boolean not null default false,
  is_event_of_the_day boolean not null default false,
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_location_idx on public.events using gist (location);
create index events_starts_on_idx on public.events (starts_on);
create index events_category_idx on public.events (category);
create index events_organizer_idx on public.events (organizer_id);
create index events_created_by_idx on public.events (created_by);

-- Images and videos of an event, in order. `url` is a public URL, a storage path, or `bundled:<name>`
-- for the sample photos that ship with the app.
create table public.event_media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  kind public.media_kind not null default 'image',
  url text not null check (char_length(url) <= 1000),
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index event_media_event_idx on public.event_media (event_id, position);

-- At most one deal (voucher) per event. The code is printed on the event page, so it is public.
create table public.deals (
  event_id uuid primary key references public.events (id) on delete cascade,
  type public.deal_type not null default 'drink',
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  code text not null check (char_length(code) between 1 and 40),
  terms text not null default '' check (char_length(terms) <= 500)
);

create table public.likes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create index likes_event_idx on public.likes (event_id);

-- A claimed voucher; one per person and deal.
create table public.voucher_claims (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid not null references public.deals (event_id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- ---------------------------------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger organizers_updated_at before update on public.organizers
  for each row execute function public.set_updated_at();
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- Creates the profile (and the organizer for companies) from the sign-up metadata:
-- account_type, first_name, last_name, username, birthday (TT.MM.JJJJ or YYYY-MM-DD), city,
-- org_name, phone, address.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_kind public.account_type := case when v_meta ->> 'account_type' = 'company' then 'company' else 'user' end;
  v_birthday_text text := nullif(trim(v_meta ->> 'birthday'), '');
  v_birthday date;
  v_org_name text := nullif(trim(v_meta ->> 'org_name'), '');
  v_username text := nullif(left(lower(trim(v_meta ->> 'username')), 30), '');
begin
  -- A bad birthday or a taken username must not block the sign-up; they can be fixed in the profile.
  begin
    if v_birthday_text ~ '^\d{1,2}\.\d{1,2}\.\d{4}$' then
      v_birthday := to_date(v_birthday_text, 'DD.MM.YYYY');
    elsif v_birthday_text ~ '^\d{4}-\d{2}-\d{2}$' then
      v_birthday := v_birthday_text::date;
    end if;
  exception when others then
    v_birthday := null;
  end;
  if v_birthday is not null and (v_birthday > current_date or v_birthday < date '1900-01-01') then
    v_birthday := null;
  end if;
  if char_length(v_username) < 2
    or exists (select 1 from public.profiles p where lower(p.username) = v_username) then
    v_username := null;
  end if;

  insert into public.profiles (id, account_type, first_name, last_name, username, birthday, city)
  values (
    new.id,
    v_kind,
    left(coalesce(case when v_kind = 'company' then v_org_name else trim(v_meta ->> 'first_name') end, ''), 80),
    left(case when v_kind = 'company' then '' else coalesce(trim(v_meta ->> 'last_name'), '') end, 80),
    v_username,
    v_birthday,
    left(coalesce(trim(v_meta ->> 'city'), ''), 80)
  );

  if v_kind = 'company' then
    insert into public.organizers (owner_id, name, phone, email, address)
    values (
      new.id,
      left(coalesce(v_org_name, 'Mein Unternehmen'), 120),
      nullif(left(trim(v_meta ->> 'phone'), 40), ''),
      new.email,
      nullif(left(trim(v_meta ->> 'address'), 200), '')
    );
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Checks the price list, keeps min_price up to date and remembers the host's name.
create function public.prepare_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_price jsonb;
begin
  if jsonb_typeof(new.prices) is distinct from 'array' or jsonb_array_length(new.prices) > 10 then
    raise exception 'prices must be a list of at most 10 entries' using errcode = '22023';
  end if;
  for v_price in select value from jsonb_array_elements(new.prices) loop
    if jsonb_typeof(v_price -> 'label') is distinct from 'string'
      or jsonb_typeof(v_price -> 'amount') is distinct from 'number'
      or char_length(v_price ->> 'label') not between 1 and 40 then
      raise exception 'each price needs a label and an amount' using errcode = '22023';
    end if;
    if (v_price ->> 'amount')::numeric not between 0 and 100000 then
      raise exception 'price amounts must be between 0 and 100000' using errcode = '22023';
    end if;
  end loop;

  new.min_price := coalesce((select min((p ->> 'amount')::numeric) from jsonb_array_elements(new.prices) p), 0);

  if tg_op = 'INSERT' and new.created_by is not null then
    select coalesce(nullif(p.first_name, ''), 'Hyver') into new.host_name
    from public.profiles p where p.id = new.created_by;
  end if;
  return new;
end;
$$;

create trigger events_prepare before insert or update on public.events
  for each row execute function public.prepare_event();

-- likes_count on events; runs as the owner because people may like events they can't edit.
create function public.count_likes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.events set likes_count = likes_count + 1 where id = new.event_id;
    return new;
  end if;
  update public.events set likes_count = greatest(likes_count - 1, 0) where id = old.event_id;
  return old;
end;
$$;

create trigger likes_count after insert or delete on public.likes
  for each row execute function public.count_likes();

-- ---------------------------------------------------------------------------------------------------
-- What the app reads: one row per event with organizer, deal and media.
-- ---------------------------------------------------------------------------------------------------

create view public.event_cards
with (security_invoker = true)
as
select
  e.id,
  e.title,
  e.tagline,
  e.description,
  e.category,
  e.starts_on,
  e.start_time,
  e.end_time,
  e.venue,
  e.district,
  e.city,
  e.address,
  e.latitude,
  e.longitude,
  e.prices,
  e.min_price,
  e.website,
  e.is_popular,
  e.is_event_of_the_day,
  e.likes_count,
  e.created_by,
  e.created_at,
  coalesce(o.id::text, 'user:' || e.created_by::text) as organizer_id,
  coalesce(o.name, e.host_name) as organizer_name,
  o.logo_url as organizer_logo_url,
  coalesce(o.verification_status = 'verified', false) as organizer_verified,
  o.phone as organizer_phone,
  o.email as organizer_email,
  o.address as organizer_address,
  case
    when d.event_id is null then null
    else jsonb_build_object('type', d.type, 'title', d.title, 'description', d.description, 'code', d.code, 'terms', d.terms)
  end as deal,
  coalesce(
    (select jsonb_agg(jsonb_build_object('kind', m.kind, 'url', m.url) order by m.position, m.created_at)
     from public.event_media m where m.event_id = e.id),
    '[]'::jsonb
  ) as media
from public.events e
left join public.organizers o on o.id = e.organizer_id
left join public.deals d on d.event_id = e.id;

-- Events inside the visible map area, with the filter sheet's filters. A null filter means "any";
-- p_price_max null means "and more".
create function public.events_in_view(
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
    and (p_categories is null or cardinality(p_categories) = 0 or c.category = any (p_categories))
    and (p_on is null or c.starts_on = p_on)
    and c.min_price >= coalesce(p_price_min, 0)
    and (p_price_max is null or c.min_price <= p_price_max)
  order by c.starts_on, c.start_time;
$$;

-- Events within a radius around a point ("in deiner Nähe"), nearest first.
create function public.events_near(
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
    and (p_categories is null or cardinality(p_categories) = 0 or c.category = any (p_categories))
    and (p_on is null or c.starts_on = p_on)
    and c.min_price >= coalesce(p_price_min, 0)
    and (p_price_max is null or c.min_price <= p_price_max)
  order by st_distance(e.location, st_setsrid(st_makepoint(p_longitude, p_latitude), 4326)::geography);
$$;

-- Claims the voucher of an event once per person and returns its code (the same claim when repeated).
create function public.claim_voucher(p_event_id uuid)
returns table (event_id uuid, code text, claimed_at timestamptz)
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.deals d where d.event_id = p_event_id) then
    raise exception 'this event has no deal' using errcode = 'P0002';
  end if;
  insert into public.voucher_claims (user_id, event_id) values (auth.uid(), p_event_id)
  on conflict do nothing;
  return query
    select c.event_id, d.code, c.claimed_at
    from public.voucher_claims c
    join public.deals d on d.event_id = c.event_id
    where c.user_id = auth.uid() and c.event_id = p_event_id;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- Row-level security and grants
-- ---------------------------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.organizers enable row level security;
alter table public.events enable row level security;
alter table public.event_media enable row level security;
alter table public.deals enable row level security;
alter table public.likes enable row level security;
alter table public.voucher_claims enable row level security;

-- Start from nothing, then grant exactly what the app needs (Supabase grants everything by default).
revoke all on public.profiles, public.organizers, public.events, public.event_media, public.deals,
  public.likes, public.voucher_claims, public.event_cards from anon, authenticated;

-- Profiles: only your own. Created by the sign-up trigger; the account type never changes.
grant select on public.profiles to authenticated;
grant update (first_name, last_name, username, birthday, bio, city, avatar_url) on public.profiles to authenticated;
create policy "Read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Organizers: public; companies edit their own contact details (not the verification status).
grant select on public.organizers to anon, authenticated;
grant update (name, phone, email, address, logo_url) on public.organizers to authenticated;
create policy "Organizers are public" on public.organizers for select to anon, authenticated
  using (true);
create policy "Companies update their organizer" on public.organizers for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Events: public; created and changed by their creator, under their own organizer only.
grant select on public.events to anon, authenticated;
grant insert (
  organizer_id, title, tagline, description, category, starts_on, start_time, end_time, venue, district,
  city, address, latitude, longitude, prices, website
) on public.events to authenticated;
grant update (
  organizer_id, title, tagline, description, category, starts_on, start_time, end_time, venue, district,
  city, address, latitude, longitude, prices, website
) on public.events to authenticated;
grant delete on public.events to authenticated;
create policy "Events are public" on public.events for select to anon, authenticated
  using (true);
create policy "Create own events" on public.events for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (organizer_id is null or exists (
      select 1 from public.organizers o where o.id = organizer_id and o.owner_id = (select auth.uid())
    ))
  );
create policy "Update own events" on public.events for update to authenticated
  using (created_by = (select auth.uid()))
  with check (
    created_by = (select auth.uid())
    and (organizer_id is null or exists (
      select 1 from public.organizers o where o.id = organizer_id and o.owner_id = (select auth.uid())
    ))
  );
create policy "Delete own events" on public.events for delete to authenticated
  using (created_by = (select auth.uid()));

-- Media and deals: public; managed by the event's creator.
grant select on public.event_media, public.deals to anon, authenticated;
grant insert, update, delete on public.event_media, public.deals to authenticated;
create policy "Media is public" on public.event_media for select to anon, authenticated using (true);
create policy "Creators manage media" on public.event_media for all to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid())));
create policy "Deals are public" on public.deals for select to anon, authenticated using (true);
create policy "Creators manage deals" on public.deals for all to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid())));

-- Likes and vouchers: your own only.
grant select, insert, delete on public.likes to authenticated;
create policy "Own likes" on public.likes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert on public.voucher_claims to authenticated;
create policy "Read own vouchers" on public.voucher_claims for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Claim vouchers" on public.voucher_claims for insert to authenticated
  with check (user_id = (select auth.uid()));

-- The reading view and functions.
grant select on public.event_cards to anon, authenticated;
-- Supabase grants every new function to anon and authenticated, so revoke from them explicitly.
revoke execute on function public.events_in_view, public.events_near, public.claim_voucher
  from public, anon, authenticated;
grant execute on function public.events_in_view, public.events_near to anon, authenticated;
grant execute on function public.claim_voucher to authenticated;
-- Trigger functions are not meant to be called directly.
revoke execute on function public.handle_new_user, public.prepare_event, public.count_likes, public.set_updated_at
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------
-- Storage: public buckets; people upload into a folder named after their account id.
-- Public buckets serve files by URL without these policies; the policies cover the storage API
-- (upload, list, replace, delete, which also needs read access to the object).
-- ---------------------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('event-media', 'event-media', true), ('avatars', 'avatars', true), ('logos', 'logos', true)
on conflict (id) do nothing;

create policy "Read own uploads" on storage.objects for select to authenticated
  using (bucket_id in ('event-media', 'avatars', 'logos') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Upload into own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('event-media', 'avatars', 'logos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Change own uploads" on storage.objects for update to authenticated
  using (bucket_id in ('event-media', 'avatars', 'logos') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('event-media', 'avatars', 'logos') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own uploads" on storage.objects for delete to authenticated
  using (bucket_id in ('event-media', 'avatars', 'logos') and (storage.foldername(name))[1] = (select auth.uid())::text);
