-- "Verwaltung": the hyve up team works through new companies and reports in the app (Profil →
-- Verwaltung) instead of the Supabase Table Editor, and sees the week's numbers there.
--
-- Who belongs to the team is decided by the confirmed e-mail address of the signed-in account
-- (table admins, closed to everyone but the service role). Every admin_* function checks
-- is_admin() first and refuses everyone else with 42501, so the functions can be granted to
-- signed-in people without opening anything.

create table public.admins (
  email text primary key check (email = lower(btrim(email)) and length(email) between 3 and 254),
  created_at timestamptz not null default now()
);

comment on table public.admins is
  'E-mail addresses of the hyve up team. An account with one of them (confirmed) sees "Verwaltung" in Profil.';

alter table public.admins enable row level security;
revoke all on table public.admins from public, anon, authenticated;
grant all on table public.admins to service_role;

-- The owner and the designer (the two report recipients). More: insert a row in the SQL editor.
insert into public.admins (email) values ('asylbekbug@gmail.com'), ('nisa.cekmeci@gmail.com')
on conflict do nothing;

-- True when the signed-in account's confirmed e-mail address is in admins.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;

-- Raises 42501 unless the signed-in account is an admin.
create function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- The numbers the live check prints, for the "Zahlen" box (counts only).
create function public.admin_numbers()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
  v_week timestamptz := now() - interval '7 days';
begin
  perform public.require_admin();
  return jsonb_build_object(
    'people', (select count(*) from public.profiles p where p.account_type = 'user'),
    'people_week', (select count(*) from public.profiles p where p.account_type = 'user' and p.created_at >= v_week),
    'companies', (select count(*) from public.profiles p where p.account_type = 'company'),
    'companies_pending', (select count(*) from public.organizers o where o.owner_id is not null and o.verification_status = 'pending'),
    'events_upcoming', (select count(*) from public.events e where e.created_by is not null and e.starts_on >= v_today),
    'saves_week', (select count(*) from public.likes l where l.created_at >= v_week),
    'vouchers_week', (select count(*) from public.voucher_claims c where c.claimed_at >= v_week),
    'views_week', (select coalesce(sum(v.views), 0) from public.event_views v where v.day > v_today - 7),
    'waitlist', (select count(*) from public.waitlist w where w.confirmed_at is not null),
    'reports_open', (select count(*) from public.reports r where r.status = 'open'),
    'errors_day', (select count(*) from public.client_errors c where c.created_at >= now() - interval '1 day')
  );
end;
$$;

-- Company accounts (newest first, waiting ones first) with contact details and event counts.
create function public.admin_companies()
returns table (
  organizer_id uuid,
  name text,
  contact_name text,
  email text,
  phone text,
  address text,
  verification_status public.verification_status,
  created_at timestamptz,
  events integer,
  upcoming_events integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
begin
  perform public.require_admin();
  return query
  select
    o.id,
    o.name,
    -- Company sign-ups store the organization's name as the first name: then there is no contact.
    nullif(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), o.name),
    coalesce(nullif(o.email, ''), u.email)::text,
    o.phone,
    o.address,
    o.verification_status,
    o.created_at,
    (select count(*)::integer from public.events e where e.organizer_id = o.id),
    (select count(*)::integer from public.events e where e.organizer_id = o.id and e.starts_on >= v_today)
  from public.organizers o
  left join public.profiles p on p.id = o.owner_id
  left join auth.users u on u.id = o.owner_id
  -- The live check's throwaway companies (deleted again by it) are left out.
  where o.owner_id is not null and coalesce(u.email, '') not like 'live-check-%@hyveup.de'
  order by (o.verification_status = 'pending') desc, o.created_at desc
  limit 500;
end;
$$;

-- Sets an organizer's verification (the purple check). P0002 when it doesn't exist.
create function public.admin_set_verification(p_organizer uuid, p_status public.verification_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_status is null then
    raise exception 'missing status' using errcode = '22023';
  end if;
  update public.organizers set verification_status = p_status where id = p_organizer;
  if not found then
    raise exception 'organizer not found' using errcode = 'P0002';
  end if;
end;
$$;

-- Reports with the reported thing's name and the reporter (to answer them). p_open: only open ones
-- (oldest first, as they are due), otherwise the last 50 decided ones (newest first).
create function public.admin_reports(p_open boolean default true)
returns table (
  id uuid,
  target_type text,
  target_id text,
  target_name text,
  reason text,
  details text,
  status text,
  reporter_name text,
  reporter_email text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select
    r.id,
    r.target_type,
    r.target_id,
    coalesce(
      case
        when r.target_type = 'event' then (select e.title from public.events e where e.id::text = r.target_id)
        when r.target_id like 'user:%' then (
          select nullif(btrim(tp.first_name || ' ' || tp.last_name), '') from public.profiles tp where 'user:' || tp.id::text = r.target_id
        )
        else (select o.name from public.organizers o where o.id::text = r.target_id)
      end,
      '(gelöscht)'
    ),
    r.reason,
    r.details,
    r.status,
    nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
    u.email::text,
    r.created_at,
    r.updated_at
  from public.reports r
  left join public.profiles p on p.id = r.reporter_id
  left join auth.users u on u.id = r.reporter_id
  where (r.status = 'open') = coalesce(p_open, true)
  order by
    case when coalesce(p_open, true) then extract(epoch from r.created_at) else -extract(epoch from r.updated_at) end
  limit case when coalesce(p_open, true) then 500 else 50 end;
end;
$$;

-- Decides a report: 'resolved' (content removed or changed), 'rejected' (stays) or back to 'open'.
create function public.admin_set_report_status(p_report uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_status is null or p_status not in ('open', 'resolved', 'rejected') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  -- Reopening fails with 23505 when the same person has reported the same thing again meanwhile
  -- (one open report per person and target); the newer report is then the open one.
  update public.reports set status = p_status, updated_at = now() where id = p_report;
  if not found then
    raise exception 'report not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.require_admin() from public, anon, authenticated;
revoke all on function public.admin_numbers() from public, anon, authenticated;
revoke all on function public.admin_companies() from public, anon, authenticated;
revoke all on function public.admin_set_verification(uuid, public.verification_status) from public, anon, authenticated;
revoke all on function public.admin_reports(boolean) from public, anon, authenticated;
revoke all on function public.admin_set_report_status(uuid, text) from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_numbers() to authenticated;
grant execute on function public.admin_companies() to authenticated;
grant execute on function public.admin_set_verification(uuid, public.verification_status) to authenticated;
grant execute on function public.admin_reports(boolean) to authenticated;
grant execute on function public.admin_set_report_status(uuid, text) to authenticated;
