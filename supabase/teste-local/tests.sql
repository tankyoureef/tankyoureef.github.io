\set ON_ERROR_STOP 1
set search_path = public, extensions;
insert into auth.users values ('11111111-1111-1111-1111-111111111111','outra@teste.com');
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not c then raise exception 'FALHOU: %', msg; end if; raise notice 'ok: %', msg; end $$;
-- contagens e dono
select pg_temp.ok((select count(*) from tanks where user_id='028d19e5-6950-477a-bb65-de2a5d85e8a5')=3,'3 aquários do dono');
select pg_temp.ok((select count(*) from corals where user_id='028d19e5-6950-477a-bb65-de2a5d85e8a5')=129,'129 habitantes do dono');
select pg_temp.ok((select count(*) from tests where user_id='028d19e5-6950-477a-bb65-de2a5d85e8a5')=118,'118 testes do dono');
select pg_temp.ok((select count(*) from audit_log where user_id is null)=0 and (select count(*) from audit_log)=337,'histórico 337, todos com dono');
select pg_temp.ok((select count(*) from photo_trash)=11 and (select count(*) from shares)=2 and (select count(*) from push_subs)=1,'lixeira, links e aparelho intactos');
select pg_temp.ok((select count(*) from storage.objects)=188,'188 fotos no lugar');

-- dono logado
set role authenticated;
select set_config('request.jwt.claims','{"sub":"028d19e5-6950-477a-bb65-de2a5d85e8a5","email":"alvarodsz@gmail.com","role":"authenticated"}',false);
select pg_temp.ok((select count(*) from corals)=129,'dono vê os 129');
select pg_temp.ok((select count(*) from audit_log)=337,'dono vê o histórico');
update corals set data = data || '{"name":"Coral 1 editado"}' where id='c1';
select pg_temp.ok((select count(*) from audit_log where entity_id='c1' and changes::text like '%editado%' and user_id='028d19e5-6950-477a-bb65-de2a5d85e8a5')=1,'edição do dono vai pro histórico com dono');
insert into corals(id,data,tank_id) values ('cnovo','{"name":"Novo"}','kmx28sp9gmt4k');
select pg_temp.ok((select user_id from corals where id='cnovo')='028d19e5-6950-477a-bb65-de2a5d85e8a5','linha nova pega o dono do login');
select pg_temp.ok(push_public_key()='PUBKEY','dono recebe chave de avisos');
insert into storage.objects(bucket_id,name,owner_id) values ('photos','p/2026-12-14-velho.jpg','028d19e5-6950-477a-bb65-de2a5d85e8a5');
select pg_temp.ok(true,'app antigo do dono ainda sobe foto em p/');
insert into storage.objects(bucket_id,name,owner_id) values ('photos','028d19e5-6950-477a-bb65-de2a5d85e8a5/p/novo.jpg','028d19e5-6950-477a-bb65-de2a5d85e8a5');
select pg_temp.ok(true,'app novo do dono sobe foto na pasta dele');

-- outra conta
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","email":"outra@teste.com","role":"authenticated"}',false);
select pg_temp.ok((select count(*) from tanks)+(select count(*) from corals)+(select count(*) from tests)+(select count(*) from audit_log)+(select count(*) from shares)+(select count(*) from photo_trash)+(select count(*) from push_subs)+(select count(*) from reminders)=0,'outra conta não vê nada do dono');
update corals set data='{}' where id='c2';
delete from tests where id='t1';
reset role; select pg_temp.ok((select data->>'name' from corals where id='c2')='Coral 2' and exists(select 1 from tests where id='t1'),'outra conta não muda nem apaga nada do dono'); set role authenticated;
insert into tanks(id,data) values ('tb1','{"name":"Meu nano"}');
insert into corals(id,data,tank_id) values ('cb1','{"name":"Zoa"}','tb1');
insert into tests(id,data,tank_id) values ('tb1t','{"kh":7}','tb1');
select pg_temp.ok((select count(*) from corals)=1 and (select count(*) from audit_log)=3,'outra conta cria aquário, habitante e teste e vê o próprio histórico');
select pg_temp.ok(push_public_key()='PUBKEY','outra conta recebe chave de avisos');
do $$ begin insert into corals(id,data,tank_id) values ('cb2','{}','kmx28sp9gmt4k'); raise exception 'FALHOU: entrou no aquário do dono'; exception when foreign_key_violation then raise notice 'ok: não põe habitante no aquário do dono'; end $$;
do $$ begin insert into corals(id,data,tank_id,user_id) values ('cb3','{}','kmx28sp9gmt4k','028d19e5-6950-477a-bb65-de2a5d85e8a5'); raise exception 'FALHOU: gravou em nome do dono'; exception when insufficient_privilege then raise notice 'ok: não grava em nome do dono'; end $$;
do $$ begin insert into corals(id,data,tank_id) values ('c5','{}','tb1') on conflict (id) do update set data=excluded.data; raise exception 'FALHOU: sobrescreveu id do dono'; exception when insufficient_privilege then raise notice 'ok: id repetido não sobrescreve item do dono'; end $$;
do $$ begin update corals set tank_id='kmx28sp9gmt4k' where id='cb1'; raise exception 'FALHOU: moveu pro aquário do dono'; exception when foreign_key_violation then raise notice 'ok: não move habitante pro aquário do dono'; end $$;
insert into shares(tank_id,scope,pages,token) values ('tb1','all',array['painel','habitantes'],'TOKENCCCCCCCCCCCCCCCCCCCCCCCCCCCC');
do $$ begin insert into shares(tank_id,scope) values ('kmx28sp9gmt4k','all'); raise exception 'FALHOU: link do aquário do dono'; exception when foreign_key_violation then raise notice 'ok: não cria link do aquário do dono'; end $$;
do $$ begin update shares set user_id='028d19e5-6950-477a-bb65-de2a5d85e8a5'; raise exception 'FALHOU'; exception when insufficient_privilege then raise notice 'ok: não troca dono do link'; end $$;
-- fotos
insert into storage.objects(bucket_id,name,owner_id) values ('photos','11111111-1111-1111-1111-111111111111/p/a.jpg','11111111-1111-1111-1111-111111111111');
select pg_temp.ok(true,'outra conta sobe foto na própria pasta');
do $$ begin insert into storage.objects(bucket_id,name,owner_id) values ('photos','p/x.jpg','11111111-1111-1111-1111-111111111111'); raise exception 'FALHOU: subiu em p/'; exception when insufficient_privilege then raise notice 'ok: outra conta não sobe em p/'; end $$;
do $$ begin insert into storage.objects(bucket_id,name,owner_id) values ('photos','028d19e5-6950-477a-bb65-de2a5d85e8a5/p/x.jpg','11111111-1111-1111-1111-111111111111'); raise exception 'FALHOU'; exception when insufficient_privilege then raise notice 'ok: outra conta não sobe na pasta do dono'; end $$;
delete from storage.objects where name like 'p/%';
update storage.objects set name = name where name like 'p/%';
reset role; select pg_temp.ok((select count(*) from storage.objects where name like 'p/%')=189,'outra conta não apaga nem troca foto do dono'); set role authenticated;
-- avisos: mesmo celular troca de conta
select push_subscribe('https://push.example/1','a','b','iPhone');
reset role;
select pg_temp.ok((select user_id from push_subs where endpoint='https://push.example/1')='11111111-1111-1111-1111-111111111111' and (select count(*) from push_subs)=1,'celular passa para a conta que ativou por último');
-- links públicos
set role anon; select set_config('request.jwt.claims','{"role":"anon"}',false);
select pg_temp.ok(jsonb_array_length(share_view('TOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAA')->'corals')=97,'link do dono mostra os 97 do Display (96 + 1 novo)');
select pg_temp.ok(share_view('TOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAA')->'corals'->0->'data'->'paid' is null,'link continua sem valores pagos');
select pg_temp.ok(jsonb_array_length(share_view('TOKENCCCCCCCCCCCCCCCCCCCCCCCCCCCC')->'corals')=1 and share_view('TOKENCCCCCCCCCCCCCCCCCCCCCCCCCCCC')->'tank'->'data'->>'name'='Meu nano','link da outra conta mostra só o dela');
do $$ begin insert into tanks(id,data) values ('x','{}'); raise exception 'FALHOU'; exception when insufficient_privilege then raise notice 'ok: visitante não grava'; end $$;
reset role;
-- apagar a outra conta leva tudo junto
delete from auth.users where id='11111111-1111-1111-1111-111111111111';
select pg_temp.ok((select count(*) from tanks where id='tb1')+(select count(*) from corals where id='cb1')+(select count(*) from shares where tank_id='tb1')+(select count(*) from audit_log where user_id='11111111-1111-1111-1111-111111111111')+(select count(*) from push_subs)=0,'apagar conta leva aquários, itens, links, histórico e aparelhos');
select pg_temp.ok((select count(*) from corals)=130 and (select count(*) from tests)=118,'dados do dono intactos no fim');
-- lixeira só aceita fotos da própria pasta
insert into auth.users values ('22222222-2222-2222-2222-222222222222','tres@teste.com');
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
insert into photo_trash(path) values ('22222222-2222-2222-2222-222222222222/p/x.jpg');
do $$ begin insert into photo_trash(path) values ('p/2026-12-01-o1.jpg'); raise exception 'FALHOU'; exception when insufficient_privilege then raise notice 'ok: não põe foto antiga do dono na lixeira'; end $$;
do $$ begin insert into photo_trash(path) values ('028d19e5-6950-477a-bb65-de2a5d85e8a5/p/novo.jpg'); raise exception 'FALHOU'; exception when insufficient_privilege then raise notice 'ok: não põe foto do dono na lixeira'; end $$;
select set_config('request.jwt.claims','{"sub":"028d19e5-6950-477a-bb65-de2a5d85e8a5","email":"alvarodsz@gmail.com","role":"authenticated"}',false);
insert into photo_trash(path) values ('p/2026-12-01-o2.jpg'),('028d19e5-6950-477a-bb65-de2a5d85e8a5/p/y.jpg');
select pg_temp.ok(true,'dono põe na lixeira fotos antigas e novas');
reset role;
