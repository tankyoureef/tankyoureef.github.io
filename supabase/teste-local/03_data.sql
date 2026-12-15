-- dados sintéticos com as mesmas contagens da produção (14/12)
set search_path = public, extensions;
insert into auth.users values ('028d19e5-6950-477a-bb65-de2a5d85e8a5','alvarodsz@gmail.com');
alter table public.tanks disable trigger audit_tanks; alter table public.corals disable trigger audit_corals; alter table public.tests disable trigger audit_tests;
insert into public.tanks values ('tank-principal','{"name":"Principal"}',0),('kmx299q1n2oz4','{"name":"Quarentena"}',2),('kmx28sp9gmt4k','{"name":"Display"}',1);
insert into public.corals select 'c'||g, jsonb_build_object('name','Coral '||g,'group','sps','qty',1,'paid',50,'wish',(g%7=0),'frags',jsonb_build_array(jsonb_build_object('id','f'||g,'price',10))), case when g<=31 then 'tank-principal' when g<=33 then 'kmx299q1n2oz4' else 'kmx28sp9gmt4k' end from generate_series(1,129) g;
insert into public.tests select 't'||g, jsonb_build_object('date','2026-12-01','kh',8), case when g<=12 then 'tank-principal' when g<=27 then 'kmx299q1n2oz4' else 'kmx28sp9gmt4k' end from generate_series(1,118) g;
alter table public.tanks enable trigger audit_tanks; alter table public.corals enable trigger audit_corals; alter table public.tests enable trigger audit_tests;
insert into public.audit_log(user_id,tank_id,entity,entity_id,action) select case when g<=32 then null else '028d19e5-6950-477a-bb65-de2a5d85e8a5'::uuid end, case when g%3=0 then 'tank-principal' else 'kmx28sp9gmt4k' end,'coral','c1','update' from generate_series(1,337) g;
insert into public.photo_trash(path,kind) select 'p/2026-12-12-x'||g||'.jpg', case when g<=3 then 'tank' else 'coral' end from generate_series(1,11) g;
insert into public.shares(tank_id,scope,pages,token) values ('kmx28sp9gmt4k','all',array['painel','parametros','habitantes','wishlist'],'TOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAA'),('kmx28sp9gmt4k','all',array['painel'],'TOKENBBBBBBBBBBBBBBBBBBBBBBBBBBBB');
insert into public.push_subs(endpoint,p256dh,auth) values ('https://push.example/1','x','y');
insert into public.push_vapid(pub,jwk) values ('PUBKEY','{}');
insert into storage.objects(bucket_id,name,owner,owner_id) select 'photos','p/2026-12-0'||(g%9)||'-o'||g||'.jpg','028d19e5-6950-477a-bb65-de2a5d85e8a5','028d19e5-6950-477a-bb65-de2a5d85e8a5' from generate_series(1,188) g;
