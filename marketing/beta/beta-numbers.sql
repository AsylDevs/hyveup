-- hyve up: beta scorecard, one row per week (read-only).
-- Paste into Supabase -> SQL Editor -> Run. Changes nothing.
-- Weeks are Monday to Sunday in German time, from the week of `start_day` to the running week.
-- Team accounts (table `admins`) are left out, so the owner's own tests don't count.
--
-- Columns:
--   woche              Monday–Sunday of the week
--   konten_neu         new personal accounts (people, not companies)
--   konten_gesamt      personal accounts up to the end of the week
--   aktiv              people who saved an event or claimed a voucher in the week (north-star metric)
--   wiederkehrend      of them, people who had already been active in an earlier week
--   gemerkt            events saved in the week
--   voucher            vouchers claimed in the week (beta target: 50 in total)
--   aufrufe            event pages opened in the week (all visitors, counted per event and day)
--   events             real events (not sample data) taking place in the week (target ~20/week)
--   veranstalter_aktiv organizers with at least one real event in the week (supply metric)
--   unternehmen_ok     verified company accounts up to the end of the week (target: 20)
--   warteliste         confirmed waitlist entries up to the end of the week
with params as (select date '2027-01-04' as start_day),
team as (
  select u.id
  from auth.users u
  join public.admins a on a.email = lower(u.email)
),
weeks as (
  select w::date as from_day,
         (w + interval '6 days')::date as to_day,
         w at time zone 'Europe/Berlin' as from_ts,
         (w + interval '7 days') at time zone 'Europe/Berlin' as to_ts
  from params p,
       generate_series(
         date_trunc('week', p.start_day::timestamp),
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
  select distinct a.user_id,
         date_trunc('week', a.at at time zone 'Europe/Berlin')::date as week
  from activity a
  where a.user_id not in (select id from team)
),
first_week as (
  select user_id, min(week) as week from active_weeks group by user_id
)
select
  to_char(w.from_day, 'DD.MM.') || '–' || to_char(w.to_day, 'DD.MM.YYYY') as woche,
  (select count(*) from public.profiles p
    where p.account_type = 'user' and p.id not in (select id from team)
      and p.created_at >= w.from_ts and p.created_at < w.to_ts)                     as konten_neu,
  (select count(*) from public.profiles p
    where p.account_type = 'user' and p.id not in (select id from team)
      and p.created_at < w.to_ts)                                                    as konten_gesamt,
  (select count(*) from active_weeks a where a.week = w.from_day)                    as aktiv,
  (select count(*) from active_weeks a join first_week f using (user_id)
    where a.week = w.from_day and f.week < w.from_day)                               as wiederkehrend,
  (select count(*) from public.likes l
    where l.user_id not in (select id from team)
      and l.created_at >= w.from_ts and l.created_at < w.to_ts)                      as gemerkt,
  (select count(*) from public.voucher_claims c
    where c.user_id not in (select id from team)
      and c.claimed_at >= w.from_ts and c.claimed_at < w.to_ts)                      as voucher,
  (select coalesce(sum(v.views), 0) from public.event_views v
    where v.day between w.from_day and w.to_day)                                     as aufrufe,
  (select count(*) from public.events e
    where e.created_by is not null and e.created_by not in (select id from team)
      and e.starts_on between w.from_day and w.to_day)                               as events,
  (select count(distinct e.organizer_id) from public.events e
    where e.created_by is not null and e.created_by not in (select id from team)
      and e.organizer_id is not null
      and e.starts_on between w.from_day and w.to_day)                               as veranstalter_aktiv,
  (select count(*) from public.organizers o
    where o.owner_id is not null and o.verification_status = 'verified'
      and o.created_at < w.to_ts)                                                    as unternehmen_ok,
  (select count(*) from public.waitlist wl
    where wl.confirmed_at is not null and wl.confirmed_at < w.to_ts)                 as warteliste
from weeks w
order by w.from_day;
