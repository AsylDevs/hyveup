-- hyve up: confirmed waitlist with each person's unsubscribe link (read-only).
-- Paste into Supabase -> SQL Editor -> Run -> "Download CSV". Changes nothing.
-- For the beta announcement (Mon 11 Jan) and the launch e-mail (Mon 12 Apr) only: the waitlist
-- consent covers exactly these two e-mails (Datenschutz section 7). Delete the CSV after sending.
-- `rolle` is 'gast' (use the guest e-mail, "du") or 'veranstalter' (organizer e-mail, "Sie").
select
  w.email,
  w.role                                                       as rolle,
  coalesce(w.organization, '')                                 as organisation,
  'https://hyveup.de/willkommen?abmelden=' || w.token::text    as abmelden_link,
  to_char(w.confirmed_at at time zone 'Europe/Berlin', 'DD.MM.YYYY') as bestaetigt_am
from public.waitlist w
where w.confirmed_at is not null
order by w.role, w.confirmed_at;
