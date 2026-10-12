-- Account deletion from the app (required by the App Store and Play Store).
--
-- Deleting the auth user removes everything else through the foreign keys: profile, organizer,
-- the person's events with their photos and deals, likes (the counters go down) and vouchers.
-- Uploaded files are not in this cascade: Supabase blocks deleting storage objects with SQL, so the
-- app removes the person's folders through the Storage API first (the "Delete own uploads" policy).

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = v_user;
end;
$$;

-- Supabase grants every new function to anon and authenticated, so revoke and grant explicitly.
revoke execute on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
