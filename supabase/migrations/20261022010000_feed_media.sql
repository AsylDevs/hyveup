-- The "Feed" picture or video of an event (Erstelle → Feed). It is stored in event_media like the
-- cover, at position 100 (the cover is 0, gallery photos follow it), so the app has to see each
-- media item's position to tell the feed item apart. The view gains it inside the media list.
--
-- Same columns as before (create or replace keeps the grants and the functions that return
-- event_cards); only the media objects carry one more key. Nothing else changes: the bucket already
-- allows MP4 and MOV videos up to 10 MB (20261019010000_upload_limits), and creators may already
-- add and remove media of their own events.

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
    (select jsonb_agg(jsonb_build_object('kind', m.kind, 'url', m.url, 'position', m.position) order by m.position, m.created_at)
     from public.event_media m where m.event_id = e.id),
    '[]'::jsonb
  ) as media
from public.events e
left join public.organizers o on o.id = e.organizer_id
left join public.deals d on d.event_id = e.id;
