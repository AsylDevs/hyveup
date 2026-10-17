-- Waitlist for the landing page (hyveup.de/willkommen), with double opt-in.
--
-- Flow: the landing page posts to the Edge Function `waitlist` (supabase/functions/waitlist). The
-- function calls waitlist_request() with the service-role key, and when that says "send", it e-mails
-- the confirmation link. The link goes back to the function, which calls waitlist_confirm(); every
-- e-mail also carries an unsubscribe link (waitlist_unsubscribe(), which deletes the row).
-- Only confirmed addresses may receive the launch e-mail (§ 7 UWG).
--
-- Nobody but the service role (the Edge Function) touches the table: visitors can't read the list,
-- can't find out whether an address is on it, and can't write to it directly.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(btrim(email)) and length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  role text not null check (role in ('gast', 'veranstalter')),
  organization text check (organization is null or length(organization) between 1 and 120),
  -- Which consent text the person ticked (the landing page's version string, e.g. '2026-10').
  consent_version text not null check (length(consent_version) between 1 and 20),
  -- Secret for the confirm and unsubscribe links.
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  last_sent_at timestamptz,
  send_count integer not null default 0
);

comment on table public.waitlist is
  'Landing page waitlist (double opt-in). Written only by the Edge Function "waitlist" through the functions below.';

create index waitlist_last_sent_at_idx on public.waitlist (last_sent_at);

alter table public.waitlist enable row level security;
-- No policies: with row-level security on, anon and authenticated see and change nothing.
revoke all on table public.waitlist from public, anon, authenticated;
grant all on table public.waitlist to service_role;

-- Limits that keep the public form from being used to send mail to strangers, and that leave room
-- in Brevo's free plan (300 e-mails a day, shared with the sign-up and password codes).
-- Per address: one confirmation e-mail every 10 minutes, at most 3 in total.
-- Overall: at most 100 waitlist e-mails in 24 hours.

-- Adds or updates an entry and says what the Edge Function should do:
--   {"action": "send", "token": "..."}  send the confirmation e-mail now
--   {"action": "confirmed"}             already confirmed, nothing to send
--   {"action": "wait"}                  e-mail sent recently or too often; nothing to send
--   {"action": "limit"}                 daily limit reached; try again later
create function public.waitlist_request(
  p_email text,
  p_role text,
  p_organization text,
  p_consent_version text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_org text := nullif(btrim(coalesce(p_organization, '')), '');
  v_row public.waitlist;
begin
  if p_role is distinct from 'veranstalter' then
    v_org := null;
  end if;

  -- Data minimisation: unconfirmed entries are removed after 30 days.
  delete from public.waitlist
  where confirmed_at is null and created_at < now() - interval '30 days';

  insert into public.waitlist (email, role, organization, consent_version)
  values (v_email, p_role, left(v_org, 120), p_consent_version)
  on conflict (email) do nothing;

  select * into v_row from public.waitlist where email = v_email for update;

  if v_row.confirmed_at is not null then
    return jsonb_build_object('action', 'confirmed');
  end if;

  -- Not confirmed yet: the latest answers win.
  update public.waitlist
  set role = p_role, organization = left(v_org, 120), consent_version = p_consent_version
  where id = v_row.id;

  if v_row.send_count >= 3 or v_row.last_sent_at > now() - interval '10 minutes' then
    return jsonb_build_object('action', 'wait');
  end if;

  if (select count(*) from public.waitlist where last_sent_at > now() - interval '24 hours') >= 100 then
    return jsonb_build_object('action', 'limit');
  end if;

  update public.waitlist
  set last_sent_at = now(), send_count = send_count + 1
  where id = v_row.id;

  return jsonb_build_object('action', 'send', 'token', v_row.token);
end;
$$;

-- Confirms the address behind a link: 'confirmed' (just now), 'already' or 'unknown'.
create function public.waitlist_confirm(p_token uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_confirmed timestamptz;
begin
  select confirmed_at into v_confirmed from public.waitlist where token = p_token for update;
  if not found then
    return 'unknown';
  end if;
  if v_confirmed is not null then
    return 'already';
  end if;
  update public.waitlist set confirmed_at = now() where token = p_token;
  return 'confirmed';
end;
$$;

-- Removes the entry behind an unsubscribe link. True when there was one.
create function public.waitlist_unsubscribe(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.waitlist where token = p_token;
  return found;
end;
$$;

-- Supabase grants every new function to anon and authenticated, so revoke and grant explicitly.
revoke execute on function public.waitlist_request(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.waitlist_confirm(uuid) from public, anon, authenticated;
revoke execute on function public.waitlist_unsubscribe(uuid) from public, anon, authenticated;
grant execute on function public.waitlist_request(text, text, text, text) to service_role;
grant execute on function public.waitlist_confirm(uuid) to service_role;
grant execute on function public.waitlist_unsubscribe(uuid) to service_role;
