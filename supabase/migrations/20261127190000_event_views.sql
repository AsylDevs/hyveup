-- Views for organizers: how often each own event's page was opened, besides saves and vouchers
-- (the outreach kit promises "views, saved, vouchers claimed"; until now there were no views).
--
-- What is stored: per event and day one number. Never who: no user id, no IP (the database never
-- sees one), no device id. The app counts an event page once per app start and never the
-- organizer's own views. Only record_event_view() writes; organizers read the sums through
-- my_event_stats(). A flood is capped at 5000 views per event and day.
--
-- my_event_stats() gets two columns, so it is dropped and created again (nothing depends on it).

create table public.event_views (
  event_id uuid not null references public.events (id) on delete cascade,
  day date not null default (now() at time zone 'Europe/Berlin')::date,
  views integer not null default 0 check (views >= 0),
  primary key (event_id, day)
);

comment on table public.event_views is
  'How often an event page was opened, per day (counts only, no user id). Written only through record_event_view().';

alter table public.event_views enable row level security;

-- Supabase grants every new table to anon and authenticated, so revoke and grant explicitly.
revoke all on table public.event_views from public, anon, authenticated;
grant all on table public.event_views to service_role;

-- Counts one view. Silent on purpose: unknown events, the organizer's own views and views beyond
-- 5000 per event and day are ignored.
create function public.record_event_view(p_event uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if p_event is null then
    return;
  end if;
  if not exists (
    select 1 from public.events e
    where e.id = p_event
      and (v_uid is null or (
        e.created_by is distinct from v_uid
        and (e.organizer_id is null
          or e.organizer_id not in (select o.id from public.organizers o where o.owner_id = v_uid))
      ))
  ) then
    return;
  end if;

  insert into public.event_views as v (event_id, day, views)
  values (p_event, (now() at time zone 'Europe/Berlin')::date, 1)
  on conflict (event_id, day) do update
    set views = v.views + 1
    where v.views < 5000;
end;
$$;

revoke execute on function public.record_event_view(uuid) from public, anon, authenticated;
grant execute on function public.record_event_view(uuid) to anon, authenticated;

drop function public.my_event_stats();

create function public.my_event_stats()
returns table (
  event_id uuid,
  saves integer,
  vouchers integer,
  saves_week integer,
  vouchers_week integer,
  views integer,
  views_week integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    e.likes_count,
    (select count(*)::integer from public.voucher_claims c where c.event_id = e.id),
    (select count(*)::integer from public.likes l where l.event_id = e.id and l.created_at > now() - interval '7 days'),
    (select count(*)::integer from public.voucher_claims c where c.event_id = e.id and c.claimed_at > now() - interval '7 days'),
    (select coalesce(sum(v.views), 0)::integer from public.event_views v where v.event_id = e.id),
    (select coalesce(sum(v.views), 0)::integer from public.event_views v
      where v.event_id = e.id and v.day > (now() at time zone 'Europe/Berlin')::date - 7)
  from public.events e
  where (select auth.uid()) is not null
    and (
      e.created_by = (select auth.uid())
      or e.organizer_id in (select o.id from public.organizers o where o.owner_id = (select auth.uid()))
    )
  order by e.starts_on, e.start_time;
$$;

revoke execute on function public.my_event_stats() from public, anon, authenticated;
grant execute on function public.my_event_stats() to authenticated;
