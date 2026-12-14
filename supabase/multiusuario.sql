-- Tank You: várias contas (cada conta só vê e muda o que é dela).
-- Roda numa transação só: ou tudo entra, ou nada muda.
-- Antes de rodar: backup completo (tabelas + fotos). Depois de rodar: publicar o app novo.
-- Todo dado que já existe passa a ser do dono (a conta alvarodsz).
begin;

-- 0) dono atual
do $$
declare v_owner uuid;
begin
  select id into v_owner from auth.users where lower(email) = 'alvarodsz@gmail.com';
  if v_owner is null then raise exception 'conta do dono não encontrada'; end if;

  -- 1) coluna user_id em todas as tabelas do usuário, já preenchida com o dono
  execute format('alter table public.tanks       add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.tests       add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.corals      add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.reminders   add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.shares      add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.photo_trash add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  execute format('alter table public.push_subs   add column user_id uuid not null default %L references auth.users(id) on delete cascade', v_owner);
  -- histórico: já tinha user_id; completa as linhas antigas sem dono
  update public.audit_log set user_id = v_owner where user_id is null;
end $$;

-- daqui em diante, linha nova é sempre de quem está logado
alter table public.tanks       alter column user_id set default auth.uid();
alter table public.tests       alter column user_id set default auth.uid();
alter table public.corals      alter column user_id set default auth.uid();
alter table public.reminders   alter column user_id set default auth.uid();
alter table public.shares      alter column user_id set default auth.uid();
alter table public.photo_trash alter column user_id set default auth.uid();
alter table public.push_subs   alter column user_id set default auth.uid();
alter table public.audit_log   alter column user_id set not null;
alter table public.audit_log   add constraint audit_log_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

-- 2) aquário só pode receber itens da mesma conta (chave estrangeira ignora RLS, por isso a chave dupla)
alter table public.tanks add constraint tanks_id_user_key unique (id, user_id);
alter table public.tests     drop constraint tests_tank_id_fkey,     alter column tank_id drop default,
  add constraint tests_tank_user_fkey     foreign key (tank_id, user_id) references public.tanks(id, user_id) on delete cascade;
alter table public.corals    drop constraint corals_tank_id_fkey,    alter column tank_id drop default,
  add constraint corals_tank_user_fkey    foreign key (tank_id, user_id) references public.tanks(id, user_id) on delete cascade;
alter table public.reminders drop constraint reminders_tank_id_fkey, alter column tank_id drop default,
  add constraint reminders_tank_user_fkey foreign key (tank_id, user_id) references public.tanks(id, user_id) on delete cascade;
alter table public.shares    drop constraint shares_tank_id_fkey,
  add constraint shares_tank_user_fkey    foreign key (tank_id, user_id) references public.tanks(id, user_id) on delete cascade;

create index tanks_user_idx       on public.tanks(user_id);
create index tests_user_idx       on public.tests(user_id);
create index corals_user_idx      on public.corals(user_id);
create index reminders_user_idx   on public.reminders(user_id);
create index shares_user_idx      on public.shares(user_id);
create index photo_trash_user_idx on public.photo_trash(user_id);
create index push_subs_user_idx   on public.push_subs(user_id);
create index audit_log_user_idx   on public.audit_log(user_id, at desc);

-- 3) regras de acesso: cada conta só enxerga as próprias linhas
drop policy "owner all tanks"       on public.tanks;
drop policy "owner all tests"       on public.tests;
drop policy "owner all corals"      on public.corals;
drop policy reminders_owner         on public.reminders;
drop policy "owner all shares"      on public.shares;
drop policy "owner all photo_trash" on public.photo_trash;
drop policy push_subs_owner         on public.push_subs;
drop policy "owner reads log"       on public.audit_log;
create policy own_tanks       on public.tanks       for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_tests       on public.tests       for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_corals      on public.corals      for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_reminders   on public.reminders   for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_shares      on public.shares      for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- lixeira: só aceita fotos da própria pasta (a limpeza semanal apaga o arquivo; sem isso, uma conta poderia pôr foto de outra na lixeira)
create policy own_photo_trash on public.photo_trash for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (split_part(path, '/', 1) = (select auth.uid())::text
    or (split_part(path, '/', 1) = 'p' and (select public.is_owner()))));
create policy own_push_subs   on public.push_subs   for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_audit_log   on public.audit_log   for select to authenticated using (user_id = (select auth.uid()));

-- visitante sem login não escreve nada; ninguém do app esvazia tabela
revoke insert, update, delete, truncate on public.tanks, public.tests, public.corals, public.reminders,
  public.photo_trash, public.push_subs, public.audit_log, public.push_sent, public.push_vapid from anon;
revoke truncate on public.tanks, public.tests, public.corals, public.reminders, public.shares,
  public.photo_trash, public.push_subs, public.audit_log, public.push_sent, public.push_vapid from authenticated;
-- shares: o app nunca escolhe o dono (vem do login); user_id fica fora das colunas liberadas

-- 4) funções
-- histórico grava o dono da linha (não depende de quem chamou)
create or replace function private.audit_row() returns trigger language plpgsql security definer set search_path to '' as $function$
declare ent text := case tg_table_name when 'corals' then 'coral' when 'tests' then 'test' else 'tank' end;
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  d jsonb; nm text; ch jsonb; act text; tk text; rid text; uid uuid;
begin
  d := case when tg_op='DELETE' then o->'data' else n->'data' end;
  rid := case when tg_op='DELETE' then o->>'id' else n->>'id' end;
  uid := coalesce(((case when tg_op='DELETE' then o else n end)->>'user_id')::uuid, auth.uid());
  nm := case when ent='test' then concat_ws(' ', d->>'date', d->>'time') else d->>'name' end;
  tk := case when ent='tank' then rid when tg_op='DELETE' then o->>'tank_id' else n->>'tank_id' end;
  if tg_op='INSERT' then
    act := 'create';
    ch := case when ent='coral' then jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('group',d->'group','species',d->'species','origin',d->'origin','wish',d->'wish')))
               else jsonb_build_array(d - 'updatedAt') end;
    insert into public.audit_log(user_id,tank_id,entity,entity_id,name,action,changes) values (uid,tk,ent,rid,nm,act,ch);
  elsif tg_op='UPDATE' then
    ch := private.jdiff(o->'data', n->'data');
    act := 'update';
    if ent<>'tank' and (o->>'tank_id') is distinct from (n->>'tank_id') then
      ch := jsonb_build_array(jsonb_build_object('k','tank',
              'o',(select t.data->>'name' from public.tanks t where t.id=o->>'tank_id' and t.user_id=uid),
              'n',(select t.data->>'name' from public.tanks t where t.id=n->>'tank_id' and t.user_id=uid))) || ch;
      act := 'move';
    end if;
    if ent='coral' then
      if private.jnorm(o->'data'->'gone') is null and private.jnorm(n->'data'->'gone') is not null then act := 'remove';
      elsif private.jnorm(o->'data'->'gone') is not null and private.jnorm(n->'data'->'gone') is null then act := 'restore';
      end if;
    end if;
    if jsonb_array_length(ch)=0 then return null; end if;
    insert into public.audit_log(user_id,tank_id,entity,entity_id,name,action,changes) values (uid,tk,ent,rid,nm,act,ch);
  else
    -- conta sendo apagada: não grava histórico de linhas que vão sumir junto
    if not exists (select 1 from auth.users where id = uid) then return null; end if;
    insert into public.audit_log(user_id,tank_id,entity,entity_id,name,action,snapshot) values (uid,tk,ent,rid,nm,'delete',o->'data');
  end if;
  return null;
end $function$;

-- link compartilhado: também não deixa trocar o dono
create or replace function public.shares_guard_update() returns trigger language plpgsql set search_path to '' as $function$
begin
  if new.token is distinct from old.token or new.tank_id is distinct from old.tank_id or new.user_id is distinct from old.user_id
     or new.id is distinct from old.id or new.created_at is distinct from old.created_at then
    raise exception 'Só o conteúdo e o prazo do link podem mudar.' using errcode = '42501';
  end if;
  if old.expires_at is not null and old.expires_at <= now() then
    raise exception 'Este link já expirou e não pode ser reativado. Crie um link novo.' using errcode = '22023';
  end if;
  if new.expires_at is not null and new.expires_at <= now() then
    raise exception 'Escolha um prazo no futuro. Para cortar na hora, use Encerrar.' using errcode = '22023';
  end if;
  if new.scope is distinct from old.scope and new.pages is not distinct from old.pages then
    new.pages := null;
  end if;
  return new;
end $function$;

-- página pública do link: só dados do dono do link
create or replace function public.share_view(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare s public.shares; t public.tanks; res jsonb; pg text[]; full_c boolean; full_w boolean;
begin
  if p_token is null or length(p_token) < 24 or length(p_token) > 64 then return null; end if;
  select * into s from public.shares where token = p_token and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  select * into t from public.tanks where id = s.tank_id and user_id = s.user_id;
  if not found then return null; end if;
  pg := coalesce(s.pages, case s.scope when 'params' then array['parametros'] when 'inhabitants' then array['habitantes'] else array['parametros','habitantes'] end);
  full_c := 'habitantes' = any(pg); full_w := 'wishlist' = any(pg);
  res := jsonb_build_object('scope', s.scope, 'pages', to_jsonb(pg), 'expires_at', s.expires_at, 'tank', jsonb_build_object('id', t.id, 'data', t.data));
  res := res || jsonb_build_object('tests', case when pg && array['painel','parametros'] then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'data', x.data)) from public.tests x where x.tank_id = s.tank_id and x.user_id = s.user_id), '[]'::jsonb) else '[]'::jsonb end);
  res := res || jsonb_build_object('corals', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'data',
        case when (case when w then full_w else full_c end) then
          (c.data - 'paid' - 'maxPrice')
          || jsonb_build_object('frags', coalesce((select jsonb_agg(case when jsonb_typeof(f)='object' then f - 'price' else f end)
               from jsonb_array_elements(case when jsonb_typeof(c.data->'frags')='array' then c.data->'frags' else '[]'::jsonb end) f), '[]'::jsonb))
        else jsonb_strip_nulls(jsonb_build_object('group', c.data->'group', 'qty', c.data->'qty', 'wish', case when w then true end))
        end))
      from (select c0.*, coalesce((c0.data->'wish') = 'true'::jsonb, false) as w from public.corals c0 where c0.user_id = s.user_id) c
      where c.tank_id = s.tank_id
        and coalesce(jsonb_typeof(c.data->'gone'),'null') in ('null','boolean')
        and (c.data->'gone') is distinct from 'true'::jsonb
        and ((not c.w and (full_c or 'painel' = any(pg))) or (c.w and (full_w or 'painel' = any(pg))))), '[]'::jsonb));
  return res;
end $function$;

-- chave pública dos avisos: qualquer conta logada
create or replace function public.push_public_key() returns text language sql stable security definer set search_path to '' as $function$
  select case when (select auth.uid()) is not null then (select pub from public.push_vapid where id = 1) end; $function$;

-- aparelho para avisos: o mesmo celular pode trocar de conta; o endereço do aparelho passa para quem ativou por último
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_device text)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if (select auth.uid()) is null then raise exception 'login necessário' using errcode = '42501'; end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 2000 then raise exception 'endereço inválido' using errcode = '22023'; end if;
  insert into public.push_subs(endpoint, p256dh, auth, device, user_id, last_err)
  values (p_endpoint, p_p256dh, p_auth, p_device, (select auth.uid()), null)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device,
    user_id = excluded.user_id, last_err = null,
    last_ok = case when public.push_subs.user_id = excluded.user_id then public.push_subs.last_ok end;
end $function$;
revoke execute on function public.push_subscribe(text,text,text,text) from public, anon;
grant execute on function public.push_subscribe(text,text,text,text) to authenticated;

-- 5) fotos: cada conta grava só na própria pasta ({conta}/...); apaga e troca só arquivos que ela mesma subiu.
-- As fotos antigas do dono (pasta p/) continuam onde estão: o dono delas já é a conta dele.
-- A regra "p/ só para o dono" existe para o app antigo seguir funcionando até a versão nova entrar no ar.
drop policy "owner insert photos" on storage.objects;
drop policy "owner update photos" on storage.objects;
drop policy "owner delete photos" on storage.objects;
create policy photos_insert_own on storage.objects for insert to authenticated with check (
  bucket_id = 'photos' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or ((storage.foldername(name))[1] = 'p' and (select public.is_owner()))));
create policy photos_update_own on storage.objects for update to authenticated
  using (bucket_id = 'photos' and owner_id = (select auth.uid())::text)
  with check (bucket_id = 'photos' and owner_id = (select auth.uid())::text);
create policy photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner_id = (select auth.uid())::text);

-- 6) medição de uso: eventos novos do cadastro e do login (pedido de 14/12: toda função nova rastreável).
-- Só o nome da ação vai para usage_events; nunca e-mail nem conta. Mesmo corpo da v1.209, lista de nomes maior.
create or replace function public.log_events(p_device text, p_ctx jsonb, p_events jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare
  ok_events constant text[] := array['abriu_app','abriu_tela','lancou_teste','importou_icp','criou_lembrete','concluiu_lembrete',
    'adicionou_habitante','adicionou_wishlist','adicionou_foto','criou_link','ligou_avisos','viu_link',
    'criou_conta','senhas_diferentes','entrou','pediu_nova_senha','trocou_senha'];
  e jsonb; n integer := 0; t timestamptz; v_mine boolean := false;
  c_ver text := left(p_ctx->>'v', 12);   c_plat text := left(p_ctx->>'plat', 12); c_os text := left(p_ctx->>'os', 12);
  c_osv text := left(p_ctx->>'osv', 12); c_br text := left(p_ctx->>'br', 12);    c_inst text := left(p_ctx->>'inst', 12);
  c_scr text := left(p_ctx->>'scr', 12); c_model text := left(p_ctx->>'model', 40);
begin
  if p_device is null or p_device !~ '^[A-Za-z0-9_-]{16,40}$' then return 0; end if;
  if jsonb_typeof(p_events) <> 'array' then return 0; end if;
  if (select count(*) from usage_events where device = p_device and at > now() - interval '1 hour') > 600 then return 0; end if;
  begin v_mine := coalesce(public.is_owner(), false); exception when others then v_mine := false; end;
  for e in select * from jsonb_array_elements(p_events) limit 50 loop
    if not ((e->>'e') = any(ok_events)) then continue; end if;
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

commit;
