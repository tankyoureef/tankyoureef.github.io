-- Tank You: convidar aquarista (aquários de uma conta cuidados por várias pessoas).
-- NÃO APLICAR antes do "Publicar". Antes de rodar: backup completo (tabelas + fotos).
-- Roda numa transação só: ou tudo entra, ou nada muda. O app antigo continua funcionando depois dela
-- (para quem não tem convidados nada muda: as regras novas só somam acesso, nunca tiram).
--
-- Ideia: os dados continuam sendo do dono (user_id = dono do aquário). A tabela members diz quem mais pode
-- mexer em quais aquários de um dono. Tudo o que o convidado cria num aquário do dono fica com o dono.
--   - Convidado ativo: vê e edita tudo nos aquários liberados (testes, habitantes, alvos, parâmetros, lembretes,
--     links), convida outras pessoas para esses aquários. Não apaga o aquário inteiro (só o dono).
--   - Dono (administrador): vê e muda todos os convites, inclusive os feitos por convidados.
--   - Convidado: muda só os convites que ele mesmo fez.
--   - Histórico: cada linha guarda quem fez (by_user).
begin;

grant usage on schema private to authenticated;

-- 1) quem cuida de quê
create table public.members(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,      -- dono da conta (administrador)
  member_id uuid references auth.users(id) on delete cascade,              -- preenchido quando a pessoa aceita
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  nome text check (length(nome) <= 60),
  invited_by uuid references auth.users(id) on delete set null,
  status text not null default 'enviado' check (status in ('enviado','ativo','suspenso')),
  all_tanks boolean not null default true,                                 -- true = todos, inclusive os que o dono criar depois
  tank_ids text[] not null default '{}',
  owner_label text,                                                        -- como o dono aparece para o convidado
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  sent_at timestamptz
);
create unique index members_owner_email on public.members(owner_id, lower(email));
create index members_member on public.members(member_id) where member_id is not null;
alter table public.members enable row level security;

-- 2) funções de acesso (usadas nas regras)
create function private.can_access(p_tank text, p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() = p_owner or exists (
    select 1 from public.members m
    where m.owner_id = p_owner and m.member_id = auth.uid() and m.status = 'ativo'
      and (m.all_tanks or p_tank = any(m.tank_ids)))
$$;
create function private.is_member_of(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.owner_id = p_owner and m.member_id = auth.uid() and m.status = 'ativo')
$$;
create function private.is_member_of_folder(p_folder text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.owner_id::text = p_folder and m.member_id = auth.uid() and m.status = 'ativo')
$$;
revoke all on function private.can_access(text,uuid), private.is_member_of(uuid), private.is_member_of_folder(text) from public;
grant execute on function private.can_access(text,uuid), private.is_member_of(uuid), private.is_member_of_folder(text) to authenticated;

-- 3) convites: quem vê
--    dono vê os da conta dele; convidado ativo vê os da mesma conta; quem foi convidado vê o próprio convite pendente
create policy members_read on public.members for select to authenticated using (
  owner_id = (select auth.uid())
  or member_id = (select auth.uid())
  or (select private.is_member_of(owner_id))
  or (member_id is null and status = 'enviado' and lower(email) = lower((select auth.jwt()) ->> 'email')));
-- escrita só pelas funções abaixo (e pela função do servidor que manda o e-mail)

-- 4) aquários: convidado ativo vê e edita os liberados; não apaga e não cria aquário na conta do dono
create policy member_tanks_read on public.tanks for select to authenticated using ((select private.can_access(id, user_id)));
create policy member_tanks_edit on public.tanks for update to authenticated using ((select private.can_access(id, user_id))) with check ((select private.can_access(id, user_id)));
-- a ordem dos aquários e o dono não mudam pela mão de convidado
create function private.tanks_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  new.user_id := old.user_id;
  if auth.uid() is distinct from old.user_id then new.position := old.position; end if;
  return new;
end $$;
create trigger tanks_guard before update on public.tanks for each row execute function private.tanks_guard();

-- 5) testes, habitantes, lembretes e links: tudo nos aquários liberados
create policy member_tests on public.tests for all to authenticated using ((select private.can_access(tank_id, user_id))) with check ((select private.can_access(tank_id, user_id)));
create policy member_corals on public.corals for all to authenticated using ((select private.can_access(tank_id, user_id))) with check ((select private.can_access(tank_id, user_id)));
create policy member_reminders on public.reminders for all to authenticated using ((select private.can_access(tank_id, user_id))) with check ((select private.can_access(tank_id, user_id)));
create policy member_shares on public.shares for all to authenticated using ((select private.can_access(tank_id, user_id))) with check ((select private.can_access(tank_id, user_id)));
-- o que o convidado cria (ou move) num aquário do dono fica com o dono
create function private.row_owner() returns trigger language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if new.tank_id is null then return new; end if;
  select t.user_id into o from public.tanks t where t.id = new.tank_id;
  if o is not null and o is distinct from new.user_id and private.can_access(new.tank_id, o) then new.user_id := o; end if;
  return new;
end $$;
create trigger row_owner before insert or update of tank_id on public.tests for each row execute function private.row_owner();
create trigger row_owner before insert or update of tank_id on public.corals for each row execute function private.row_owner();
create trigger row_owner before insert or update of tank_id on public.reminders for each row execute function private.row_owner();
create trigger row_owner before insert on public.shares for each row execute function private.row_owner();
-- links: quem criou
alter table public.shares add column created_by uuid default auth.uid() references auth.users(id) on delete set null;

-- 6) histórico: quem fez, e o convidado vê o histórico dos aquários liberados
alter table public.audit_log add column by_user uuid default auth.uid();
create policy member_audit_log on public.audit_log for select to authenticated using ((select private.can_access(tank_id, user_id)));

-- 7) fotos: convidado sobe e tira fotos na pasta do dono
create policy photos_insert_member on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (select private.is_member_of_folder((storage.foldername(name))[1])));
create function private.trash_owner() returns trigger language plpgsql security definer set search_path = '' as $$
declare f text := split_part(new.path, '/', 1);
begin
  if f <> coalesce(auth.uid()::text, '') and private.is_member_of_folder(f) then new.user_id := f::uuid; end if;
  return new;
end $$;
create trigger trash_owner before insert on public.photo_trash for each row execute function private.trash_owner();
create policy member_photo_trash on public.photo_trash for all to authenticated
  using ((select private.is_member_of(user_id)))
  with check ((select private.is_member_of(user_id)) and split_part(path, '/', 1) = user_id::text);

-- 8) ações do app (cada uma confere quem pode)
-- pode mexer neste convite: o dono, ou quem convidou (se ainda está ativo na conta)
create function private.can_manage(m public.members) returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() = m.owner_id or (auth.uid() = m.invited_by and private.is_member_of(m.owner_id))
$$;
-- aquários que eu posso dar a outra pessoa (do dono p_owner): null = todos
create function private.my_scope(p_owner uuid) returns text[] language sql stable security definer set search_path = '' as $$
  select case when auth.uid() = p_owner then null
    else (select case when m.all_tanks then null else m.tank_ids end from public.members m
          where m.owner_id = p_owner and m.member_id = auth.uid() and m.status = 'ativo') end
$$;

-- criar convite (chamada pela função do servidor "convidar", com o login de quem convida)
create function public.member_invite(p_owner uuid, p_email text, p_nome text, p_all boolean, p_tanks text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); sc text[]; m public.members; e text := lower(trim(p_email)); ex boolean; lbl text; tk text[];
begin
  if me is null then raise exception 'Entre na sua conta.' using errcode = '42501'; end if;
  if not (me = p_owner or private.is_member_of(p_owner)) then raise exception 'Você não cuida destes aquários.' using errcode = '42501'; end if;
  if e = lower(coalesce(auth.jwt() ->> 'email', '')) then raise exception 'Este e-mail é o seu.' using errcode = '22023'; end if;
  if e = (select lower(u.email) from auth.users u where u.id = p_owner) then raise exception 'Esta pessoa é a dona destes aquários.' using errcode = '22023'; end if;
  sc := private.my_scope(p_owner);
  tk := coalesce(p_tanks, '{}');
  if not p_all and cardinality(tk) = 0 then raise exception 'Escolha pelo menos um aquário.' using errcode = '22023'; end if;
  if p_all and sc is not null then raise exception 'Você só pode liberar os aquários que você cuida.' using errcode = '42501'; end if;
  if not p_all and (sc is not null and not tk <@ sc) then raise exception 'Você só pode liberar os aquários que você cuida.' using errcode = '42501'; end if;
  if not p_all and exists (select 1 from unnest(tk) x where not exists (select 1 from public.tanks t where t.id = x and t.user_id = p_owner)) then
    raise exception 'Aquário não encontrado.' using errcode = '22023'; end if;
  if exists (select 1 from public.members x where x.owner_id = p_owner and lower(x.email) = e) then
    raise exception 'Esta pessoa já foi convidada. Para mudar o acesso, toque no nome dela.' using errcode = '23505'; end if;
  select coalesce(nullif(u.raw_user_meta_data ->> 'nome', ''), u.email) into lbl from auth.users u where u.id = p_owner;
  insert into public.members(owner_id, email, nome, invited_by, all_tanks, tank_ids, owner_label, sent_at)
    values (p_owner, e, nullif(trim(p_nome), ''), me, p_all, case when p_all then '{}' else tk end, lbl, now()) returning * into m;
  ex := exists (select 1 from auth.users u where lower(u.email) = e);
  return jsonb_build_object('id', m.id, 'existing', ex, 'owner_label', lbl,
    'tanks', (select coalesce(jsonb_agg(t.data ->> 'name' order by t.position), '[]') from public.tanks t where t.user_id = p_owner and (p_all or t.id = any(tk))));
end $$;

-- mudar acesso, suspender ou reativar
create function public.member_set(p_id uuid, p_all boolean, p_tanks text[], p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.members; sc text[]; tk text[] := coalesce(p_tanks, '{}');
begin
  select * into m from public.members where id = p_id for update;
  if not found or not private.can_manage(m) then raise exception 'Você não pode mudar este convite.' using errcode = '42501'; end if;
  if p_status is not null then
    if p_status not in ('ativo','suspenso') or m.status = 'enviado' then raise exception 'Este convite ainda não foi aceito.' using errcode = '22023'; end if;
    update public.members set status = p_status, updated_at = now() where id = p_id;
  end if;
  if p_all is not null then
    sc := private.my_scope(m.owner_id);
    if not p_all and cardinality(tk) = 0 then raise exception 'Escolha pelo menos um aquário.' using errcode = '22023'; end if;
    if (p_all and sc is not null) or (not p_all and sc is not null and not tk <@ sc) then
      raise exception 'Você só pode liberar os aquários que você cuida.' using errcode = '42501'; end if;
    update public.members set all_tanks = p_all, tank_ids = case when p_all then '{}' else tk end, updated_at = now() where id = p_id;
  end if;
end $$;

-- remover de vez (os dados continuam com o dono)
create function public.member_remove(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare m public.members;
begin
  select * into m from public.members where id = p_id for update;
  if not found or not (private.can_manage(m) or m.member_id = auth.uid()) then raise exception 'Você não pode remover este convite.' using errcode = '42501'; end if;
  delete from public.members where id = p_id;
end $$;

-- aceitar ou recusar um convite que chegou para o meu e-mail
create function public.invite_answer(p_id uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare m public.members;
begin
  select * into m from public.members where id = p_id for update;
  if not found or m.member_id is not null or m.status <> 'enviado' or lower(m.email) <> lower(coalesce(auth.jwt() ->> 'email', '')) or m.owner_id = auth.uid() then
    raise exception 'Convite não encontrado.' using errcode = '22023'; end if;
  if p_accept then update public.members set member_id = auth.uid(), status = 'ativo', accepted_at = now(), updated_at = now() where id = p_id;
  else delete from public.members where id = p_id; end if;
end $$;

revoke all on function public.member_invite(uuid,text,text,boolean,text[]), public.member_set(uuid,boolean,text[],text),
  public.member_remove(uuid), public.invite_answer(uuid,boolean) from public, anon;
grant execute on function public.member_invite(uuid,text,text,boolean,text[]), public.member_set(uuid,boolean,text[],text),
  public.member_remove(uuid), public.invite_answer(uuid,boolean) to authenticated;
revoke all on function private.can_manage(public.members), private.my_scope(uuid) from public;

grant select on public.members to authenticated;
revoke insert, update, delete on public.members from anon, authenticated;


-- 9) para a função "convidar": a pessoa já tem conta? (só o servidor chama)
create function public.ty_user_exists(p_email text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where lower(u.email) = lower(trim(p_email)))
$$;
revoke all on function public.ty_user_exists(text) from public, anon, authenticated;
grant execute on function public.ty_user_exists(text) to service_role;

commit;
