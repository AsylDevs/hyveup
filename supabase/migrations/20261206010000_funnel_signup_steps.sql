-- The funnel splits the sign-up into its parts. In the first beta week 4 visits started a sign-up
-- and 1 finished it, and the funnel couldn't say where the other 3 stopped: at the personal or
-- company details, at e-mail and password, or at the e-mail code (which would mean the code mail
-- doesn't arrive). Two steps in between:
--   signup_details    the personal or company details were filled in ("Daten eingegeben")
--   signup_code_sent  e-mail and password were accepted and the code was sent ("Code angefordert")
-- Same rules as before (src/lib/funnel.ts, 20261130010000_app_steps.sql): once per visit, no user
-- id, the team not counted. Only the list of allowed steps changes.

alter table public.app_steps drop constraint app_steps_step_check;
alter table public.app_steps add constraint app_steps_step_check check (step in (
  'app_open', 'onboarding_done', 'event_open', 'event_save',
  'signup_start', 'signup_details', 'signup_code_sent', 'signup_done',
  'voucher_claim', 'event_create'
));

create or replace function public.track_app_step(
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
    'signup_start', 'signup_details', 'signup_code_sent', 'signup_done',
    'voucher_claim', 'event_create'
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

revoke execute on function public.track_app_step(text, uuid, text) from public, anon, authenticated;
grant execute on function public.track_app_step(text, uuid, text) to anon, authenticated;

create or replace function public.admin_funnel(p_days integer default 7)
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
    'signup_start', 'signup_details', 'signup_code_sent', 'signup_done',
    'voucher_claim', 'event_create'
  ]) with ordinality as s(step, position)
  left join public.app_steps a on a.step = s.step and a.created_at >= v_since
  group by s.step, s.position
  order by s.position;
end;
$$;

revoke execute on function public.admin_funnel(integer) from public, anon, authenticated;
grant execute on function public.admin_funnel(integer) to authenticated;
