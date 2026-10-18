-- "Melden" on event and organizer pages (App Store guideline 1.2, Google Play's user-generated
-- content policy, Art. 16 DSA; Nutzungsbedingungen section 7).
--
-- Signed-in people report an event or an organizer with a reason and optional details through
-- report_content(). Nobody can read or change reports from the app: the owner works through them
-- in the Supabase dashboard (table "reports") and answers the reporter by e-mail.
-- Hiding a reported event and blocking an organizer happen on the device, not here.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Kept when the reporter deletes their account (the decision may still have to be documented).
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('event', 'organizer')),
  -- Event id, organizer id or 'user:<profile id>' for events without an organizer (as in event_cards).
  target_id text not null check (length(target_id) between 1 and 80),
  reason text not null check (reason in ('misleading', 'offensive', 'scam', 'illegal', 'minors', 'other')),
  details text check (details is null or length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.reports is
  'Reports from the app ("Melden"). Written only through report_content(); reviewed by the owner in the dashboard.';

create index reports_status_created_idx on public.reports (status, created_at desc);
create index reports_reporter_created_idx on public.reports (reporter_id, created_at desc);
-- One open report per person and target; reporting again updates it.
create unique index reports_open_once_idx on public.reports (reporter_id, target_type, target_id) where status = 'open';

alter table public.reports enable row level security;
-- No policies: with row-level security on, anon and authenticated see and change nothing.
revoke all on table public.reports from public, anon, authenticated;
grant all on table public.reports to service_role;

-- Reports an event or organizer as the signed-in person. Limit: 20 new reports in 24 hours.
-- Errors: 42501 not signed in, P0002 unknown target, 22023 bad reason, 54000 limit reached.
create function public.report_content(
  p_target_type text,
  p_target_id text,
  p_reason text,
  p_details text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id text := btrim(coalesce(p_target_id, ''));
  v_details text := nullif(left(btrim(coalesce(p_details, '')), 1000), '');
  v_uuid uuid;
  v_exists boolean := false;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_reason is null or p_reason not in ('misleading', 'offensive', 'scam', 'illegal', 'minors', 'other') then
    raise exception 'unknown reason' using errcode = '22023';
  end if;

  if p_target_type = 'event' then
    if v_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_uuid := v_id::uuid;
      v_exists := exists (select 1 from public.events e where e.id = v_uuid);
    end if;
  elsif p_target_type = 'organizer' then
    if v_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_uuid := v_id::uuid;
      v_exists := exists (select 1 from public.organizers o where o.id = v_uuid);
    elsif v_id ~* '^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_uuid := substr(v_id, 6)::uuid;
      v_exists := exists (select 1 from public.profiles p where p.id = v_uuid);
    end if;
  else
    raise exception 'unknown target type' using errcode = '22023';
  end if;
  if not v_exists then
    raise exception 'target not found' using errcode = 'P0002';
  end if;

  -- Reporting the same thing again while it is open updates the report.
  update public.reports r
  set reason = p_reason, details = coalesce(v_details, r.details), updated_at = now()
  where r.reporter_id = v_user and r.target_type = p_target_type and r.target_id = lower(v_id) and r.status = 'open';
  if found then
    return;
  end if;

  if (select count(*) from public.reports r where r.reporter_id = v_user and r.created_at > now() - interval '24 hours') >= 20 then
    raise exception 'report limit reached' using errcode = '54000';
  end if;

  insert into public.reports (reporter_id, target_type, target_id, reason, details)
  values (v_user, p_target_type, lower(v_id), p_reason, v_details);
end;
$$;

revoke all on function public.report_content(text, text, text, text) from public, anon, authenticated;
grant execute on function public.report_content(text, text, text, text) to authenticated;
