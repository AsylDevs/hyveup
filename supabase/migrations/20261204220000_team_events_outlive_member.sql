-- Events for organizers without an account: they outlive the team member who entered them.
--
-- Until now the team's organizer events belonged to the member who entered them (created_by), and
-- created_by cascades on delete: "Konto löschen" on that member's account deleted Sing Circle's
-- evening and its photos for everybody. Now:
--
-- * prepare_account_deletion() runs first in the app. It returns the uploaded files of those
--   events (so the app leaves them in place while it empties the leaving member's folders) and
--   refuses with 55000 when nobody else on the team could take the events over, before any file
--   is touched.
-- * delete_my_account() hands those events to another team member (the longest-standing one with
--   a confirmed address in admins) before deleting the account. Their files stay where they are;
--   the team may delete event media in every folder ("Team deletes event media"), so they can
--   still be replaced and removed later.
--
-- Everything else about deleting an account is unchanged.

-- The team member who takes over a leaving member's organizer events; null when there is none.
-- Internal helper: not callable from the app.
create function public.team_successor(p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  join public.admins a on a.email = lower(u.email)
  join public.profiles p on p.id = u.id
  where u.email_confirmed_at is not null and u.id <> p_user
  order by u.created_at, u.id
  limit 1;
$$;

revoke execute on function public.team_successor(uuid) from public, anon, authenticated;

-- True when the person entered events for organizers without an account.
create function public.has_team_organizer_events(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.events e
    join public.organizers o on o.id = e.organizer_id
    where e.created_by = p_user and o.team_managed
  );
$$;

revoke execute on function public.has_team_organizer_events(uuid) from public, anon, authenticated;

-- The files the app must keep when it empties the signed-in person's upload folders.
create function public.prepare_account_deletion()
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
  join public.organizers o on o.id = e.organizer_id
  where e.created_by = v_user and o.team_managed;
end;
$$;

revoke execute on function public.prepare_account_deletion() from public, anon, authenticated;
grant execute on function public.prepare_account_deletion() to authenticated;

-- Same as 20261012010000, plus the hand-over.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_next uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.has_team_organizer_events(v_user) then
    v_next := public.team_successor(v_user);
    if v_next is null then
      raise exception 'last team member with organizer events' using errcode = '55000';
    end if;
    update public.events e
    set created_by = v_next
    where e.created_by = v_user
      and exists (select 1 from public.organizers o where o.id = e.organizer_id and o.team_managed);
  end if;
  delete from auth.users where id = v_user;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
