-- Where people drop off: a small, anonymous funnel for the quiet beta, without a third-party
-- analytics service (no PostHog account, no new processor in the Datenschutz, no cookie banner:
-- nothing is stored on the device). The app sends a few fixed steps (src/lib/funnel.ts): the app
-- was opened, onboarding finished, an event page opened, an event saved, sign-up started and
-- finished, a voucher claimed, an event created. Each step counts once per visit.
--
-- What is stored: the step, the platform, whether someone was signed in, and a random visit id
-- that the app makes at each start and keeps only in memory (it is gone when the app closes), so
-- the steps of one visit can be counted together. Never who: no user id, no IP, no device id, no
-- event id. The team's own accounts are not counted. Only track_app_step() writes; the team reads
-- the counts through admin_funnel() (Verwaltung → Zahlen). Rows go after 180 days, and at most
-- 20,000 are written a day, so the table stays small even if someone floods it.

create table public.app_steps (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visit uuid not null,
  step text not null check (step in (
    'app_open', 'onboarding_done', 'event_open', 'event_save',
    'signup_start', 'signup_done', 'voucher_claim', 'event_create'
  )),
  platform text not null check (platform in ('web', 'ios', 'android')),
  signed_in boolean not null default false,
  unique (visit, step)
);

comment on table public.app_steps is
  'Anonymous funnel steps from the app (random visit id per app start, no user id). Written only through track_app_step(); kept 180 days.';

create index app_steps_created_at_idx on public.app_steps (created_at);

alter table public.app_steps enable row level security;

-- Supabase grants every new table to anon and authenticated, so revoke and grant explicitly.
revoke all on table public.app_steps from public, anon, authenticated;
grant all on table public.app_steps to service_role;

-- Saves one step of a visit. Silent on purpose (counting must never cause an error): unknown
-- steps, a missing visit id, the team's accounts, repeats within a visit and anything beyond
-- 20,000 rows a day are dropped. Also removes rows older than 180 days.
create function public.track_app_step(
  p_step text,
  p_visit uuid,
  p_platform text default 'web'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_visit is null or p_step is null or p_step not in (
    'app_open', 'onboarding_done', 'event_open', 'event_save',
    'signup_start', 'signup_done', 'voucher_claim', 'event_create'
  ) then
    return;
  end if;
  if (select auth.uid()) is not null and public.is_admin() then
    return;
  end if;

  delete from public.app_steps where created_at < now() - interval '180 days';

  if (select count(*) from public.app_steps where created_at > now() - interval '24 hours') >= 20000 then
    return;
  end if;

  insert into public.app_steps (visit, step, platform, signed_in)
  values (
    p_visit,
    p_step,
    case when p_platform in ('web', 'ios', 'android') then p_platform else 'web' end,
    (select auth.uid()) is not null
  )
  on conflict (visit, step) do nothing;
end;
$$;

comment on function public.track_app_step(text, uuid, text) is
  'Counts one anonymous funnel step of a visit (once per visit, rate-limited, silent).';

revoke execute on function public.track_app_step(text, uuid, text) from public, anon, authenticated;
grant execute on function public.track_app_step(text, uuid, text) to anon, authenticated;

-- The funnel for the team: per step, how many visits reached it in the last p_days days (1–90),
-- and how many of those were on the web. Every step is listed, also with 0, in funnel order.
create function public.admin_funnel(p_days integer default 7)
returns table (step text, visits bigint, web bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 7), 1), 90));
begin
  perform public.require_admin();
  return query
  select s.step, count(a.id), count(a.id) filter (where a.platform = 'web')
  from unnest(array[
    'app_open', 'onboarding_done', 'event_open', 'event_save',
    'signup_start', 'signup_done', 'voucher_claim', 'event_create'
  ]) with ordinality as s(step, position)
  left join public.app_steps a on a.step = s.step and a.created_at >= v_since
  group by s.step, s.position
  order by s.position;
end;
$$;

comment on function public.admin_funnel(integer) is
  'Funnel counts (visits per step) for the team; refuses everyone else with 42501.';

revoke execute on function public.admin_funnel(integer) from public, anon, authenticated;
grant execute on function public.admin_funnel(integer) to authenticated;
