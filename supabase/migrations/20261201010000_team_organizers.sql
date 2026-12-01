-- Events for organizers without an account ("Verwaltung" → "Veranstalter"). The offer to
-- organizers is "we post your events for you" (permission only, no account for them), so the team
-- can now add such an organizer (owner_id null, team_managed) and publish events under it from its
-- own account. Only the team (is_admin()) may do so, and only under team-managed organizers: the
-- sample organizers (also without an owner) and companies' organizers stay closed.
--
-- The team member who enters an event is its creator (created_by), so the existing rules for
-- photos, deals and deleting apply unchanged; the two new policies only allow the organizer.
-- beta_weeks() now counts these events (they are real events, entered by the team) and their
-- organizers.

alter table public.organizers add column team_managed boolean not null default false;

comment on column public.organizers.team_managed is
  'Added by the hyve up team for an organizer without an account; the team publishes its events.';

-- The new column is readable like the others (select on organizers is granted per table, so the
-- existing grant covers it); it can't be written from the app (the update grant names columns).

create policy "Team creates events for its organizers" on public.events for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_admin())
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.team_managed)
  );
create policy "Team updates events for its organizers" on public.events for update to authenticated
  using (created_by = (select auth.uid()) and (select public.is_admin()))
  with check (
    created_by = (select auth.uid())
    and (select public.is_admin())
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.team_managed)
  );

-- Adds an organizer without an account, verified (the team has its permission in writing).
create function public.admin_create_organizer(
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_address text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
begin
  perform public.require_admin();
  if char_length(v_name) not between 1 and 120 then
    raise exception 'name must have 1 to 120 characters' using errcode = '22023';
  end if;
  if exists (select 1 from public.organizers o where o.team_managed and lower(o.name) = lower(v_name)) then
    raise exception 'organizer exists' using errcode = '23505';
  end if;
  insert into public.organizers (name, email, phone, address, verification_status, team_managed)
  values (
    v_name,
    nullif(lower(btrim(coalesce(p_email, ''))), ''),
    nullif(btrim(coalesce(p_phone, '')), ''),
    nullif(btrim(coalesce(p_address, '')), ''),
    'verified',
    true
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- The team's organizers, newest first, with their events (all and upcoming).
create function public.admin_team_organizers()
returns table (
  organizer_id uuid,
  name text,
  email text,
  phone text,
  address text,
  created_at timestamptz,
  events integer,
  upcoming_events integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
begin
  perform public.require_admin();
  return query
    select o.id, o.name, o.email, o.phone, o.address, o.created_at,
      (select count(*)::integer from public.events e where e.organizer_id = o.id),
      (select count(*)::integer from public.events e where e.organizer_id = o.id and e.starts_on >= v_today)
    from public.organizers o
    where o.team_managed
    order by o.created_at desc;
end;
$$;

revoke all on function public.admin_create_organizer(text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_create_organizer(text, text, text, text) to authenticated;
revoke all on function public.admin_team_organizers() from public, anon, authenticated;
grant execute on function public.admin_team_organizers() to authenticated;

-- beta_weeks(): unchanged except that events under team-managed organizers count.
create or replace function public.beta_weeks(p_weeks integer default 6)
returns table (
  week_from date,
  week_to date,
  people_new integer,
  people_total integer,
  active integer,
  returning_people integer,
  saves integer,
  vouchers integer,
  views integer,
  events integer,
  organizers_active integer,
  companies_verified integer,
  waitlist integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_weeks is null or p_weeks < 1 or p_weeks > 26 then
    raise exception 'weeks must be between 1 and 26' using errcode = '22023';
  end if;
  return query
  with team as (
    select u.id from auth.users u join public.admins a on a.email = lower(u.email)
  ),
  managed as (
    select o.id from public.organizers o where o.team_managed
  ),
  weeks as (
    select w::date as from_day,
           (w + interval '6 days')::date as to_day,
           w at time zone 'Europe/Berlin' as from_ts,
           (w + interval '7 days') at time zone 'Europe/Berlin' as to_ts
    from generate_series(
      date_trunc('week', now() at time zone 'Europe/Berlin') - make_interval(weeks => p_weeks - 1),
      date_trunc('week', now() at time zone 'Europe/Berlin'),
      interval '7 days'
    ) as w
  ),
  activity as (
    select l.user_id, l.created_at as at from public.likes l
    union all
    select c.user_id, c.claimed_at from public.voucher_claims c
  ),
  active_weeks as (
    select distinct a.user_id, date_trunc('week', a.at at time zone 'Europe/Berlin')::date as week
    from activity a
    where a.user_id not in (select id from team)
  ),
  first_week as (
    select aw.user_id, min(aw.week) as week from active_weeks aw group by aw.user_id
  )
  select
    w.from_day,
    w.to_day,
    (select count(*)::integer from public.profiles p
      where p.account_type = 'user' and p.id not in (select id from team)
        and p.created_at >= w.from_ts and p.created_at < w.to_ts),
    (select count(*)::integer from public.profiles p
      where p.account_type = 'user' and p.id not in (select id from team) and p.created_at < w.to_ts),
    (select count(*)::integer from active_weeks a where a.week = w.from_day),
    (select count(*)::integer from active_weeks a join first_week f on f.user_id = a.user_id
      where a.week = w.from_day and f.week < w.from_day),
    (select count(*)::integer from public.likes l
      where l.user_id not in (select id from team) and l.created_at >= w.from_ts and l.created_at < w.to_ts),
    (select count(*)::integer from public.voucher_claims c
      where c.user_id not in (select id from team) and c.claimed_at >= w.from_ts and c.claimed_at < w.to_ts),
    (select coalesce(sum(v.views), 0)::integer from public.event_views v where v.day between w.from_day and w.to_day),
    (select count(*)::integer from public.events e
      where e.created_by is not null
        and (e.created_by not in (select id from team) or e.organizer_id in (select id from managed))
        and e.starts_on between w.from_day and w.to_day),
    (select count(distinct e.organizer_id)::integer from public.events e
      where e.created_by is not null
        and (e.created_by not in (select id from team) or e.organizer_id in (select id from managed))
        and e.organizer_id is not null and e.starts_on between w.from_day and w.to_day),
    (select count(*)::integer from public.organizers o
      where o.owner_id is not null and o.verification_status = 'verified' and o.created_at < w.to_ts),
    (select count(*)::integer from public.waitlist wl where wl.confirmed_at is not null and wl.confirmed_at < w.to_ts)
  from weeks w
  order by w.from_day desc;
end;
$$;

revoke all on function public.beta_weeks(integer) from public, anon, authenticated;
grant execute on function public.beta_weeks(integer) to service_role;
