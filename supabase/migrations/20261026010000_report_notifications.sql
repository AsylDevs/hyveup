-- Reports reach the owner by e-mail (App Store guideline 1.2 and Google Play expect a reaction to a
-- report within about 24 hours).
--
-- After "Melden" the app asks the Edge Function "report-notify" to send what is new. The function
-- (service-role key) takes the reports nobody was told about yet with claim_report_notifications(),
-- mails each to the owner and gives back the ones it couldn't send with
-- release_report_notifications(), so the next report sends them too. Whoever calls the function,
-- each report is mailed only once, and report_content() already limits reports to 20 a day each.

alter table public.reports add column notified_at timestamptz;

comment on column public.reports.notified_at is
  'When the owner was told about the report by e-mail (Edge Function "report-notify"); null = not yet.';

create index reports_not_notified_idx on public.reports (created_at) where notified_at is null;

-- Marks up to p_limit open, not yet mailed reports as mailed and returns them with what the e-mail
-- needs: the reported thing's name and the reporter's name and e-mail address (to answer them).
create function public.claim_report_notifications(p_limit integer default 20)
returns table (
  id uuid,
  target_type text,
  target_id text,
  target_name text,
  reason text,
  details text,
  reporter_name text,
  reporter_email text,
  created_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  with picked as (
    select r.id
    from public.reports r
    where r.notified_at is null and r.status = 'open'
    order by r.created_at
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    for update skip locked
  ),
  marked as (
    update public.reports r
    set notified_at = now()
    from picked
    where r.id = picked.id
    returning r.*
  )
  select
    m.id,
    m.target_type,
    m.target_id,
    coalesce(
      case
        when m.target_type = 'event' then (select e.title from public.events e where e.id::text = m.target_id)
        when m.target_id like 'user:%' then (
          select nullif(btrim(p.first_name || ' ' || p.last_name), '') from public.profiles p where 'user:' || p.id::text = m.target_id
        )
        else (select o.name from public.organizers o where o.id::text = m.target_id)
      end,
      '(gelöscht)'
    ),
    m.reason,
    m.details,
    nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
    u.email::text,
    m.created_at
  from marked m
  left join public.profiles p on p.id = m.reporter_id
  left join auth.users u on u.id = m.reporter_id
  order by m.created_at;
$$;

-- Gives back reports whose e-mail could not be sent, so the next call sends them.
create function public.release_report_notifications(p_ids uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.reports set notified_at = null where id = any (coalesce(p_ids, '{}'));
$$;

revoke all on function public.claim_report_notifications(integer) from public, anon, authenticated;
revoke all on function public.release_report_notifications(uuid[]) from public, anon, authenticated;
grant execute on function public.claim_report_notifications(integer) to service_role;
grant execute on function public.release_report_notifications(uuid[]) to service_role;
