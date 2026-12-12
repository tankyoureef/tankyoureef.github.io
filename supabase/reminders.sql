-- v1.179: lembretes (etapa 1, só dentro do app). Mesmo formato de tests/corals: id, data (jsonb), tank_id, updated_at.
-- O histórico de cada lembrete (feito, pulado, adiado) fica dentro de data.log, por isso não há gatilho de auditoria aqui.
create table if not exists public.reminders (
  id text primary key,
  data jsonb not null,
  tank_id text not null default 'tank-principal' references public.tanks(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists reminders_tank_id_idx on public.reminders(tank_id);
alter table public.reminders enable row level security;
drop policy if exists reminders_owner on public.reminders;
create policy reminders_owner on public.reminders for all using ((select public.is_owner())) with check ((select public.is_owner()));
revoke all on public.reminders from anon;
grant select, insert, update, delete on public.reminders to authenticated;
