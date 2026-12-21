-- hyve up is for people from 16 on (Nutzungsbedingungen section 2, Datenschutz section 13). The app
-- checks the birthday on "Persönliche Daten" (src/lib/birthday.ts); this makes the database refuse
-- it too, for sign-ups that skip the app. A birthday under 16 stops the sign-up (Supabase Auth then
-- answers "Database error saving new user") and a profile update. Profiles saved before keep their
-- birthday: only a new or changed birthday is checked. Missing or unreadable birthdays stay allowed,
-- as before (handle_new_user stores them as null).

create function public.check_minimum_age()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.birthday is not null
    and (tg_op = 'INSERT' or new.birthday is distinct from old.birthday)
    and new.birthday > (current_date - interval '16 years')::date then
    raise exception 'hyve up ist erst ab 16 Jahren.' using errcode = 'check_violation', hint = 'minimum_age';
  end if;
  return new;
end;
$$;

create trigger profiles_minimum_age before insert or update of birthday on public.profiles
  for each row execute function public.check_minimum_age();

revoke execute on function public.check_minimum_age() from public, anon, authenticated;
