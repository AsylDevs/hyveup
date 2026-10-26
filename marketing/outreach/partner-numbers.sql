-- hyve up: weekly numbers per partner (read-only).
-- Paste into Supabase -> SQL Editor -> Run. Changes nothing.
-- One row per organizer: events live in the week, new saves and vouchers claimed in the week, and
-- the all-time totals (the same totals the organizer sees on its own profile in the app).
-- The week is the last full Monday-to-Sunday week in German time; change `weeks_back` to 0 for the
-- running week, or 2 for the week before last.
with params as (select 1 as weeks_back),
week as (
  select (date_trunc('week', (now() at time zone 'Europe/Berlin')) - make_interval(weeks => weeks_back)) as from_local
  from params
),
bounds as (
  select from_local at time zone 'Europe/Berlin' as from_ts,
         (from_local + interval '7 days') at time zone 'Europe/Berlin' as to_ts,
         from_local::date as from_day,
         (from_local + interval '6 days')::date as to_day
  from week
)
select
  o.name                                                                       as organizer,
  o.email                                                                      as contact,
  to_char(b.from_day, 'DD.MM.') || '–' || to_char(b.to_day, 'DD.MM.YYYY')      as woche,
  count(distinct e.id) filter (where e.starts_on between b.from_day and b.to_day) as events_in_der_woche,
  count(distinct (l.user_id, l.event_id)) filter (where l.created_at >= b.from_ts and l.created_at < b.to_ts) as gemerkt_neu,
  count(distinct (v.user_id, v.event_id)) filter (where v.claimed_at >= b.from_ts and v.claimed_at < b.to_ts) as voucher_neu,
  count(distinct (l.user_id, l.event_id))                                      as gemerkt_gesamt,
  count(distinct (v.user_id, v.event_id))                                      as voucher_gesamt
from public.organizers o
cross join bounds b
left join public.events e on e.organizer_id = o.id
left join public.likes l on l.event_id = e.id
left join public.voucher_claims v on v.event_id = e.id
group by o.id, o.name, o.email, b.from_day, b.to_day
order by voucher_neu desc, gemerkt_neu desc, o.name;
