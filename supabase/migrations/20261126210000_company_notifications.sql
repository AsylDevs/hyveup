-- New company accounts reach the owner by e-mail. A company that signs up waits as "pending"
-- until the owner checks and verifies it (marketing/outreach/onboarding.md), but nothing told the
-- owner that someone had signed up, so a partner could wait for days.
--
-- After a company's sign-up the app asks the Edge Function "report-notify" (which also mails the
-- reports) to send what is new. The function takes the pending companies nobody was told about
-- with claim_company_notifications(), mails each to the owner and gives back the ones it couldn't
-- send with release_company_notifications(). Each company is mailed once, whoever calls. The live
-- check's throwaway companies (live-check-…@hyveup.de) are never mailed.

create table public.company_notifications (
  organizer_id uuid primary key references public.organizers (id) on delete cascade,
  notified_at timestamptz not null default now()
);

comment on table public.company_notifications is
  'Which pending companies the owner was told about by e-mail (Edge Function "report-notify").';

alter table public.company_notifications enable row level security;

-- Supabase grants every new table to anon and authenticated, so revoke and grant explicitly.
revoke all on table public.company_notifications from public, anon, authenticated;
grant all on table public.company_notifications to service_role;

-- Marks up to p_limit pending companies as mailed and returns what the e-mail needs.
create function public.claim_company_notifications(p_limit integer default 20)
returns table (
  organizer_id uuid,
  name text,
  phone text,
  address text,
  email text,
  contact_name text,
  created_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  with picked as (
    select o.id
    from public.organizers o
    join auth.users u on u.id = o.owner_id
    where o.owner_id is not null
      and o.verification_status = 'pending'
      and u.email not like 'live-check-%@hyveup.de'
      and not exists (select 1 from public.company_notifications n where n.organizer_id = o.id)
    order by o.created_at
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    for update of o skip locked
  ),
  marked as (
    insert into public.company_notifications (organizer_id)
    select id from picked
    on conflict do nothing
    returning company_notifications.organizer_id
  )
  select
    o.id,
    o.name,
    o.phone,
    o.address,
    coalesce(nullif(o.email, ''), u.email::text),
    nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
    o.created_at
  from marked m
  join public.organizers o on o.id = m.organizer_id
  left join public.profiles p on p.id = o.owner_id
  left join auth.users u on u.id = o.owner_id
  order by o.created_at;
$$;

-- Gives back companies whose e-mail could not be sent, so the next call sends them.
create function public.release_company_notifications(p_ids uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.company_notifications where organizer_id = any (coalesce(p_ids, '{}'));
$$;

revoke all on function public.claim_company_notifications(integer) from public, anon, authenticated;
revoke all on function public.release_company_notifications(uuid[]) from public, anon, authenticated;
grant execute on function public.claim_company_notifications(integer) to service_role;
grant execute on function public.release_company_notifications(uuid[]) to service_role;
