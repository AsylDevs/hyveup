-- Numbers for organizers, per week: besides the totals, how often each own event was saved and how
-- many vouchers were claimed in the last 7 days, so an organizer sees what the last week brought
-- (the outreach kit promises "simple numbers"; partners asked for "what did this week bring").
--
-- The return type changes, so the function is dropped and created again (nothing depends on it).
-- Saves of the sample events' start counts (`likes_count` without rows) only show in the totals;
-- the week counts real rows in `likes` and `voucher_claims`. Still counts only, never who.

drop function public.my_event_stats();

create function public.my_event_stats()
returns table (event_id uuid, saves integer, vouchers integer, saves_week integer, vouchers_week integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    e.likes_count,
    (select count(*)::integer from public.voucher_claims c where c.event_id = e.id),
    (select count(*)::integer from public.likes l where l.event_id = e.id and l.created_at > now() - interval '7 days'),
    (select count(*)::integer from public.voucher_claims c where c.event_id = e.id and c.claimed_at > now() - interval '7 days')
  from public.events e
  where (select auth.uid()) is not null
    and (
      e.created_by = (select auth.uid())
      or e.organizer_id in (select o.id from public.organizers o where o.owner_id = (select auth.uid()))
    )
  order by e.starts_on, e.start_time;
$$;

-- Supabase grants every new function to anon and authenticated, so revoke and grant explicitly.
revoke execute on function public.my_event_stats() from public, anon, authenticated;
grant execute on function public.my_event_stats() to authenticated;
