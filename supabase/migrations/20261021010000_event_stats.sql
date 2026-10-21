-- Numbers for organizers: how often each of their events was saved (liked) and how many vouchers
-- were claimed. The outreach kit promises partners these numbers; until now the owner had to count
-- them by hand in the dashboard.
--
-- Claims stay private (people only read their own rows), so the counting runs as the owner of the
-- function and only ever returns counts, never who claimed or saved. "Own events" are the events the
-- caller created, plus, for company accounts, every event published under their organizer.

create function public.my_event_stats()
returns table (event_id uuid, saves integer, vouchers integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    e.likes_count,
    (select count(*)::integer from public.voucher_claims c where c.event_id = e.id)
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
