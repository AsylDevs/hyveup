-- Voucher codes are only shown after "Voucher sichern" (owner decision 2026-10-13), so organizers can
-- see how many guests came through hyve up.
--
-- Before: `deals.code` was readable by everyone, directly and through `event_cards`.
-- After:  the code comes back only from `claim_voucher()`, `my_vouchers()` and, in `event_cards`, for
--         the event's creator and for people who claimed it. Everything else about a deal stays public.

-- Direct reads: every column except the code.
revoke select on public.deals from anon, authenticated;
grant select (event_id, type, title, description, terms) on public.deals to anon, authenticated;

-- The code of one deal, for its creator or someone who claimed it; null for everyone else.
-- Security definer because callers can no longer read the column themselves.
create function public.deal_code(p_event_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.code
  from public.deals d
  join public.events e on e.id = d.event_id
  where d.event_id = p_event_id
    and (select auth.uid()) is not null
    and (
      e.created_by = (select auth.uid())
      or exists (
        select 1 from public.voucher_claims c
        where c.event_id = d.event_id and c.user_id = (select auth.uid())
      )
    );
$$;

-- Same columns as before; only the deal's code now goes through deal_code().
create or replace view public.event_cards
with (security_invoker = true)
as
select
  e.id,
  e.title,
  e.tagline,
  e.description,
  e.category,
  e.starts_on,
  e.start_time,
  e.end_time,
  e.venue,
  e.district,
  e.city,
  e.address,
  e.latitude,
  e.longitude,
  e.prices,
  e.min_price,
  e.website,
  e.is_popular,
  e.is_event_of_the_day,
  e.likes_count,
  e.created_by,
  e.created_at,
  coalesce(o.id::text, 'user:' || e.created_by::text) as organizer_id,
  coalesce(o.name, e.host_name) as organizer_name,
  o.logo_url as organizer_logo_url,
  coalesce(o.verification_status = 'verified', false) as organizer_verified,
  o.phone as organizer_phone,
  o.email as organizer_email,
  o.address as organizer_address,
  case
    when d.event_id is null then null
    else jsonb_strip_nulls(jsonb_build_object(
      'type', d.type, 'title', d.title, 'description', d.description,
      'code', public.deal_code(e.id), 'terms', d.terms
    ))
  end as deal,
  coalesce(
    (select jsonb_agg(jsonb_build_object('kind', m.kind, 'url', m.url) order by m.position, m.created_at)
     from public.event_media m where m.event_id = e.id),
    '[]'::jsonb
  ) as media
from public.events e
left join public.organizers o on o.id = e.organizer_id
left join public.deals d on d.event_id = e.id;

-- Claims the voucher of an event once per person and returns its code (the same claim when repeated).
create or replace function public.claim_voucher(p_event_id uuid)
returns table (event_id uuid, code text, claimed_at timestamptz)
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.deals d where d.event_id = p_event_id) then
    raise exception 'this event has no deal' using errcode = 'P0002';
  end if;
  insert into public.voucher_claims (user_id, event_id) values (auth.uid(), p_event_id)
  on conflict do nothing;
  return query
    select c.event_id, public.deal_code(c.event_id), c.claimed_at
    from public.voucher_claims c
    where c.user_id = auth.uid() and c.event_id = p_event_id;
end;
$$;

-- The signed-in person's vouchers with their codes (the app loads them at start).
create function public.my_vouchers()
returns table (event_id uuid, code text, claimed_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select c.event_id, public.deal_code(c.event_id), c.claimed_at
  from public.voucher_claims c
  where c.user_id = (select auth.uid())
  order by c.claimed_at;
$$;

-- Supabase grants every new function to anon and authenticated, so revoke and grant explicitly.
-- deal_code() is called by event_cards, which visitors read too; it returns null for them.
revoke execute on function public.deal_code(uuid), public.my_vouchers() from public, anon, authenticated;
grant execute on function public.deal_code(uuid) to anon, authenticated;
grant execute on function public.my_vouchers() to authenticated;
