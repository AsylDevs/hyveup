-- "Verwaltung" → "Partner": the Monday numbers mail per partner (outreach kit, onboarding.md §I)
-- without the SQL editor. One row per company account (not the rejected ones, not the live
-- check's throwaway companies) for one Monday-to-Sunday week in German time: events that week,
-- views of its event pages, new saves and vouchers that week and the week before (for the
-- "two weeks of zeros" rule), and the all-time totals the organizer sees on its own profile.
-- Counts only; the team gets the contact details it already sees under "Unternehmen".
--
-- p_weeks_back: 0 = the running week, 1 = last week (the Monday mail), up to 52.

create function public.admin_partner_numbers(p_weeks_back integer default 1)
returns table (
  organizer_id uuid,
  name text,
  contact_name text,
  email text,
  phone text,
  verification_status public.verification_status,
  week_from date,
  week_to date,
  events_week integer,
  views_week integer,
  saves_week integer,
  vouchers_week integer,
  saves_prev_week integer,
  vouchers_prev_week integer,
  saves_total integer,
  vouchers_total integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_from_local timestamp;
  v_from timestamptz;
  v_to timestamptz;
  v_prev timestamptz;
  v_from_day date;
  v_to_day date;
begin
  perform public.require_admin();
  if p_weeks_back is null or p_weeks_back < 0 or p_weeks_back > 52 then
    raise exception 'weeks_back must be between 0 and 52' using errcode = '22023';
  end if;
  v_from_local := date_trunc('week', now() at time zone 'Europe/Berlin') - make_interval(weeks => p_weeks_back);
  v_from := v_from_local at time zone 'Europe/Berlin';
  v_to := (v_from_local + interval '7 days') at time zone 'Europe/Berlin';
  v_prev := (v_from_local - interval '7 days') at time zone 'Europe/Berlin';
  v_from_day := v_from_local::date;
  v_to_day := (v_from_local + interval '6 days')::date;

  return query
  select
    o.id,
    o.name,
    -- Company sign-ups store the organization's name as the first name: then there is no contact.
    nullif(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), o.name),
    coalesce(nullif(o.email, ''), u.email)::text,
    o.phone,
    o.verification_status,
    v_from_day,
    v_to_day,
    (select count(*)::integer from public.events e
      where e.organizer_id = o.id and e.starts_on between v_from_day and v_to_day),
    (select coalesce(sum(v.views), 0)::integer from public.event_views v
      join public.events e on e.id = v.event_id
      where e.organizer_id = o.id and v.day between v_from_day and v_to_day),
    (select count(*)::integer from public.likes l join public.events e on e.id = l.event_id
      where e.organizer_id = o.id and l.created_at >= v_from and l.created_at < v_to),
    (select count(*)::integer from public.voucher_claims c join public.events e on e.id = c.event_id
      where e.organizer_id = o.id and c.claimed_at >= v_from and c.claimed_at < v_to),
    (select count(*)::integer from public.likes l join public.events e on e.id = l.event_id
      where e.organizer_id = o.id and l.created_at >= v_prev and l.created_at < v_from),
    (select count(*)::integer from public.voucher_claims c join public.events e on e.id = c.event_id
      where e.organizer_id = o.id and c.claimed_at >= v_prev and c.claimed_at < v_from),
    (select count(*)::integer from public.likes l join public.events e on e.id = l.event_id
      where e.organizer_id = o.id),
    (select count(*)::integer from public.voucher_claims c join public.events e on e.id = c.event_id
      where e.organizer_id = o.id)
  from public.organizers o
  left join public.profiles p on p.id = o.owner_id
  left join auth.users u on u.id = o.owner_id
  where o.owner_id is not null
    and o.verification_status <> 'rejected'
    and coalesce(u.email, '') not like 'live-check-%@hyveup.de'
  order by (o.verification_status = 'verified') desc, o.name
  limit 500;
end;
$$;

revoke all on function public.admin_partner_numbers(integer) from public, anon, authenticated;
grant execute on function public.admin_partner_numbers(integer) to authenticated;
