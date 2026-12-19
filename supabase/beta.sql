-- v1.250 · TY-002 Beta fechado. Backup e desfazer em /mnt/project-files/backups/antes-beta-2026-12-18/ (fora do repositório).
-- 1) Estatísticas: aparelho de quem aceitou o beta manda ctx.beta = "1" (uso.js); fica na coluna beta, sem nome nem e-mail.
alter table public.usage_events add column if not exists beta boolean not null default false;

CREATE OR REPLACE FUNCTION public.log_events(p_device text, p_ctx jsonb, p_events jsonb)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  -- v1.211: qualquer nome no formato certo é aceito, para telas e features novas contarem sem mudar o banco.
  -- 18/12 (base segura): trava geral de 5.000 registros por hora, somando todos os aparelhos (maior hora real até hoje: 175).
  -- v1.250: ctx.beta = "1" marca aparelho de quem participa do beta fechado.
  e jsonb; n integer := 0; t timestamptz; v_mine boolean := false;
  c_ver text := left(p_ctx->>'v', 12);   c_plat text := left(p_ctx->>'plat', 12); c_os text := left(p_ctx->>'os', 12);
  c_osv text := left(p_ctx->>'osv', 12); c_br text := left(p_ctx->>'br', 12);    c_inst text := left(p_ctx->>'inst', 12);
  c_scr text := left(p_ctx->>'scr', 12); c_model text := left(p_ctx->>'model', 40);
  c_beta boolean := coalesce(p_ctx->>'beta', '') = '1';
begin
  if p_device is null or p_device !~ '^[A-Za-z0-9_-]{16,40}$' then return 0; end if;
  if jsonb_typeof(p_events) <> 'array' then return 0; end if;
  if (select count(*) from usage_events where device = p_device and at > now() - interval '1 hour') > 600 then return 0; end if;
  if (select count(*) from usage_events where at > now() - interval '1 hour') > 5000 then return 0; end if;
  begin v_mine := coalesce(public.is_owner(), false); exception when others then v_mine := false; end;
  for e in select * from jsonb_array_elements(p_events) limit 50 loop
    if coalesce(e->>'e','') !~ '^[a-z][a-z0-9_]{2,30}$' then continue; end if;
    begin t := (e->>'t')::timestamptz; exception when others then t := null; end;
    if t is null or t > now() + interval '5 minutes' or t < now() - interval '7 days' then t := now(); end if;
    insert into usage_events(at, device, event, detail, app_version, plat, os, os_version, browser, inst, screen, model, mine, beta)
    values (t, p_device, e->>'e', nullif(left(regexp_replace(coalesce(e->>'d',''), '[^a-z0-9_]', '', 'g'), 24), ''),
            c_ver, c_plat, c_os, c_osv, c_br, c_inst, c_scr, c_model, v_mine, c_beta);
    n := n + 1;
  end loop;
  return n;
end $function$;

-- 2) "Minha opinião" do beta entra em reports como kind 'opiniao' (mesmas regras de acesso dos reportes).
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind = any (array['bug','info','ideia','opiniao']));

-- 3) Critérios de sucesso do beta para a página Uso do app (só o dono). Só contagens; nenhum nome, e-mail ou conteúdo sai daqui.
create or replace function public.beta_summary() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb; me text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if not coalesce(public.is_owner(), false) then return null; end if;
  with bu as (select id, raw_user_meta_data m from auth.users
              where (raw_user_meta_data ? 'beta' or raw_user_meta_data ? 'beta_inv') and lower(coalesce(email,'')) <> me),
  dev as (select device, min(at) first_at, max(at) last_at from usage_events where beta and not mine group by device),
  ev as (select e.device, e.event, e.detail, e.at, d.first_at from usage_events e join dev d using (device) where e.beta and not e.mine)
  select jsonb_build_object(
    'convidados', (select count(*) from bu),
    'aceitaram',  (select count(*) from bu where coalesce(m->'beta'->>'ok','') <> ''),
    'recusaram',  (select count(*) from bu where coalesce(m->'beta'->>'no','') <> ''),
    'aparelhos',  (select count(*) from dev),
    'onb',        (select count(distinct device) from ev where event = 'abriu_tela' and detail = 'onb_pronto'),
    'dia1',       (select count(distinct device) from ev where event in ('lancou_teste','adicionou_habitante') and at < first_at + interval '1 day'),
    'base7',      (select count(*) from dev where first_at < now() - interval '7 days'),
    'volta7',     (select count(*) from dev where first_at < now() - interval '7 days' and last_at >= first_at + interval '7 days'),
    'opinioes',   (select count(*) from reports rp join bu on bu.id = rp.user_id where rp.kind = 'opiniao'),
    'nota',       (select round(avg((rp.ctx->>'nota')::numeric), 1) from reports rp join bu on bu.id = rp.user_id where rp.kind = 'opiniao' and rp.ctx->>'nota' ~ '^[0-9]{1,2}$'),
    'abertos',    (select count(*) from reports rp join bu on bu.id = rp.user_id where rp.kind <> 'opiniao' and rp.status = 'novo')
  ) into r;
  return r;
end $$;
revoke all on function public.beta_summary() from public, anon;
grant execute on function public.beta_summary() to authenticated;
