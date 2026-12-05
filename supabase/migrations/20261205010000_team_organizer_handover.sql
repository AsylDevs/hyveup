-- Events for organizers without an account, step 2c: hand an organizer over to its own company
-- account. The team posts for organizers that only gave their permission (Verwaltung →
-- Veranstalter). When such an organizer later signs up as a company, it had an empty organizer
-- page of its own next to the team's one with all its events. Now the team hands the team
-- organizer over to the company account (Verwaltung shows a matching account by its confirmed
-- e-mail address; the team decides, nothing happens automatically):
--
-- * The team organizer keeps its id (shared links, reports, blocks) and becomes the company's:
--   owner = the company, no longer team-managed, verified (the team knows the organizer). Name,
--   e-mail, phone, address and logo come from the company's own sign-up where it has them.
-- * The company's events move under it, and the empty organizer from the sign-up is removed;
--   reports and blocks of that one move along.
-- * The team's events for it now belong to the company (created_by), with photos and deals, so the
--   company changes, copies and deletes them like its own; the team no longer can.
--
-- Photos the team uploaded stay in the team members' folders. Two follow-ups so they keep working:
-- the company may read the files of its own events (needed to copy an event), and
-- prepare_account_deletion() keeps a member's files that belong to someone else's event when that
-- member deletes the account.

-- A company account with this confirmed e-mail address (login), as (user id, organizer id).
-- Internal helper: not callable from the app.
create function public.company_account_by_email(p_email text)
returns table (user_id uuid, organizer_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, o.id
  from auth.users u
  join public.profiles p on p.id = u.id and p.account_type = 'company'
  join public.organizers o on o.owner_id = u.id
  where lower(u.email) = lower(btrim(coalesce(p_email, '')))
    and u.email_confirmed_at is not null
    and u.email not like 'live-check-%@hyveup.de'
  limit 1;
$$;

revoke execute on function public.company_account_by_email(text) from public, anon, authenticated;

-- Hands the team organizer over to the company account with this confirmed e-mail address.
-- Returns the organizer's id (unchanged). 42501: not the team or not a team organizer;
-- P0002: no such company account.
create function public.admin_hand_over_organizer(p_organizer uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team public.organizers;
  v_own public.organizers;
  v_user uuid;
  v_own_id uuid;
begin
  perform public.require_admin();
  select * into v_team from public.organizers o where o.id = p_organizer and o.team_managed for update;
  if not found then
    raise exception 'not a team organizer' using errcode = '42501';
  end if;
  select a.user_id, a.organizer_id into v_user, v_own_id from public.company_account_by_email(p_email) a;
  if v_user is null then
    raise exception 'no company account with this confirmed e-mail' using errcode = 'P0002';
  end if;
  select * into v_own from public.organizers o where o.id = v_own_id for update;

  -- The company's own events and what people did with its sign-up organizer move along.
  update public.events set organizer_id = v_team.id where organizer_id = v_own.id;
  update public.reports set target_id = v_team.id::text
    where target_type = 'organizer' and target_id = v_own.id::text;
  -- (An update, not an insert: the 1000-rows limit is an insert trigger.)
  update public.hidden_content h set target_id = v_team.id::text
    where h.target_type = 'organizer' and h.target_id = v_own.id::text
      and not exists (
        select 1 from public.hidden_content x
        where x.user_id = h.user_id and x.target_type = 'organizer' and x.target_id = v_team.id::text
      );
  delete from public.hidden_content where target_type = 'organizer' and target_id = v_own.id::text;
  delete from public.organizers where id = v_own.id;

  -- The team's events for it become the company's own.
  update public.events set created_by = v_user where organizer_id = v_team.id;

  update public.organizers set
    owner_id = v_user,
    team_managed = false,
    verification_status = 'verified',
    name = coalesce(nullif(btrim(v_own.name), ''), v_team.name),
    email = coalesce(lower(v_own.email), v_team.email),
    phone = coalesce(v_own.phone, v_team.phone),
    address = coalesce(v_own.address, v_team.address),
    logo_url = coalesce(v_own.logo_url, v_team.logo_url)
  where id = v_team.id;
  return v_team.id;
end;
$$;

revoke all on function public.admin_hand_over_organizer(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_hand_over_organizer(uuid, text) to authenticated;

-- The list in Verwaltung → Veranstalter names a company account that signed up with the
-- organizer's e-mail address (confirmed), so the team sees when to hand it over. The result
-- gains three columns, so the function is dropped and created again (same rules as before).
drop function public.admin_team_organizers();
create function public.admin_team_organizers()
returns table (
  organizer_id uuid,
  name text,
  email text,
  phone text,
  address text,
  logo_url text,
  created_at timestamptz,
  events integer,
  upcoming_events integer,
  account_organizer_id uuid,
  account_name text,
  account_email text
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
    select o.id, o.name, o.email, o.phone, o.address, o.logo_url, o.created_at,
      (select count(*)::integer from public.events e where e.organizer_id = o.id),
      (select count(*)::integer from public.events e where e.organizer_id = o.id and e.starts_on >= v_today),
      m.id, m.name, m.login
    from public.organizers o
    left join lateral (
      select co.id, co.name, lower(u.email) as login
      from public.company_account_by_email(o.email) a
      join public.organizers co on co.id = a.organizer_id
      join auth.users u on u.id = a.user_id
    ) m on o.email is not null
    where o.team_managed
    order by o.created_at desc;
end;
$$;

revoke all on function public.admin_team_organizers() from public, anon, authenticated;
grant execute on function public.admin_team_organizers() to authenticated;

-- A creator may read the uploaded files of their own events wherever they lie, so a company can
-- copy ("Als neues Event kopieren") an event whose photos the team uploaded.
create policy "Creators see their events' media" on storage.objects for select to authenticated
  using (
    bucket_id = 'event-media'
    and exists (
      select 1 from public.event_media m join public.events e on e.id = m.event_id
      where m.url = objects.name and e.created_by = (select auth.uid())
    )
  );

-- Same as 20261204220000, and it also keeps the member's files that belong to someone else's event
-- (a team event handed over to its organizer's company account).
create or replace function public.prepare_account_deletion()
returns setof text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.has_team_organizer_events(v_user) and public.team_successor(v_user) is null then
    raise exception 'last team member with organizer events' using errcode = '55000';
  end if;
  return query
  select m.url
  from public.event_media m
  join public.events e on e.id = m.event_id
  left join public.organizers o on o.id = e.organizer_id
  where (e.created_by = v_user and coalesce(o.team_managed, false))
     or (e.created_by is distinct from v_user and m.url like v_user::text || '/%');
end;
$$;

revoke execute on function public.prepare_account_deletion() from public, anon, authenticated;
grant execute on function public.prepare_account_deletion() to authenticated;
