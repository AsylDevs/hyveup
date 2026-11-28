-- The beta scorecard (`marketing/beta/beta-numbers.sql`) without the SQL editor: one row per
-- Monday-to-Sunday week (German time), newest first, for the last p_weeks weeks up to the running
-- one. Team accounts (table admins) are left out, so the owner's own tests don't count. Counts only.
--
-- beta_weeks(): for the service role (the live check prints it as the notice "Beta weeks", so the
-- Sunday report can quote it). admin_beta_weeks(): the same for the team in Verwaltung → Zahlen.

create function public.beta_weeks(p_weeks integer default 6)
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
      where e.created_by is not null and e.created_by not in (select id from team)
        and e.starts_on between w.from_day and w.to_day),
    (select count(distinct e.organizer_id)::integer from public.events e
      where e.created_by is not null and e.created_by not in (select id from team)
        and e.organizer_id is not null and e.starts_on between w.from_day and w.to_day),
    (select count(*)::integer from public.organizers o
      where o.owner_id is not null and o.verification_status = 'verified' and o.created_at < w.to_ts),
    (select count(*)::integer from public.waitlist wl where wl.confirmed_at is not null and wl.confirmed_at < w.to_ts)
  from weeks w
  order by w.from_day desc;
end;
$$;

create function public.admin_beta_weeks(p_weeks integer default 6)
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
  perform public.require_admin();
  return query select * from public.beta_weeks(p_weeks);
end;
$$;

revoke all on function public.beta_weeks(integer) from public, anon, authenticated;
grant execute on function public.beta_weeks(integer) to service_role;
revoke all on function public.admin_beta_weeks(integer) from public, anon, authenticated;
grant execute on function public.admin_beta_weeks(integer) to authenticated;
