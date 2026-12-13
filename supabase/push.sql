-- Tank You v1.188: avisos de lembrete no celular (Web Push). Aplicado no projeto dkypcjxvtvgsbdovlkpk em 2026-12-13.
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  device text,
  created_at timestamptz not null default now(),
  last_ok timestamptz,
  last_err text
);
alter table public.push_subs enable row level security;
drop policy if exists push_subs_owner on public.push_subs;
create policy push_subs_owner on public.push_subs for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
revoke all on public.push_subs from anon;
grant select, insert, update, delete on public.push_subs to authenticated;

-- o que já foi avisado (lembrete|data|hora), para não repetir. Só o servidor lê e escreve.
create table if not exists public.push_sent (
  key text primary key,
  sent_at timestamptz not null default now()
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

-- chaves de envio, criadas pela própria função no primeiro uso. A privada nunca sai do servidor.
create table if not exists public.push_vapid (
  id int primary key default 1 check (id = 1),
  jwk jsonb not null,
  pub text not null,
  created_at timestamptz not null default now()
);
alter table public.push_vapid enable row level security;
revoke all on public.push_vapid from anon, authenticated;

create or replace function public.push_public_key() returns text language sql stable security definer set search_path = '' as $$
  select case when (select public.is_owner()) then (select pub from public.push_vapid where id = 1) end;
$$;
revoke all on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'tankyou_push_key', 'Chave do agendamento dos avisos de lembrete do Tank You')
where not exists (select 1 from vault.secrets where name = 'tankyou_push_key');
create or replace function public.push_key_ok(k text) returns boolean language sql security definer set search_path = '' as $$
  select coalesce(k is not null and length(k) > 0 and k = (select decrypted_secret from vault.decrypted_secrets where name = 'tankyou_push_key'), false);
$$;
revoke all on function public.push_key_ok(text) from public, anon, authenticated;
grant execute on function public.push_key_ok(text) to service_role;

-- A cada 5 minutos confere lembretes vencidos e envia os avisos. Código: supabase/send-reminders.ts
select cron.schedule('tankyou-send-reminders', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://dkypcjxvtvgsbdovlkpk.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type','application/json','x-push-key',(select decrypted_secret from vault.decrypted_secrets where name='tankyou_push_key')),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
$job$);
