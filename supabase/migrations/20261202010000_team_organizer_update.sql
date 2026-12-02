-- "Verwaltung" → "Veranstalter": the team corrects an organizer without an account (name, e-mail,
-- phone, address). Only team-managed organizers: the sample organizers and companies' organizers
-- (which their owners edit themselves) stay closed. The name stays unique among the team's
-- organizers, like admin_create_organizer(). Events show the organizer's current name, since cards
-- join organizers.

create function public.admin_update_organizer(
  p_organizer uuid,
  p_name text,
  p_email text default null,
  p_phone text default null,
  p_address text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  perform public.require_admin();
  if char_length(v_name) not between 1 and 120 then
    raise exception 'name must have 1 to 120 characters' using errcode = '22023';
  end if;
  if not exists (select 1 from public.organizers o where o.id = p_organizer and o.team_managed) then
    raise exception 'not a team organizer' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.organizers o
    where o.team_managed and o.id <> p_organizer and lower(o.name) = lower(v_name)
  ) then
    raise exception 'organizer exists' using errcode = '23505';
  end if;
  update public.organizers
  set name = v_name,
      email = nullif(lower(btrim(coalesce(p_email, ''))), ''),
      phone = nullif(btrim(coalesce(p_phone, '')), ''),
      address = nullif(btrim(coalesce(p_address, '')), '')
  where id = p_organizer and team_managed;
end;
$$;

revoke all on function public.admin_update_organizer(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_organizer(uuid, text, text, text, text) to authenticated;
