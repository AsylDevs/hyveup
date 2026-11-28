-- "Verwaltung", step 2: the team takes a reported event down in the app instead of deleting it in
-- the Supabase dashboard.
--
-- admin_remove_event() deletes the event (photos, deal, claims, likes and views go with it through
-- the foreign keys), marks every open report on it as decided ("Entfernt") and returns the event's
-- media URLs, so the app can remove the uploaded files from storage (the database may not delete
-- storage objects itself; the new policy lets the team do it through the Storage API).
--
-- The reports keep the event's title (reports.target_name), so the list and the answer e-mail to
-- the reporter still say which event it was after it is gone.

alter table public.reports add column target_name text check (target_name is null or length(target_name) <= 300);

comment on column public.reports.target_name is
  'Title of the reported event when the team removed it (the event itself is gone then).';

create function public.admin_remove_event(p_event uuid)
returns setof text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
begin
  perform public.require_admin();
  select e.title into v_title from public.events e where e.id = p_event for update;
  if not found then
    raise exception 'event not found' using errcode = 'P0002';
  end if;

  update public.reports r
  set target_name = v_title,
      status = case when r.status = 'open' then 'resolved' else r.status end,
      updated_at = case when r.status = 'open' then now() else r.updated_at end
  where r.target_type = 'event' and r.target_id = p_event::text;

  return query select m.url from public.event_media m where m.event_id = p_event;

  delete from public.events where id = p_event;
end;
$$;

-- The same list as before, plus target_gone (the reported event or organizer no longer exists) and
-- the kept title for removed events. The return type changes, so the function is created anew.
drop function public.admin_reports(boolean);

create function public.admin_reports(p_open boolean default true)
returns table (
  id uuid,
  target_type text,
  target_id text,
  target_name text,
  target_gone boolean,
  reason text,
  details text,
  status text,
  reporter_name text,
  reporter_email text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  with listed as (
    select
      r.*,
      case
        when r.target_type = 'event' then (select e.title from public.events e where e.id::text = r.target_id)
        when r.target_id like 'user:%' then (
          select nullif(btrim(tp.first_name || ' ' || tp.last_name), '') from public.profiles tp where 'user:' || tp.id::text = r.target_id
        )
        else (select o.name from public.organizers o where o.id::text = r.target_id)
      end as live_name
    from public.reports r
    where (r.status = 'open') = coalesce(p_open, true)
  )
  select
    l.id,
    l.target_type,
    l.target_id,
    coalesce(l.live_name, l.target_name, '(gelöscht)'),
    l.live_name is null,
    l.reason,
    l.details,
    l.status,
    nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
    u.email::text,
    l.created_at,
    l.updated_at
  from listed l
  left join public.profiles p on p.id = l.reporter_id
  left join auth.users u on u.id = l.reporter_id
  order by
    case when coalesce(p_open, true) then extract(epoch from l.created_at) else -extract(epoch from l.updated_at) end
  limit case when coalesce(p_open, true) then 500 else 50 end;
end;
$$;

-- The team may delete uploaded event photos and videos of any account (only through the Storage
-- API, which checks these policies; everyone else still only deletes their own files). Deleting
-- needs the rows to be visible as well; the bucket is public, so seeing them opens nothing.
create policy "Team sees event media" on storage.objects for select to authenticated
  using (bucket_id = 'event-media' and (select public.is_admin()));
create policy "Team deletes event media" on storage.objects for delete to authenticated
  using (bucket_id = 'event-media' and (select public.is_admin()));

revoke all on function public.admin_remove_event(uuid) from public, anon, authenticated;
revoke all on function public.admin_reports(boolean) from public, anon, authenticated;
grant execute on function public.admin_remove_event(uuid) to authenticated;
grant execute on function public.admin_reports(boolean) to authenticated;
