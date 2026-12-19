-- v1.254 · Código de 6 dígitos antes de alterar a senha.
-- A Supabase manda o código (auth.reauthenticate, modelo "Reauthentication") e guarda só o hash em auth.users.
-- O servidor de login só confere esse código em sessões com mais de 24 h (e só com "Secure password change" ligado),
-- então o app confere sempre aqui antes de salvar a senha nova. Cinco erros seguidos travam o código; é preciso pedir outro.
create table if not exists public.reauth_tries(
  user_id uuid primary key references auth.users(id) on delete cascade,
  sent_at timestamptz,
  n int not null default 0
);
alter table public.reauth_tries enable row level security; -- sem políticas: só a função mexe

create or replace function public.reauth_check(code text, done boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); em text; tok text; sent timestamptz; tries int; ok boolean;
begin
  if uid is null then return 'login'; end if;
  code := regexp_replace(coalesce(code,''),'\D','','g');
  select u.email, u.reauthentication_token, u.reauthentication_sent_at into em, tok, sent from auth.users u where u.id = uid;
  if coalesce(tok,'') = '' or sent is null or em is null then return 'none'; end if;
  if sent < now() - interval '1 hour' then return 'expired'; end if;
  insert into public.reauth_tries(user_id, sent_at, n) values (uid, sent, 0)
    on conflict (user_id) do update set sent_at = excluded.sent_at, n = case when public.reauth_tries.sent_at is distinct from excluded.sent_at then 0 else public.reauth_tries.n end
    returning n into tries;
  if tries >= 100 then return 'used'; end if;
  if tries >= 5 then return 'locked'; end if;
  ok := length(code) between 6 and 10 and tok = encode(sha224(convert_to(em || code, 'UTF8')), 'hex');
  if ok then
    if done then update public.reauth_tries set n = 100 where user_id = uid; end if;
    return 'ok';
  end if;
  update public.reauth_tries set n = n + 1 where user_id = uid returning n into tries;
  return case when tries >= 5 then 'locked' else 'wrong' end;
end $$;
revoke all on function public.reauth_check(text, boolean) from public, anon;
grant execute on function public.reauth_check(text, boolean) to authenticated;
