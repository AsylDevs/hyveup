-- The beta e-mail to the confirmed waitlist (marketing/beta/README.md, way A).
--
-- Sent by the GitHub Action "Beta mail" (.github/workflows/beta-mail.yml, scripts/beta-mail/) with
-- the project's secret key, only when the owner starts it. The waitlist consent covers two e-mails:
-- this one and the launch e-mail, so every address gets the beta e-mail at most once
-- (beta_mail_sent_at), and an unsubscribe deletes the row as before.
-- Brevo's free plan sends 300 e-mails a day, shared with the sign-up codes and the waitlist
-- confirmations, so at most 100 beta e-mails go out in 24 hours; the rest the next day.

alter table public.waitlist add column beta_mail_sent_at timestamptz;

-- Up to p_limit confirmed addresses that haven't had the beta e-mail, oldest confirmation first,
-- and never more than what is left of the 100 in the last 24 hours.
create function public.beta_mail_recipients(p_limit integer default 100)
returns table (email text, role text, organization text, token uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select w.email, w.role, w.organization, w.token
  from public.waitlist w
  where w.confirmed_at is not null and w.beta_mail_sent_at is null
  order by w.confirmed_at, w.email
  limit greatest(0, least(coalesce(p_limit, 100), 100) - (
    select count(*) from public.waitlist s where s.beta_mail_sent_at > now() - interval '24 hours'
  ));
$$;

-- Marks one address as sent (after Brevo accepted the e-mail). False when it was already marked or
-- the person unsubscribed in the meantime.
create function public.beta_mail_mark_sent(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.waitlist set beta_mail_sent_at = now()
  where token = p_token and confirmed_at is not null and beta_mail_sent_at is null;
  return found;
end;
$$;

-- Counts for the Action's preview: who still waits, who got it, how many in the last 24 hours.
create function public.beta_mail_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'waiting_guests', count(*) filter (where confirmed_at is not null and beta_mail_sent_at is null and role = 'gast'),
    'waiting_organizers', count(*) filter (where confirmed_at is not null and beta_mail_sent_at is null and role = 'veranstalter'),
    'sent', count(*) filter (where beta_mail_sent_at is not null),
    'sent_last_24h', count(*) filter (where beta_mail_sent_at > now() - interval '24 hours')
  )
  from public.waitlist;
$$;

-- Supabase grants every new function to anon and authenticated, so revoke and grant explicitly.
revoke execute on function public.beta_mail_recipients(integer) from public, anon, authenticated;
revoke execute on function public.beta_mail_mark_sent(uuid) from public, anon, authenticated;
revoke execute on function public.beta_mail_status() from public, anon, authenticated;
grant execute on function public.beta_mail_recipients(integer) to service_role;
grant execute on function public.beta_mail_mark_sent(uuid) to service_role;
grant execute on function public.beta_mail_status() to service_role;
