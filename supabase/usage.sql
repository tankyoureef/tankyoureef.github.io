-- Estatísticas de uso anônimas (v1.209). Aplicado no banco em 14/12/2026, com o "Publicar" do Álvaro.
-- Cada aparelho manda um código aleatório (gerado no próprio aparelho, sem ligação com e-mail, conta ou user_id),
-- o nome de uma ação de uma lista fixa e dados do aparelho (sistema, navegador, modelo quando o aparelho informa).
-- Nada do que a pessoa cadastra (nomes, valores de teste, textos, fotos) entra aqui. A tabela não guarda IP.

create table if not exists public.usage_events (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  device      text not null,
  event       text not null,
  detail      text,
  app_version text,
  plat        text,      -- android | iphone | ipad | computador
  os          text,      -- android | ios | windows | mac | linux | chromeos
  os_version  text,
  browser     text,      -- chrome | safari | samsung | firefox | edge | opera | outro
  inst        text,      -- app (tela de início) | navegador | play | appstore
  screen      text,      -- pequeno | medio | grande | tablet | computador
  model       text,      -- só quando o aparelho informa (Android); iPhone nunca informa
  mine        boolean not null default false  -- aparelho do dono/admin, para tirar dos números
);
comment on table public.usage_events is 'Estatísticas de uso anônimas. Só a função log_events grava; só usage_summary lê (dono). Eventos com mais de 12 meses são apagados toda semana.';
create index if not exists usage_events_at on public.usage_events (at);
create index if not exists usage_events_dev on public.usage_events (device, at);

-- Sem políticas: ninguém lê nem grava direto pela API. Tudo passa pelas funções abaixo.
alter table public.usage_events enable row level security;
revoke all on public.usage_events from anon, authenticated;

-- Grava um lote de eventos (até 50). Lista fixa de nomes; textos curtos; hora do aparelho só se estiver nos últimos 7 dias.
create or replace function public.log_events(p_device text, p_ctx jsonb, p_events jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare
  -- v1.211: qualquer nome no formato certo é aceito, para telas e features novas contarem sem mudar o banco (pedido do Álvaro, 14/12).
  e jsonb; n integer := 0; t timestamptz; v_mine boolean := false;
  c_ver text := left(p_ctx->>'v', 12);   c_plat text := left(p_ctx->>'plat', 12); c_os text := left(p_ctx->>'os', 12);
  c_osv text := left(p_ctx->>'osv', 12); c_br text := left(p_ctx->>'br', 12);    c_inst text := left(p_ctx->>'inst', 12);
  c_scr text := left(p_ctx->>'scr', 12); c_model text := left(p_ctx->>'model', 40);
begin
  if p_device is null or p_device !~ '^[A-Za-z0-9_-]{16,40}$' then return 0; end if;
  if jsonb_typeof(p_events) <> 'array' then return 0; end if;
  -- limite simples contra abuso: no máximo 600 eventos por aparelho por hora
  if (select count(*) from usage_events where device = p_device and at > now() - interval '1 hour') > 600 then return 0; end if;
  begin v_mine := coalesce(public.is_owner(), false); exception when others then v_mine := false; end;
  for e in select * from jsonb_array_elements(p_events) limit 50 loop
    if coalesce(e->>'e','') !~ '^[a-z][a-z0-9_]{2,30}$' then continue; end if;
    begin t := (e->>'t')::timestamptz; exception when others then t := null; end;
    if t is null or t > now() + interval '5 minutes' or t < now() - interval '7 days' then t := now(); end if;
    insert into usage_events(at, device, event, detail, app_version, plat, os, os_version, browser, inst, screen, model, mine)
    values (t, p_device, e->>'e', nullif(left(regexp_replace(coalesce(e->>'d',''), '[^a-z0-9_]', '', 'g'), 24), ''),
            c_ver, c_plat, c_os, c_osv, c_br, c_inst, c_scr, c_model, v_mine);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.log_events(text, jsonb, jsonb) from public;
grant execute on function public.log_events(text, jsonb, jsonb) to anon, authenticated;

-- Quem pode ver os números (hoje: o dono; com várias contas, trocar is_owner() por um papel de admin).
create or replace function public.usage_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.is_owner(), false) $$;
revoke all on function public.usage_admin() from public;
grant execute on function public.usage_admin() to authenticated;
revoke execute on function public.usage_admin() from anon;

-- Resumo para a página "Uso do app". p_days: período (7, 30 ou 90). p_mine: incluir os aparelhos do dono.
create or replace function public.usage_summary(p_days integer default 30, p_mine boolean default false)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d integer := greatest(1, least(coalesce(p_days, 30), 365)); r jsonb;
begin
  if not coalesce(public.is_owner(), false) then raise exception 'sem permissão'; end if;
  with ev as (select * from usage_events where (p_mine or not mine)),
  per as (select * from ev where at >= now() - make_interval(days => d)),
  firsts as (select device, min(at) f from ev group by device),
  ret as (  -- aparelhos que chegaram há 4 a 13 semanas: quantos voltaram entre o 22º e o 28º dia
    select f.device, exists(select 1 from ev x where x.device = f.device and x.at >= f.f + interval '21 days' and x.at < f.f + interval '28 days') voltou
    from firsts f where f.f < now() - interval '28 days' and f.f >= now() - interval '91 days'),
  wk as (select date_trunc('week', at)::date w, count(distinct device) n from ev where at >= date_trunc('week', now()) - interval '11 weeks' group by 1),
  last_ctx as (select distinct on (device) device, plat, os, os_version, browser, inst, screen, model, app_version from per order by device, at desc)
  select jsonb_build_object(
    'days', d,
    'devices', (select count(distinct device) from per),
    'new', (select count(*) from firsts where f >= now() - make_interval(days => d)),
    'opens', (select count(*) from per where event = 'abriu_app'),
    'active7', (select count(distinct device) from ev where at >= now() - interval '7 days'),
    'ret', (select jsonb_build_object('base', count(*), 'back', count(*) filter (where voltou)) from ret),
    'weeks', coalesce((select jsonb_agg(jsonb_build_object('w', w, 'n', n) order by w) from wk), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('k', event, 'n', n, 'dev', dv) order by n desc) from
                (select event, count(*) n, count(distinct device) dv from per where event not in ('abriu_app','abriu_tela') group by event) s), '[]'),
    'taps', coalesce((select jsonb_agg(jsonb_build_object('k', detail, 'n', n) order by n desc) from
                (select detail, count(*) n from per where event = 'toque' and detail is not null group by detail order by 2 desc limit 25) s), '[]'),
    'screens', coalesce((select jsonb_agg(jsonb_build_object('k', detail, 'n', n) order by n desc) from
                (select detail, count(*) n from per where event = 'abriu_tela' and detail is not null group by detail) s), '[]'),
    'details', coalesce((select jsonb_agg(jsonb_build_object('e', event, 'k', detail, 'n', n)) from
                (select event, detail, count(*) n from per where event in ('criou_lembrete','adicionou_habitante','adicionou_wishlist','adicionou_foto','teste_na_fila','fila_falhou','novo_registro') and detail is not null group by 1, 2) s), '[]'),
    'plat', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select coalesce(plat,'?') || '/' || coalesce(inst,'?') k, count(*) n from last_ctx group by 1) s), '[]'),
    'os', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select coalesce(os,'?') || ' ' || coalesce(os_version,'') k, count(*) n from last_ctx group by 1) s), '[]'),
    'browser', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select coalesce(browser,'?') k, count(*) n from last_ctx group by 1) s), '[]'),
    'screen', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select coalesce(screen,'?') k, count(*) n from last_ctx group by 1) s), '[]'),
    'model', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select model k, count(*) n from last_ctx where model is not null group by 1 order by 2 desc limit 10) s), '[]'),
    'version', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc) from (select coalesce(app_version,'?') k, count(*) n from last_ctx group by 1 order by 2 desc limit 8) s), '[]')
  ) into r;
  return r;
end $$;
revoke all on function public.usage_summary(integer, boolean) from public;
grant execute on function public.usage_summary(integer, boolean) to authenticated;
revoke execute on function public.usage_summary(integer, boolean) from anon;

-- Limpeza: apaga eventos com mais de 12 meses, todo domingo às 4h (horário do servidor, UTC).
select cron.schedule('tankyou-usage-cleanup', '0 4 * * 0', $job$ delete from public.usage_events where at < now() - interval '12 months' $job$);
