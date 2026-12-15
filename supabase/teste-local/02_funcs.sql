set search_path = public, extensions;
CREATE OR REPLACE FUNCTION private.jnorm(v jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO '' AS $function$
  select case when v is null or v='null'::jsonb or v='""'::jsonb or v='false'::jsonb then null else v end $function$;
CREATE OR REPLACE FUNCTION private.jdiff(o jsonb, n jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO '' AS $function$
declare k text; sk text; ov jsonb; nv jsonb; r jsonb := '[]'::jsonb; e jsonb; oe jsonb;
begin
  o := coalesce(o,'{}'::jsonb); n := coalesce(n,'{}'::jsonb);
  for k in select x from (select jsonb_object_keys(o) x union select jsonb_object_keys(n)) s order by 1 loop
    continue when k in ('updatedAt','history');
    ov := private.jnorm(o->k); nv := private.jnorm(n->k);
    continue when ov is not distinct from nv;
    if k in ('gallery','frags') then
      ov := coalesce(ov,'[]'::jsonb); nv := coalesce(nv,'[]'::jsonb);
      for e in select * from jsonb_array_elements(nv) loop
        oe := (select x from jsonb_array_elements(ov) x where x->>'id' = e->>'id' limit 1);
        if oe is null then
          r := r || jsonb_build_array(jsonb_build_object('k',k,'op','add','v', case when k='frags' then e - 'history' else e end));
        elsif k='frags' then
          for sk in select x from (select jsonb_object_keys(oe) x union select jsonb_object_keys(e) x) s order by 1 loop
            continue when sk in ('history','id');
            if sk='photos' then
              if private.jnorm(oe->'photos'->'blue') is distinct from private.jnorm(e->'photos'->'blue') then
                r := r || jsonb_build_array(jsonb_build_object('k','frag','id',e->>'id','label',e->>'label','f','photos.blue','o',oe->'photos'->'blue','n',e->'photos'->'blue')); end if;
              if private.jnorm(oe->'photos'->'white') is distinct from private.jnorm(e->'photos'->'white') then
                r := r || jsonb_build_array(jsonb_build_object('k','frag','id',e->>'id','label',e->>'label','f','photos.white','o',oe->'photos'->'white','n',e->'photos'->'white')); end if;
            elsif private.jnorm(oe->sk) is distinct from private.jnorm(e->sk) then
              r := r || jsonb_build_array(jsonb_build_object('k','frag','id',e->>'id','label',e->>'label','f',sk,'o',oe->sk,'n',e->sk));
            end if;
          end loop;
        elsif private.jnorm(oe - 'd') is distinct from private.jnorm(e - 'd') then
          r := r || jsonb_build_array(jsonb_build_object('k',k,'op','edit','o',oe,'n',e));
        end if;
      end loop;
      for e in select * from jsonb_array_elements(ov) loop
        if not exists (select 1 from jsonb_array_elements(nv) x where x->>'id' = e->>'id') then
          r := r || jsonb_build_array(jsonb_build_object('k',k,'op','del','v', case when k='frags' then e - 'history' else e end));
        end if;
      end loop;
    elsif jsonb_typeof(coalesce(ov,'{}'::jsonb))='object' and jsonb_typeof(coalesce(nv,'{}'::jsonb))='object' then
      for sk in select x from (select jsonb_object_keys(coalesce(ov,'{}'::jsonb)) x union select jsonb_object_keys(coalesce(nv,'{}'::jsonb))) s order by 1 loop
        if private.jnorm(ov->sk) is distinct from private.jnorm(nv->sk) then
          r := r || jsonb_build_array(jsonb_build_object('k',k||'.'||sk,'o',ov->sk,'n',nv->sk)); end if;
      end loop;
    else
      r := r || jsonb_build_array(jsonb_build_object('k',k,'o',ov,'n',nv));
    end if;
  end loop;
  return r;
end $function$;
CREATE OR REPLACE FUNCTION private.audit_row() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
declare ent text := case tg_table_name when 'corals' then 'coral' when 'tests' then 'test' else 'tank' end;
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  d jsonb; nm text; ch jsonb; act text; tk text; rid text;
begin
  d := case when tg_op='DELETE' then o->'data' else n->'data' end;
  rid := case when tg_op='DELETE' then o->>'id' else n->>'id' end;
  nm := case when ent='test' then concat_ws(' ', d->>'date', d->>'time') else d->>'name' end;
  tk := case when ent='tank' then rid when tg_op='DELETE' then o->>'tank_id' else n->>'tank_id' end;
  if tg_op='INSERT' then
    act := 'create';
    ch := case when ent='coral' then jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('group',d->'group','species',d->'species','origin',d->'origin','wish',d->'wish')))
               else jsonb_build_array(d - 'updatedAt') end;
    insert into public.audit_log(tank_id,entity,entity_id,name,action,changes) values (tk,ent,rid,nm,act,ch);
  elsif tg_op='UPDATE' then
    ch := private.jdiff(o->'data', n->'data');
    act := 'update';
    if ent<>'tank' and (o->>'tank_id') is distinct from (n->>'tank_id') then
      ch := jsonb_build_array(jsonb_build_object('k','tank',
              'o',(select t.data->>'name' from public.tanks t where t.id=o->>'tank_id'),
              'n',(select t.data->>'name' from public.tanks t where t.id=n->>'tank_id'))) || ch;
      act := 'move';
    end if;
    if ent='coral' then
      if private.jnorm(o->'data'->'gone') is null and private.jnorm(n->'data'->'gone') is not null then act := 'remove';
      elsif private.jnorm(o->'data'->'gone') is not null and private.jnorm(n->'data'->'gone') is null then act := 'restore';
      end if;
    end if;
    if jsonb_array_length(ch)=0 then return null; end if;
    insert into public.audit_log(tank_id,entity,entity_id,name,action,changes) values (tk,ent,rid,nm,act,ch);
  else
    insert into public.audit_log(tank_id,entity,entity_id,name,action,snapshot) values (tk,ent,rid,nm,'delete',o->'data');
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.backup_key_ok(k text) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $function$
  select coalesce(k is not null and length(k) > 0 and k = (select decrypted_secret from vault.decrypted_secrets where name = 'tankyou_backup_key'), false); $function$;
CREATE OR REPLACE FUNCTION public.push_key_ok(k text) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $function$
  select coalesce(k is not null and length(k) > 0 and k = (select decrypted_secret from vault.decrypted_secrets where name = 'tankyou_push_key'), false); $function$;
CREATE OR REPLACE FUNCTION public.shares_guard_update() RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $function$
begin
  if new.token is distinct from old.token or new.tank_id is distinct from old.tank_id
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
CREATE OR REPLACE FUNCTION public.share_view(p_token text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
declare s public.shares; t public.tanks; res jsonb; pg text[]; full_c boolean; full_w boolean;
begin
  if p_token is null or length(p_token) < 24 or length(p_token) > 64 then return null; end if;
  select * into s from public.shares where token = p_token and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  select * into t from public.tanks where id = s.tank_id;
  if not found then return null; end if;
  pg := coalesce(s.pages, case s.scope when 'params' then array['parametros'] when 'inhabitants' then array['habitantes'] else array['parametros','habitantes'] end);
  full_c := 'habitantes' = any(pg); full_w := 'wishlist' = any(pg);
  res := jsonb_build_object('scope', s.scope, 'pages', to_jsonb(pg), 'expires_at', s.expires_at, 'tank', jsonb_build_object('id', t.id, 'data', t.data));
  res := res || jsonb_build_object('tests', case when pg && array['painel','parametros'] then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'data', x.data)) from public.tests x where x.tank_id = s.tank_id), '[]'::jsonb) else '[]'::jsonb end);
  res := res || jsonb_build_object('corals', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'data',
        case when (case when w then full_w else full_c end) then
          (c.data - 'paid' - 'maxPrice')
          || jsonb_build_object('frags', coalesce((select jsonb_agg(case when jsonb_typeof(f)='object' then f - 'price' else f end)
               from jsonb_array_elements(case when jsonb_typeof(c.data->'frags')='array' then c.data->'frags' else '[]'::jsonb end) f), '[]'::jsonb))
        else jsonb_strip_nulls(jsonb_build_object('group', c.data->'group', 'qty', c.data->'qty', 'wish', case when w then true end))
        end))
      from (select c0.*, coalesce((c0.data->'wish') = 'true'::jsonb, false) as w from public.corals c0) c
      where c.tank_id = s.tank_id
        and coalesce(jsonb_typeof(c.data->'gone'),'null') in ('null','boolean')
        and (c.data->'gone') is distinct from 'true'::jsonb
        and ((not c.w and (full_c or 'painel' = any(pg))) or (c.w and (full_w or 'painel' = any(pg))))), '[]'::jsonb));
  return res;
end $function$;
CREATE OR REPLACE FUNCTION public.push_public_key() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
  select case when (select public.is_owner()) then (select pub from public.push_vapid where id = 1) end; $function$;

create trigger audit_corals after insert or delete or update on public.corals for each row execute function private.audit_row();
create trigger audit_tests after insert or delete or update on public.tests for each row execute function private.audit_row();
create trigger audit_tanks after insert or delete or update of data on public.tanks for each row execute function private.audit_row();
create trigger shares_guard_update before update on public.shares for each row execute function public.shares_guard_update();

create policy "owner reads log" on public.audit_log for select to authenticated using ((select is_owner()));
create policy "owner all corals" on public.corals for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy "owner all photo_trash" on public.photo_trash for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy push_subs_owner on public.push_subs for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy reminders_owner on public.reminders for all to public using ((select is_owner())) with check ((select is_owner()));
create policy "owner all shares" on public.shares for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy "owner all tanks" on public.tanks for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy "owner all tests" on public.tests for all to authenticated using ((select is_owner())) with check ((select is_owner()));
create policy "owner delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select is_owner()));
create policy "owner insert photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select is_owner()));
create policy "owner update photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and (select is_owner()));
revoke execute on function public.is_owner(), public.push_public_key(), public.backup_key_ok(text), public.push_key_ok(text) from public, anon;
