-- After deploying the app-login version: make uploaded images private.
-- No files, rows, loans or history are deleted; old stored URLs remain unchanged.
-- The new API converts old public URLs to logged-in /api/media/... links when returning data.
begin;
update storage.buckets set public = false where id = 'kths-uploads';
commit;
select id, name, public from storage.buckets where id = 'kths-uploads';
-- Expected: public=false. Previously copied public links no longer serve objects,
-- except copies already downloaded/cached outside the application.
