-- Error reports from the app: when a screen crashes or a script error goes uncaught, the app sends
-- a short report here (src/lib/errorReport.ts), so the nightly runs and the owner learn about bugs
-- real people meet on hyveup.de and in the apps, without a third-party service (no Sentry account,
-- no new processor in the Datenschutz: Supabase already holds the data).
--
-- What is stored: the error message and stack (e-mail addresses and long numbers removed in the
-- app), the screen's path, platform, app version, whether it crashed the screen and whether someone
-- was signed in. Never who: no user id, no IP (the database never sees one), no device id.
-- Only report_client_error() writes; nobody but the service role reads. Rows go after 14 days.
-- The caps keep the table small even if someone floods it: at most 200 rows a day, so about
-- 3000 rows (a few MB) at most.

create table public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) between 1 and 500),
  stack text check (char_length(stack) <= 4000),
  route text check (char_length(route) <= 200),
  platform text not null check (platform in ('web', 'ios', 'android')),
  app_version text check (char_length(app_version) <= 40),
  fatal boolean not null default false,
  signed_in boolean not null default false
);

comment on table public.client_errors is
  'Anonymous error reports from the app (no user id). Written only through report_client_error(); kept 14 days.';

create index client_errors_created_at_idx on public.client_errors (created_at);

alter table public.client_errors enable row level security;

-- Supabase grants every new table to anon and authenticated, so revoke and grant explicitly.
revoke all on table public.client_errors from public, anon, authenticated;
grant all on table public.client_errors to service_role;

-- Saves one report. Silent on purpose (an error report must never cause another error): reports
-- beyond 200 a day overall, or 20 a day with the same message, are dropped, and long texts are
-- cut. Also removes reports older than 14 days.
create function public.report_client_error(
  p_message text,
  p_stack text default null,
  p_route text default null,
  p_platform text default 'web',
  p_app_version text default null,
  p_fatal boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message text := left(nullif(btrim(coalesce(p_message, '')), ''), 500);
begin
  if v_message is null then
    return;
  end if;

  delete from public.client_errors where created_at < now() - interval '14 days';

  if (select count(*) from public.client_errors where created_at > now() - interval '24 hours') >= 200 then
    return;
  end if;
  if (select count(*) from public.client_errors
      where created_at > now() - interval '24 hours' and message = v_message) >= 20 then
    return;
  end if;

  insert into public.client_errors (message, stack, route, platform, app_version, fatal, signed_in)
  values (
    v_message,
    left(nullif(p_stack, ''), 4000),
    left(nullif(p_route, ''), 200),
    case when p_platform in ('web', 'ios', 'android') then p_platform else 'web' end,
    left(nullif(p_app_version, ''), 40),
    coalesce(p_fatal, false),
    (select auth.uid()) is not null
  );
end;
$$;

comment on function public.report_client_error(text, text, text, text, text, boolean) is
  'Saves an anonymous error report from the app (rate-limited, silent). Read with the service role.';

revoke execute on function public.report_client_error(text, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.report_client_error(text, text, text, text, text, boolean) to anon, authenticated;
