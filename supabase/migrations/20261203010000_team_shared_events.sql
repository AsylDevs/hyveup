-- Events for organizers without an account, step 2b: every team member may change, copy and
-- delete the events the team entered for its organizers (Verwaltung → Veranstalter), not only the
-- one who entered them. Before, a second team member (the owner and Nisa both post) saw no pencil
-- on Sing Circle's evening and could not fix a wrong time.
--
-- Only events under team-managed organizers are shared; a team member's private events, the
-- sample events and companies' events stay with their creator. `created_by` stays the person who
-- entered the event (the column can't be updated from the app).
--
-- Uploaded files: a new cover or feed item goes into the editing member's own folder (the existing
-- upload policy); the old file, in the first member's folder, may already be deleted by the team
-- ("Team deletes event media", 20261128100000), and copying it for "Event kopieren" needs only
-- read access ("Team sees event media").

-- Change: replaces the policy of 20261201010000, which allowed only the creator.
drop policy "Team updates events for its organizers" on public.events;
create policy "Team updates events for its organizers" on public.events for update to authenticated
  using (
    (select public.is_admin())
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.team_managed)
  )
  with check (
    (select public.is_admin())
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.team_managed)
  );

create policy "Team deletes events for its organizers" on public.events for delete to authenticated
  using (
    (select public.is_admin())
    and exists (select 1 from public.organizers o where o.id = organizer_id and o.team_managed)
  );

-- Photos, videos and the deal of these events.
create policy "Team manages media of its organizers' events" on public.event_media for all to authenticated
  using (
    (select public.is_admin())
    and exists (
      select 1 from public.events e join public.organizers o on o.id = e.organizer_id
      where e.id = event_id and o.team_managed
    )
  )
  with check (
    (select public.is_admin())
    and exists (
      select 1 from public.events e join public.organizers o on o.id = e.organizer_id
      where e.id = event_id and o.team_managed
    )
  );
create policy "Team manages deals of its organizers' events" on public.deals for all to authenticated
  using (
    (select public.is_admin())
    and exists (
      select 1 from public.events e join public.organizers o on o.id = e.organizer_id
      where e.id = event_id and o.team_managed
    )
  )
  with check (
    (select public.is_admin())
    and exists (
      select 1 from public.events e join public.organizers o on o.id = e.organizer_id
      where e.id = event_id and o.team_managed
    )
  );

-- The voucher code: also for the team on these events ("Event bearbeiten" shows and keeps it).
create or replace function public.deal_code(p_event_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.code
  from public.deals d
  join public.events e on e.id = d.event_id
  where d.event_id = p_event_id
    and (select auth.uid()) is not null
    and (
      e.created_by = (select auth.uid())
      or exists (
        select 1 from public.voucher_claims c
        where c.event_id = d.event_id and c.user_id = (select auth.uid())
      )
      or (
        public.is_admin()
        and exists (select 1 from public.organizers o where o.id = e.organizer_id and o.team_managed)
      )
    );
$$;

revoke execute on function public.deal_code(uuid) from public, anon, authenticated;
grant execute on function public.deal_code(uuid) to anon, authenticated;

-- The app needs to know which events are the team's to show the pencil: one more column at the
-- end of event_cards (create or replace keeps the grants; the map and list functions return
-- `c.*` and pick it up).
create or replace view public.event_cards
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
    else jsonb_strip_nulls(jsonb_build_object(
      'type', d.type, 'title', d.title, 'description', d.description,
      'code', public.deal_code(e.id), 'terms', d.terms
    ))
  end as deal,
  coalesce(
    (select jsonb_agg(jsonb_build_object('kind', m.kind, 'url', m.url, 'position', m.position) order by m.position, m.created_at)
     from public.event_media m where m.event_id = e.id),
    '[]'::jsonb
  ) as media,
  coalesce(o.team_managed, false) as organizer_team_managed
from public.events e
left join public.organizers o on o.id = e.organizer_id
left join public.deals d on d.event_id = e.id;
