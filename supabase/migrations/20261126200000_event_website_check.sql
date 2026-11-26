-- The "Website" of an event (a ticket shop or the organizer's page) now reaches the database: the
-- form always had the field, but the app dropped it. The app opens it from the event page, so only
-- http(s) links may be stored (no javascript: or data: links that could run in the browser).
-- `not valid`: rows written before are not checked (the app never wrote the column, so there are
-- none to expect), new and changed rows are.

alter table public.events
  add constraint events_website_http
  check (website is null or website ~* '^https?://[^[:space:]]+$')
  not valid;
