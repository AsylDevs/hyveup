-- Hidden events and blocked organizers, saved with the account (until now only on the device).
--
-- "Melden" offers "Event für mich ausblenden" and "<Name> blockieren"; Profil → "Ausgeblendet &
-- blockiert" lists them to undo. Each person sees and changes only their own rows. Nothing here is
-- shown to the organizer or anyone else.

create table public.hidden_content (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('event', 'organizer')),
  -- Event id, organizer id or 'user:<profile id>' for events without an organizer (as in event_cards).
  -- No foreign key: a hidden event that is deleted later simply stays unmatched.
  target_id text not null check (
    target_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or (target_type = 'organizer' and target_id ~ '^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
  ),
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

comment on table public.hidden_content is
  'Events a person hid and organizers they blocked. Private to that person.';

alter table public.hidden_content enable row level security;
revoke all on table public.hidden_content from public, anon, authenticated;
grant select, insert, delete on table public.hidden_content to authenticated;
grant all on table public.hidden_content to service_role;

create policy "Own hidden content" on public.hidden_content for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- At most 1000 rows per person, so the table can't be used as free storage.
create function public.limit_hidden_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.hidden_content h where h.user_id = new.user_id) >= 1000 then
    raise exception 'too many hidden items' using errcode = '54000';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_hidden_content() from public, anon, authenticated;

create trigger hidden_content_limit before insert on public.hidden_content
  for each row execute function public.limit_hidden_content();
