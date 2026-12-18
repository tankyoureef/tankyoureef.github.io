-- v1.230 · Reportar um problema. Aplicado em 18/12 09:32 SP (migração reportes_v1230), com o sim do Álvaro; backup em /mnt/project-files/backups/antes-reportes-2026-12-18/
-- Cada pessoa grava e vê só os próprios reportes; o dono do app (is_owner) vê todos e marca como resolvido.

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email       text default (auth.jwt()->>'email'),
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('bug','info','ideia')),
  text        text not null check (char_length(text) between 1 and 2000),
  screen      text check (char_length(screen) <= 40),
  modal       text check (char_length(modal) <= 40),
  item        jsonb,
  tank        jsonb,
  ctx         jsonb,
  photo       text check (photo is null or photo like (user_id::text || '/%')),
  status      text not null default 'novo' check (status in ('novo','resolvido')),
  resolved_at timestamptz
);
create index if not exists reports_created_idx on public.reports (created_at desc);
create index if not exists reports_user_idx on public.reports (user_id);

alter table public.reports enable row level security;

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'novo' and resolved_at is null);

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_owner()));

drop policy if exists reports_update_owner on public.reports;
create policy reports_update_owner on public.reports for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy if exists reports_delete_owner on public.reports;
create policy reports_delete_owner on public.reports for delete to authenticated
  using ((select public.is_owner()));

-- quem não é dono só insere e lê; o dono só muda status e resolved_at
revoke all on public.reports from anon;
revoke update on public.reports from authenticated;
grant select, insert, delete on public.reports to authenticated;
grant update (status, resolved_at) on public.reports to authenticated;

-- prints: bucket privado, pasta = id da pessoa
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports','reports',false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists reports_obj_insert_own on storage.objects;
create policy reports_obj_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists reports_obj_select on storage.objects;
create policy reports_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'reports' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_owner())));

drop policy if exists reports_obj_delete on storage.objects;
create policy reports_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'reports' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_owner())));
