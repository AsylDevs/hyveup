-- "Verwaltung" → "Veranstalter": the team sets the logo of an organizer without an account.
-- The file lives in the `logos` bucket under team/<organizer id>/, not in a team member's own
-- folder, so any team member can replace or remove it and deleting a member's account never takes
-- the logo with it. The app uploads the file through the Storage API (these policies), links it
-- with admin_set_organizer_logo() (which returns the old path) and then deletes the old file.

create policy "Team sees team organizer logos" on storage.objects for select to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = 'team' and (select public.is_admin()));
create policy "Team uploads team organizer logos" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = 'team' and (select public.is_admin()));
create policy "Team deletes team organizer logos" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = 'team' and (select public.is_admin()));

-- Links an uploaded logo (a path under team/<organizer id>/ in `logos`) or removes it (null).
-- Only team-managed organizers. Returns the previous path so the app can delete that file.
create function public.admin_set_organizer_logo(p_organizer uuid, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  perform public.require_admin();
  select o.logo_url into v_old from public.organizers o where o.id = p_organizer and o.team_managed for update;
  if not found then
    raise exception 'not a team organizer' using errcode = '42501';
  end if;
  if p_path is not null and (
    p_path not like 'team/' || p_organizer::text || '/%'
    or p_path like '%..%'
    or char_length(p_path) > 200
    or not exists (select 1 from storage.objects s where s.bucket_id = 'logos' and s.name = p_path)
  ) then
    raise exception 'logo must be uploaded to the organizer''s team folder' using errcode = '22023';
  end if;
  update public.organizers set logo_url = p_path where id = p_organizer;
  return v_old;
end;
$$;

-- The list in Verwaltung shows each organizer's logo: the result gains logo_url, so the function is
-- dropped and created again (same rules as before).
drop function public.admin_team_organizers();
create function public.admin_team_organizers()
returns table (
  organizer_id uuid,
  name text,
  email text,
  phone text,
  address text,
  logo_url text,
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
    select o.id, o.name, o.email, o.phone, o.address, o.logo_url, o.created_at,
      (select count(*)::integer from public.events e where e.organizer_id = o.id),
      (select count(*)::integer from public.events e where e.organizer_id = o.id and e.starts_on >= v_today)
    from public.organizers o
    where o.team_managed
    order by o.created_at desc;
end;
$$;

revoke all on function public.admin_set_organizer_logo(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_organizer_logo(uuid, text) to authenticated;
revoke all on function public.admin_team_organizers() from public, anon, authenticated;
grant execute on function public.admin_team_organizers() to authenticated;
