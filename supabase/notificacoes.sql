-- Tank You: sino de notificações (prévia, junto com convidados.sql).
-- As notificações são montadas no app com os dados que ele já tem (convites, lembretes vencidos, parâmetros fora do alvo).
-- Aqui fica só a marca de "lida", uma linha por notificação, para valer em todos os aparelhos da conta.
-- A chave é um texto curto do app (ex.: rm:<id do lembrete>:<data>, pa:<id do teste>:<parâmetro>), sem dado pessoal.

create table if not exists public.notice_reads (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (char_length(key) between 3 and 200),
  read_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notice_reads enable row level security;
revoke all on public.notice_reads from anon;
grant select, insert, update, delete on public.notice_reads to authenticated;

drop policy if exists notice_reads_select on public.notice_reads;
create policy notice_reads_select on public.notice_reads for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notice_reads_insert on public.notice_reads;
create policy notice_reads_insert on public.notice_reads for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists notice_reads_update on public.notice_reads;
create policy notice_reads_update on public.notice_reads for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists notice_reads_delete on public.notice_reads;
create policy notice_reads_delete on public.notice_reads for delete to authenticated using (user_id = (select auth.uid()));

-- limpeza: marcas com mais de 90 dias somem (a notificação já saiu da lista bem antes disso)
create or replace function private.notice_reads_cleanup() returns void language sql security definer set search_path = '' as $$
  delete from public.notice_reads where read_at < now() - interval '90 days';
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'notice_reads_cleanup';
    perform cron.schedule('notice_reads_cleanup', '20 4 * * *', 'select private.notice_reads_cleanup()');
  end if;
end $$;
-- só o agendador chama a limpeza (o esquema private ficou visível para contas logadas em convidados.sql)
revoke all on function private.notice_reads_cleanup() from public, anon, authenticated;
