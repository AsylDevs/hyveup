-- Upload limits for the storage buckets. The app scales cover photos to 1600 px JPEG (a few hundred
-- kB) before uploading; these limits stop anyone who calls the Storage API directly from putting
-- huge or non-media files into the public buckets. Supabase's storage server enforces both columns.
-- No new tables or functions, so no grants change.

update storage.buckets
set file_size_limit = 10 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime']
where id = 'event-media';

update storage.buckets
set file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
where id in ('avatars', 'logos');
