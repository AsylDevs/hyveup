-- "Verwaltung" → "Unternehmen" → "Willkommens-Mail" (outreach kit, onboarding.md §G and §H): the
-- welcome mail once a company's first event is live names that event and the deal code for the
-- door. Codes are otherwise only for the event's creator and people who claimed the voucher, so
-- this team-only function returns the company's next event (or, when none is coming, its latest)
-- with its deal. Empty when the company has no events; P0002 when it doesn't exist.

create function public.admin_company_welcome(p_organizer uuid)
returns table (
  event_id uuid,
  title text,
  starts_on date,
  start_time text,
  deal_title text,
  deal_code text,
  deal_terms text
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
  if not exists (select 1 from public.organizers o where o.id = p_organizer) then
    raise exception 'organizer not found' using errcode = 'P0002';
  end if;
  return query
  select e.id, e.title, e.starts_on, to_char(e.start_time, 'HH24:MI'), d.title, d.code, nullif(d.terms, '')
  from public.events e
  left join public.deals d on d.event_id = e.id
  where e.organizer_id = p_organizer
  order by (e.starts_on >= v_today) desc,
           case when e.starts_on >= v_today then e.starts_on end asc,
           e.starts_on desc,
           e.start_time
  limit 1;
end;
$$;

revoke all on function public.admin_company_welcome(uuid) from public, anon, authenticated;
grant execute on function public.admin_company_welcome(uuid) to authenticated;
