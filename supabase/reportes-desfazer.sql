-- Desfaz supabase/reportes.sql (apaga os reportes e os prints).
drop policy if exists reports_obj_insert_own on storage.objects;
drop policy if exists reports_obj_select on storage.objects;
drop policy if exists reports_obj_delete on storage.objects;
delete from storage.objects where bucket_id = 'reports';
delete from storage.buckets where id = 'reports';
drop table if exists public.reports;
