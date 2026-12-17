-- add_partner_events(): events of organizers who said yes, added in one go from a list the runs
-- read on the organizers' own websites (scripts/partner-events/). Same result as typing them in
-- Verwaltung → Veranstalter: a verified, team-managed organizer, events created by a team member
-- (so they are not "Beispiel" events and the whole team can edit or delete them).
--
-- It only inserts. An event already there (same id, or the same organizer, day and start time) and an
-- organizer already there stay untouched. An organizer that has its own company account is skipped:
-- it enters its events itself. Without a confirmed team account nothing is added.
--
-- Only migrations and the service role may call it.

create function public.add_partner_events(p_events jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_member uuid;
  v_event jsonb;
  v_organizer uuid;
  v_id uuid;
  v_added integer := 0;
begin
  select u.id into v_member
  from auth.users u
  join public.admins a on a.email = lower(u.email)
  join public.profiles p on p.id = u.id
  where u.email_confirmed_at is not null
  order by u.created_at, u.id
  limit 1;
  if v_member is null then
    raise notice 'add_partner_events: no confirmed team account, nothing added';
    return 0;
  end if;

  for v_event in select value from jsonb_array_elements(p_events) loop
    continue when exists (
      select 1 from public.organizers o
      where o.owner_id is not null and not o.team_managed
        and lower(o.email) = lower(v_event ->> 'organizer_email')
    );

    select o.id into v_organizer
    from public.organizers o
    where o.team_managed
      and (lower(o.name) = lower(v_event ->> 'organizer') or lower(o.email) = lower(v_event ->> 'organizer_email'))
    order by o.created_at, o.id
    limit 1;
    if v_organizer is null then
      insert into public.organizers (name, email, address, verification_status, team_managed)
      values (v_event ->> 'organizer', lower(v_event ->> 'organizer_email'), v_event ->> 'organizer_address', 'verified', true)
      returning id into v_organizer;
    end if;

    v_id := (v_event ->> 'id')::uuid;
    continue when exists (
      select 1 from public.events e
      where e.id = v_id
        or (e.organizer_id = v_organizer
          and e.starts_on = (v_event ->> 'starts_on')::date
          and e.start_time = (v_event ->> 'start_time')::time)
    );

    insert into public.events (
      id, created_by, organizer_id, title, tagline, description, category, starts_on, start_time, end_time,
      venue, district, city, address, latitude, longitude, prices, website
    ) values (
      v_id, v_member, v_organizer, v_event ->> 'title', v_event ->> 'tagline', v_event ->> 'description',
      (v_event ->> 'category')::public.event_category, (v_event ->> 'starts_on')::date,
      (v_event ->> 'start_time')::time, (v_event ->> 'end_time')::time,
      v_event ->> 'venue', v_event ->> 'district', v_event ->> 'city', v_event ->> 'address',
      (v_event ->> 'latitude')::double precision, (v_event ->> 'longitude')::double precision,
      v_event -> 'prices', v_event ->> 'website'
    );
    insert into public.event_media (event_id, url, position) values (v_id, v_event ->> 'cover', 0);
    v_added := v_added + 1;
  end loop;
  raise notice 'add_partner_events: % of % added', v_added, jsonb_array_length(p_events);
  return v_added;
end;
$$;

revoke all on function public.add_partner_events(jsonb) from public, anon, authenticated;
grant execute on function public.add_partner_events(jsonb) to service_role;
