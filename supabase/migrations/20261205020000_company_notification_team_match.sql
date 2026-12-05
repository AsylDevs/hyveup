-- The owner e-mail about a new company account ("[hyve up] Neues Unternehmenskonto: …") now says
-- when the company signed up with the e-mail address of an organizer the team posts for, so the
-- team hands it over in Verwaltung (20261205010000) instead of verifying a second, empty profile.
-- claim_company_notifications() gains the column team_organizer_name; everything else is as in
-- 20261126210000. The result changes, so the function is dropped and created again.

drop function public.claim_company_notifications(integer);
create function public.claim_company_notifications(p_limit integer default 20)
returns table (
  organizer_id uuid,
  name text,
  phone text,
  address text,
  email text,
  contact_name text,
  created_at timestamptz,
  team_organizer_name text
)
language sql
security definer
set search_path = ''
as $$
  with picked as (
    select o.id
    from public.organizers o
    join auth.users u on u.id = o.owner_id
    where o.owner_id is not null
      and o.verification_status = 'pending'
      and u.email not like 'live-check-%@hyveup.de'
      and not exists (select 1 from public.company_notifications n where n.organizer_id = o.id)
    order by o.created_at
    limit greatest(1, least(coalesce(p_limit, 20), 100))
    for update of o skip locked
  ),
  marked as (
    insert into public.company_notifications (organizer_id)
    select id from picked
    on conflict do nothing
    returning company_notifications.organizer_id
  )
  select
    o.id,
    o.name,
    o.phone,
    o.address,
    coalesce(nullif(o.email, ''), u.email::text),
    nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
    o.created_at,
    (select t.name from public.organizers t
      where t.team_managed and t.email is not null and t.email = lower(u.email)
      order by t.created_at limit 1)
  from marked m
  join public.organizers o on o.id = m.organizer_id
  left join public.profiles p on p.id = o.owner_id
  left join auth.users u on u.id = o.owner_id
  order by o.created_at;
$$;

revoke all on function public.claim_company_notifications(integer) from public, anon, authenticated;
grant execute on function public.claim_company_notifications(integer) to service_role;
