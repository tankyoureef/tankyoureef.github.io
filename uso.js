/* Estatísticas de uso anônimas (proposta de 14/12/2026).
   - Cada aparelho tem um código aleatório (ty-dev), criado aqui, sem ligação com e-mail, conta ou user_id.
   - Só sai o nome da ação (lista fixa) e dados do aparelho: sistema, versão, navegador, se é app instalado, faixa de tela e modelo (quando o aparelho informa).
   - Nada do que a pessoa cadastra sai daqui: nomes, valores, textos e fotos ficam de fora.
   - Os eventos ficam numa fila no aparelho e vão em lote (a cada 30 s, ao sair do app ou ao voltar a internet). Sem internet, esperam.
   - Desligar em Conta > Privacidade > Enviar estatísticas de uso (com confirmação) apaga a fila e para de registrar (ty-stats = "0").
   - Página "Uso do app" (#uso): só para o dono; lê a função usage_summary. */
(function(){
  "use strict";
  const K_DEV="ty-dev", K_Q="ty-evq", K_ON="ty-stats", K_ADM="ty-uso-adm", MAXQ=300;
  /* Rastreio automático (pedido do Álvaro, 14/12): toda tela nova conta sozinha (abriu_tela, pela route()), todo botão com data-act
     conta sozinho (toque, pelo despachante de ações) e todo registro novo no banco conta sozinho (lancou_teste, criou_lembrete…
     ou novo_registro para coleções novas). Uma feature nova não precisa de nenhuma linha a mais para aparecer na página Uso do app;
     nomes bonitos em NAMES, SCR e TAP são opcionais (sem nome, a página mostra o código em texto legível).
     Nome de evento: letras minúsculas, números e _, de 3 a 31 caracteres. */
  const EVOK=/^[a-z][a-z0-9_]{2,30}$/, TAP_SKIP=new Set(["bgclose","close","drclose","fsclose","lgclose","usodays","usomine"]);
  const ls={ get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }, del(k){ try{ localStorage.removeItem(k); }catch(e){} } };
  let sb=null, ver="", timer=null, busy=false, stopped=false, lastView="", hiddenAt=0, extra={};
  let q=(()=>{ try{ const a=JSON.parse(ls.get(K_Q)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } })();
  const isOn=()=>ls.get(K_ON)!=="0";
  function dev(){ let d=ls.get(K_DEV); if(d&&/^[A-Za-z0-9_-]{16,40}$/.test(d)) return d;
    const b=new Uint8Array(16); (window.crypto||{}).getRandomValues?crypto.getRandomValues(b):b.forEach((_,i)=>b[i]=Math.random()*256|0);
    d=btoa(String.fromCharCode.apply(null,b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); ls.set(K_DEV,d); return d; }
  /* aparelho: lido do navegador, sem pedir nada à pessoa */
  function ctx(){ const ua=navigator.userAgent||"", c={v:ver};
    const ipad=/iPad/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    if(/Android/i.test(ua)){ c.plat="android"; c.os="android"; const m=ua.match(/Android\s+([\d.]+)/i); if(m) c.osv=m[1].split(".")[0];
      const mm=ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?\)/i); if(mm&&mm[1]&&mm[1]!=="K"&&!/^wv$|^Linux/i.test(mm[1])) c.model=mm[1].trim(); }
    else if(/iPhone|iPod/.test(ua)||ipad){ c.plat=ipad?"ipad":"iphone"; c.os="ios"; const m=ua.match(/OS (\d+)[_.](\d+)/)||ua.match(/Version\/(\d+)\.(\d+)/); if(m) c.osv=m[1]+"."+m[2]; }
    else { c.plat="computador"; c.os=/Windows/.test(ua)?"windows":/CrOS/.test(ua)?"chromeos":/Mac OS X|Macintosh/.test(ua)?"mac":/Linux/.test(ua)?"linux":"outro";
      const m=c.os==="windows"?null:ua.match(/Mac OS X (\d+)[_.](\d+)/); if(m) c.osv=m[1]+"."+m[2]; }
    c.br=/SamsungBrowser/.test(ua)?"samsung":/EdgiOS|Edg\//.test(ua)?"edge":/OPR\/|OPiOS/.test(ua)?"opera":/FxiOS|Firefox\//.test(ua)?"firefox":/CriOS|Chrome\//.test(ua)?"chrome":/Safari\//.test(ua)?"safari":"outro";
    const sa=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
    c.inst=/^android-app:\/\//.test(document.referrer||"")?"play":sa?"app":"navegador";
    const w=Math.min(screen.width||0,screen.height||0);
    c.scr=c.plat==="computador"?"computador":c.plat==="ipad"||w>=600?"tablet":w<375?"pequeno":w<414?"medio":"grande";
    if(ls.get("ty-beta")==="1") c.beta="1"; /* v1.250: aparelho de quem aceitou o beta (sem nome nem e-mail) */
    return Object.assign(c,extra); }
  /* Chrome no Android esconde o modelo no texto do navegador; quando ele aceita contar, pegamos o modelo e a versão exata do Android */
  try{ if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues&&/Android/i.test(navigator.userAgent))
    navigator.userAgentData.getHighEntropyValues(["model","platformVersion"]).then(h=>{ if(h.model) extra.model=String(h.model).slice(0,40); if(h.platformVersion) extra.osv=String(h.platformVersion).split(".")[0]; }).catch(()=>{}); }catch(e){}
  function save(){ if(q.length>MAXQ) q=q.slice(-MAXQ); ls.set(K_Q,JSON.stringify(q)); }
  function soon(ms){ if(timer||stopped) return; timer=setTimeout(()=>{ timer=null; flush(); },ms||30000); }
  async function flush(){ if(busy||!sb||!q.length||!isOn()||navigator.onLine===false) return; busy=true;
    const batch=q.slice(0,50);
    try{ const {error}=await sb.rpc("log_events",{p_device:dev(),p_ctx:ctx(),p_events:batch}); if(error) throw error;
      q=q.slice(batch.length); save(); if(q.length) soon(2000); }
    catch(e){ stopped=true; } /* banco sem a função ou fora do ar: tenta de novo só na próxima abertura do app */
    finally{ busy=false; } }
  function ev(name,detail){ if(!isOn()||!EVOK.test(name||"")) return;
    q.push({e:name,d:detail?String(detail).toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,24):null,t:new Date().toISOString()}); save(); soon(); }
  /* tela aberta: uma vez por troca de tela */
  function tap(act){ if(act&&!TAP_SKIP.has(act)) ev("toque",act); }
  function view(v){ if(!v||v===lastView) return; lastView=v; ev("abriu_tela",v); }
  function init(client,version,opts){ sb=client; ver=version||""; stopped=false; opts=opts||{};
    if(opts.share){ ev("viu_link"); soon(3000); return; }
    ev("abriu_app"); soon(5000); }
  /* quem pode ver a página Uso do app: perguntado ao banco a cada login (a resposta fica guardada no aparelho) */
  function checkAdmin(){ if(!sb) return; sb.rpc("usage_admin").then(r=>{ if(r&&!r.error){ const was=ls.get(K_ADM); ls.set(K_ADM,r.data?"1":"0"); if(was!==ls.get(K_ADM)) rr(); } }).catch(()=>{}); }
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="hidden"){ hiddenAt=Date.now(); flush(); }
    else if(sb&&hiddenAt&&Date.now()-hiddenAt>30*60000){ hiddenAt=0; ev("abriu_app"); } });
  window.addEventListener("online",()=>{ stopped=false; soon(3000); });
  function setOn(on){ if(on){ ls.del(K_ON); stopped=false; } else { ls.set(K_ON,"0"); q=[]; save(); } }
  function forget(){ ls.del(K_ADM); }

  /* ---------- página "Uso do app" (#uso) ---------- */
  const U={days:30,mine:false,data:null,err:null,busy:false,at:0};
  const NAMES={comparou_especies:"Comparações de espécies (2 ou 3 lado a lado)",comparou_aquario:"Comparou espécies com o meu aquário",pediu_troca_email:"Pediu troca de e-mail",reenviou_troca_email:"Reenviou link de troca de e-mail",troca_email_erro:"Erro ao pedir troca de e-mail",troca_email_meio:"Confirmou um dos dois links de troca de e-mail",troca_email_confirmada:"Trocas de e-mail confirmadas",link_vencido:"Abriu link vencido",pediu_codigo_senha:"Pediu código para alterar a senha",reenviou_codigo_senha:"Reenviou código da senha",codigo_senha_erro:"Erro no código da senha",beta_aceitou:"Beta: aceitou participar",beta_tour_concluiu:"Beta: concluiu o tour obrigatório",beta_recusou:"Beta: agora não",beta_missao:"Beta: tocou numa missão",beta_opiniao:"Beta: opiniões enviadas",beta_recolheu:"Beta: recolheu as missões",beta_expandiu:"Beta: expandiu as missões",copiou_lista_param:"Listas de parâmetros copiadas",estabilidade_como:"Abriu Como funciona (Estabilidade)",estabilidade_param:"Abriu parâmetro pelo cartão Estabilidade",periodo_tendencia:"Trocou o período das tendências",onb_retomou:"Primeiros usos retomados",salvou_perfil:"Perfis salvos",trocou_unidades:"Unidades trocadas",importar_modelo:"Baixou o modelo da planilha",importar_previa:"Abriu a prévia da planilha",importar_concluiu:"Planilhas importadas",importar_desfez:"Importações desfeitas",excluiu_conta:"Contas excluídas",ligou_botao_reportar:"Ligou o botão de reportar",desligou_botao_reportar:"Desligou o botão de reportar",reportou_problema:"Problemas reportados",resolveu_reporte:"Reportes resolvidos",reabriu_reporte:"Reportes reabertos",trocou_idioma:"Trocou de idioma",manteve_estatisticas:"Desistiu de desligar as estatísticas",novo_registro:"Outros registros novos",lancou_teste:"Testes lançados",importou_icp:"Laudos ICP importados",criou_lembrete:"Lembretes criados",concluiu_lembrete:"Lembretes concluídos",lembrete_com_fim:"Lembretes com fim (vezes ou data)",encerrou_lembrete:"Lembretes que terminaram",repetiu_lembrete:"Lembretes repetidos de novo",
    adicionou_habitante:"Habitantes adicionados",adicionou_wishlist:"Itens na Wishlist",adicionou_foto:"Fotos adicionadas",criou_link:"Links criados",ligou_avisos:"Avisos ligados",viu_link:"Visitas a links compartilhados",
    teste_na_fila:"Testes guardados sem internet",fila_enviou:"Testes guardados que subiram",fila_falhou:"Testes guardados que não subiram",fila_descartou:"Testes guardados descartados",convite_vazio:"Toques em convites de tela vazia",mostrar_mais:"Abriu \"Mostrar mais\" em Parâmetros",tour_app:"Tour Conhecer o app (passos vistos)",reordenou_parametros:"Parâmetros reordenados",criou_conta:"Contas criadas",senhas_diferentes:"Cadastros com senhas diferentes",entrou:"Entradas com e-mail e senha",pediu_nova_senha:"Pedidos de nova senha",pediu_link_entrada:"Pedidos de link para entrar",trocou_senha:"Senhas trocadas",
    convidou_aquarista:"Aquaristas convidados",editou_acesso:"Acessos de convidados alterados",suspendeu_acesso:"Acessos suspensos",reativou_acesso:"Acessos reativados",removeu_acesso:"Convidados removidos",reenviou_convite:"Convites reenviados",aceitou_convite:"Convites aceitos",recusou_convite:"Convites recusados",saiu_de_aquario:"Convidados que saíram de um aquário",abriu_notificacoes:"Sino de notificações aberto",abriu_notificacao:"Notificações abertas",leu_notificacao:"Notificações marcadas como lidas",leu_todas_notificacoes:"Todas as notificações marcadas como lidas"};
  const SCR={email:"Trocar meu e-mail",senha:"Alterar minha senha",beta:"Beta: consentimento",beta_opiniao:"Beta: minha opinião",importar:"Importar da minha planilha",politica:"Política de privacidade",termos:"Termos de uso",excluir:"Excluir minha conta",reportes:"Reportes",painel:"Painel",parametros:"Parâmetros",habitantes:"Habitantes",wishlist:"Wishlist",conta:"Menu e Conta",biblioteca:"Biblioteca",comparar:"Comparar espécies",lembretes:"Lembretes",aquarios:"Aquários",
    compartilhar:"Compartilhamentos",log:"Histórico",lixeira:"Lixeira",ex:"Ex-habitantes",backup:"Backup",sobre:"Sobre",idioma:"Idioma",privacidade:"Privacidade",estatisticas:"Estatísticas de uso",uso:"Uso do app",convidados:"Convidar aquarista",convidar:"Novo convite",convidado:"Editar convidado",
    onb_convite:"Primeiro uso: convite",onb_tipo:"Primeiro uso: tipo",onb_nome:"Primeiro uso: nome e volume",onb_foto:"Primeiro uso: foto",onb_pronto:"Primeiro uso: por onde começar",
    onb_tipo_plan:"Criar aquário planejado: tipo",onb_chamar:"Primeiro uso: como te chamar",onb_nivel:"Primeiro uso: nível",onb_unid:"Primeiro uso: unidades",onb_espera:"Primeiro uso: o que espera do app",onb_estagio:"Primeiro uso: fase do aquário",onb_resumo:"Primeiro uso: resumo",onb_estagio_plan:"Criar aquário planejado: fase",onb_resumo_plan:"Criar aquário planejado: resumo",perfil:"Meu perfil",onb_chamar_informou:"Primeiro uso: disse como chamar",onb_chamar_pulou:"Primeiro uso: pulou como chamar",onb_nivel_ini:"Primeiro uso: iniciante",onb_nivel_int:"Primeiro uso: intermediário",onb_nivel_av:"Primeiro uso: avançado",onb_nivel_pulou:"Primeiro uso: pulou o nível",onb_estagio_montagem:"Primeiro uso: fase montagem",onb_estagio_ciclagem:"Primeiro uso: fase ciclagem",onb_estagio_ativo:"Primeiro uso: fase com animais",onb_estagio_pulou:"Primeiro uso: pulou a fase",onb_espera_pulou:"Primeiro uso: pulou o que espera",onb_nome_plan:"Criar aquário planejado: nome e volume",onb_foto_plan:"Criar aquário planejado: foto"};
  const PLAT={android:"Android",iphone:"iPhone",ipad:"iPad",computador:"Computador"}, INST={app:"app na tela de início",navegador:"navegador",play:"Google Play",appstore:"App Store"};
  const OS={android:"Android",ios:"iOS",windows:"Windows",mac:"macOS",linux:"Linux",chromeos:"ChromeOS"}, BR={chrome:"Chrome",safari:"Safari",samsung:"Samsung Internet",firefox:"Firefox",edge:"Edge",opera:"Opera",outro:"Outro"};
  const SC={pequeno:"Celular pequeno",medio:"Celular médio",grande:"Celular grande",tablet:"Tablet",computador:"Computador"};
  const DET={csv:"CSV",xlsx:"Excel (.xlsx)",pronto:"prontos",zero:"do zero",biblioteca:"pela biblioteca",comparar:"pela comparação de espécies",manual:"à mão",upload:"enviadas do aparelho",link:"de link",sem_internet:"sem internet",rede_falhou:"a rede caiu ao salvar",recusado:"recusados pelo servidor",sem_aquario:"aquário apagado",arrastar:"arrastando",teclado:"pelo teclado"};
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pretty=k=>{ const t=String(k==null?"":k).replace(/_/g," ").trim(); return t?t[0].toUpperCase()+t.slice(1):"(sem nome)"; };
  const TAP={emsend:"Enviar link de troca de e-mail",emresend:"Reenviar link de troca de e-mail",emother:"Usar outro e-mail (troca)",emkeep:"Voltar ao pedido de troca anterior",pwcode:"Enviar código (alterar senha)",pwresend:"Reenviar código (alterar senha)",pwback:"Mudar a senha digitada",pwsave:"Salvar nova senha com código",sendreset:"Receber link para nova senha",betayes:"Quero participar (beta)",betano:"Agora não (beta)",betago:"Missão do beta",betaop:"Dar minha opinião (beta)",betamin:"Recolher ou expandir missões do beta",betashow:"Mostrar missões do beta",plcopy:"Copiar lista de parâmetros",plcopyto:"Escolher aquário para copiar a lista",tper:"Período das tendências",stabhow:"Como funciona (Estabilidade)",stabgo:"Parâmetro em Vale acompanhar (Estabilidade)",onbnivel:"Nível (primeiro uso)",onbunit:"Unidade (primeiro uso)",onbesp:"O que espera do app (primeiro uso)",onbtype:"Tipo do aquário (primeiro uso)",onbstage:"Fase do aquário (primeiro uso)",onbprec:"Precisão da data (primeiro uso)",onbgo:"Alterar no resumo (primeiro uso)",onbskipstep:"Pular passo (primeiro uso)",onbnophoto:"Remover foto (primeiro uso)",prfopen:"Abrir Meu perfil",unidopen:"Abrir Unidades de medida",unidset:"Unidade (Unidades de medida)",prfnivel:"Nível (Meu perfil)",prfunit:"Unidade (Meu perfil)",prfesp:"O que espera (Meu perfil)",prfsave:"Salvar Meu perfil",tkprec:"Precisão da data (ficha do aquário)",tipx:"Esconder dica do Painel",impmodelo:"Baixar meu modelo (planilha)",impfile:"Escolher minha planilha",impnew:"Escolher outra planilha",impinc:"Incluir linha da planilha",impsug:"Usar sugestão de espécie (planilha)",impgo:"Importar planilha",imperr:"Baixar linhas com erro",impundo:"Desfazer importação",delgo:"Excluir minha conta (confirmar)",rpopen:"Abrir reportar problema",rpkind:"Tipo de reporte",rpsend:"Enviar reporte",rpclose:"Fechar reportar problema",rpfotox:"Tirar print do reporte",rpfab:"Chave do botão de reportar",rpaflt:"Filtro de reportes",rparefresh:"Atualizar reportes",rpares:"Resolver ou reabrir reporte",convite:"Convite de tela vazia",pmore:"Mostrar mais (Parâmetros)",newtest:"Novo teste",edittest:"Editar teste",deltest:"Apagar teste",savecoral:"Salvar habitante",delcoral:"Apagar habitante",removecoral:"Tirar habitante",
    addfrag:"Adicionar frag",comprei:"Comprei (Wishlist)",wbuy:"Comprar (Wishlist)",fav:"Favoritar",rmnew:"Novo lembrete",rmprontos:"Lembretes prontos",rmedit:"Editar lembrete",rmend:"Terminar lembrete (Nunca, vezes, data)",rmendn:"Quantas vezes (lembrete)",rmrestart:"Repetir de novo (lembrete)",rmrestartq:"Repetir (Encerrados)",
    rmdone:"Concluir lembrete",rmsnooze:"Adiar lembrete",rmskip:"Pular lembrete",rmdel:"Apagar lembrete",libopen:"Abrir ficha da biblioteca",cmpgo:"Comparar (biblioteca)",cmpadd:"Escolher espécie para comparar",cmprm:"Tirar espécie da comparação",cmpwx:"Não incluir na comparação",cmpclr:"Limpar comparação",cmptank:"Comparar com meu aquário (ou esconder)",libwish:"Wishlist pela biblioteca",
    libtank:"Habitante pela biblioteca",libflt:"Filtro da biblioteca",libfoto:"Foto da biblioteca",icpimport:"Importar laudo ICP",icpsave:"Salvar laudo ICP",
    shcreate:"Criar link",shcopy:"Copiar link",pushon:"Ligar avisos",pushoff:"Desligar avisos",menuopen:"Abrir menu",tkopen:"Abrir aquário",tkphoto:"Foto do aquário",
    theme:"Tema",exportar:"Exportar dados",signout:"Sair",usostats:"Chave de estatísticas",cvsend:"Enviar convite",cvsave:"Salvar acesso de convidado",cvresend:"Reenviar convite",cvsusp:"Suspender ou reativar convidado",cvdel:"Remover convidado",cvleave:"Sair de um aquário",cvyes:"Aceitar convite",cvno:"Recusar convite",ntopen:"Sino de notificações",ntclose:"Fechar notificações",ntgo:"Abrir notificação",ntread:"Marcar notificação como lida",ntall:"Marcar todas como lidas"};
  const nf=n=>(+n||0).toLocaleString("pt-BR");
  async function load(force){ if(!sb||U.busy) return; if(!force&&U.data&&Date.now()-U.at<60000) return; U.busy=true; U.err=null; rr();
    try{ const {data,error}=await sb.rpc("usage_summary",{p_days:U.days,p_mine:U.mine}); if(error) throw error; U.data=data; U.at=Date.now();
      try{ const b=await sb.rpc("beta_summary"); U.beta=b&&!b.error?b.data:null; }catch(e){ U.beta=null; } }
    catch(e){ U.err=/usage_summary|PGRST202|42883/.test((e&&(e.message||e.code))||"")?"A medição ainda não foi ativada no banco de dados.":"Não consegui carregar os números agora."; }
    finally{ U.busy=false; rr(); } }
  function rr(){ if(typeof window.render==="function") window.render(); }
  function bars(list,label,tot){ if(!list||!list.length) return `<p class="small muted">Nada no período.</p>`; const mx=Math.max.apply(null,list.map(x=>+x.n||0))||1;
    return `<div class="uso-bars">${list.map(x=>`<div class="uso-b"><span class="uso-bl">${esc(label(x))}</span><span class="uso-bt"><i style="width:${Math.max(3,Math.round((+x.n||0)/mx*100))}%"></i></span><span class="uso-bn num">${nf(x.n)}${tot?`<small>${Math.round((+x.n||0)/tot*100)}%</small>`:""}</span></div>`).join("")}</div>`; }
  function weeks(list){ if(!list||!list.length) return ""; const mx=Math.max.apply(null,list.map(x=>+x.n||0))||1;
    return `<div class="uso-wk" role="img" aria-label="Pessoas ativas por semana">${list.map(x=>{ const d=new Date(x.w+"T12:00:00"); return `<div class="uso-wc"><span class="uso-wn num">${nf(x.n)}</span><span class="uso-wb" style="height:${Math.max(4,Math.round((+x.n||0)/mx*72))}px"></span><span class="uso-wd">${d.getDate()}/${d.getMonth()+1}</span></div>`; }).join("")}</div>`; }
  function page(){ if(!U.data&&!U.err&&!U.busy) setTimeout(()=>load(),0);
    const D=U.data, seg=(k,l)=>`<button data-act="usodays" data-d="${k}" aria-pressed="${U.days===k}">${l}</button>`;
    const head=`<div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="Voltar para Conta">←</a><h2>Uso do app</h2></div>
      <div class="uso-ctl"><div class="seg" role="group" aria-label="Período">${seg(7,"7 dias")}${seg(30,"30 dias")}${seg(90,"90 dias")}</div>
      <label class="uso-mine"><input type="checkbox" data-act="usomine" ${U.mine?"checked":""}> Incluir meus aparelhos</label></div>`;
    if(U.err) return `<section class="sec acct uso">${head}<div class="card"><span class="small muted">${esc(U.err)}</span></div></section>`;
    if(!D) return `<section class="sec acct uso">${head}<div class="card"><span class="small muted">Carregando…</span></div></section>`;
    const r=D.ret||{}, rp=r.base?Math.round(r.back/r.base*100):null, dv=+D.devices||0;
    const det=e=>(D.details||[]).filter(x=>x.e===e).map(x=>nf(x.n)+" "+(DET[x.k]||x.k)).join(" · ");
    return `<section class="sec acct uso">${head}
      <div class="uso-kpi">
        <div class="card"><b class="num">${nf(dv)}</b><span>pessoas no período</span><small class="muted">${nf(D.new)} novas</small></div>
        <div class="card"><b class="num">${nf(D.active7)}</b><span>ativas nos últimos 7 dias</span></div>
        <div class="card"><b class="num">${rp==null?"–":rp+"%"}</b><span>voltaram na 4ª semana</span><small class="muted">${r.base?nf(r.back)+" de "+nf(r.base):"Ainda sem quem chegou há 4 semanas"}</small></div>
        <div class="card"><b class="num">${nf(D.opens)}</b><span>aberturas do app</span><small class="muted">${dv?(D.opens/dv).toLocaleString("pt-BR",{maximumFractionDigits:1})+" por pessoa":""}</small></div>
      </div>
      ${betaBox(U.beta)}
      <div class="card"><h3>Pessoas ativas por semana</h3>${weeks(D.weeks)}<span class="small muted">Últimas 12 semanas, sem depender do período escolhido.</span></div>
      <div class="card"><h3>O que as pessoas fazem</h3>${bars((D.events||[]).filter(x=>x.k!=="toque"),x=>NAMES[x.k]||pretty(x.k))}
        ${["criou_lembrete","adicionou_habitante","adicionou_foto","teste_na_fila","fila_falhou","novo_registro"].map(e=>det(e)?`<p class="small muted">${esc(NAMES[e]||pretty(e))}: ${esc(det(e))}</p>`:"").join("")}</div>
      <div class="card"><h3>Telas mais abertas</h3>${bars(D.screens,x=>SCR[x.k]||pretty(x.k))}</div>
      <div class="card"><h3>Botões mais tocados</h3>${D.taps?bars(D.taps,x=>TAP[x.k]||pretty(x.k)):`<p class="small muted">Aparece depois da próxima atualização do banco.</p>`}<span class="small muted">Conta sozinho todo botão do app, inclusive os que forem criados depois.</span></div>
      <div class="card"><h3>Por onde acessam</h3>${bars(D.plat,x=>{ const [p,i]=String(x.k).split("/"); return (PLAT[p]||p)+" · "+(INST[i]||i); },dv)}</div>
      <div class="card"><h3>Sistema</h3>${bars(D.os,x=>{ const [o,...v]=String(x.k).split(" "); return (OS[o]||o)+(v.join(" ")?" "+v.join(" "):""); },dv)}</div>
      <div class="card"><h3>Navegador</h3>${bars(D.browser,x=>BR[x.k]||x.k,dv)}</div>
      <div class="card"><h3>Tela</h3>${bars(D.screen,x=>SC[x.k]||x.k,dv)}</div>
      <div class="card"><h3>Modelos</h3>${bars(D.model,x=>x.k,dv)}<span class="small muted">Só aparelhos Android informam o modelo. iPhone e iPad nunca dizem qual é.</span></div>
      <div class="card"><h3>Versão do Tank You</h3>${bars(D.version,x=>x.k,dv)}</div>
      <p class="small muted uso-foot">Cada pessoa aqui é um aparelho: quem usa no celular e no computador conta duas vezes. Os números não mostram quem é quem.</p>
    </section>`; }
  /* v1.250 · TY-002: critérios de sucesso do beta fechado (função beta_summary, só para o dono). Aparelhos de quem aceitou o beta, sem os meus. */
  function betaBox(B){ if(!B) return "";
    const pc=(a,b)=>b?Math.round((+a||0)/b*100):null, dv=+B.aparelhos||0;
    const line=(lbl,val,goal,ok,sub)=>`<div class="uso-bt-r"><span>${esc(lbl)}${sub?`<small class="muted">${esc(sub)}</small>`:""}</span><b class="num${ok==null?"":ok?" ok":" lo"}">${esc(val)}</b><small class="muted">meta ${esc(goal)}</small></div>`;
    const p1=pc(B.onb,dv), p2=pc(B.dia1,dv), p3=pc(B.volta7,B.base7);
    return `<div class="card uso-beta"><h3>Beta fechado</h3>
      <p class="small muted">${nf(B.aceitaram)} ${+B.aceitaram===1?"conta aceitou":"contas aceitaram"} participar${+B.recusaram?" · "+nf(B.recusaram)+" escolheram agora não":""} · ${nf(dv)} ${dv===1?"aparelho":"aparelhos"} no beta</p>
      ${line("Terminaram o primeiro uso",p1==null?"–":p1+"%","70%",p1==null?null:p1>=70)}
      ${line("Teste ou habitante no 1º dia",p2==null?"–":p2+"%","60%",p2==null?null:p2>=60)}
      ${line("Voltaram depois de 7 dias",p3==null?"–":p3+"%","40%",p3==null?null:p3>=40,B.base7?nf(B.volta7)+" de "+nf(B.base7):"conta quem chegou há 7 dias ou mais")}
      ${line("Opiniões recebidas",nf(B.opinioes)+(B.nota!=null?" · nota "+String(B.nota).replace(".",","):""),"8",+B.opinioes>=8)}
      ${line("Reportes do beta sem resposta",nf(B.abertos),"0",+B.abertos===0)}
      <span class="small muted">As opiniões e os reportes aparecem em Conta → Reportes.</span></div>`; }
  const actions={
    usodays(el){ U.days=+el.dataset.d||30; U.data=null; load(true); },
    usomine(){ U.mine=!U.mine; U.data=null; load(true); },
    usostats(){ setOn(!isOn()); rr(); }
  };
  const css=`.uso-ctl{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:4px 0 12px}.uso-mine{display:flex;gap:6px;align-items:center;font-size:14px;color:var(--muted)}
.uso-kpi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}@media(min-width:760px){.uso-kpi{grid-template-columns:repeat(4,minmax(0,1fr))}}
.uso-kpi .card{display:grid;gap:2px;margin:0}.uso-kpi b{font-size:26px;line-height:1.1}.uso-kpi span{font-size:13px}.uso-kpi small{font-size:12px}
.uso .card h3{margin-bottom:8px}.uso-bars{display:grid;gap:6px}.uso-b{display:grid;grid-template-columns:minmax(0,9.5em) 1fr auto;gap:8px;align-items:center;font-size:13px}
.uso-bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.uso-bt{height:8px;border-radius:4px;background:var(--band);overflow:hidden}.uso-bt i{display:block;height:100%;background:var(--accent);border-radius:4px}
.uso-bn{min-width:3.2em;text-align:right}.uso-bn small{margin-left:6px;color:var(--muted)}
.uso-wk{display:flex;align-items:flex-end;gap:4px;height:112px;margin:4px 0 8px}.uso-wc{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-width:0}
.uso-wb{width:100%;max-width:26px;border-radius:4px 4px 0 0;background:var(--accent)}.uso-wn{font-size:11px;color:var(--muted)}.uso-wd{font-size:10px;color:var(--muted);white-space:nowrap}
.uso-foot{margin:4px 2px 24px}
.uso-beta{display:grid;gap:6px}.uso-bt-r{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:baseline;font-size:14px;padding:4px 0;border-top:1px solid var(--line)}
.uso-bt-r small{font-size:12px}.uso-bt-r span small{display:block}.uso-bt-r b.ok{color:var(--ok)}.uso-bt-r b.lo{color:var(--warn,var(--muted))}
.ac-sw{width:42px;height:26px;border-radius:13px;background:var(--line);position:relative;flex:none;transition:background .15s}.ac-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s}
.ac-sw.on{background:var(--accent)}.ac-sw.on::after{transform:translateX(16px)}`;
  try{ const st=document.createElement("style"); st.textContent=css; (document.head||document.documentElement).appendChild(st); }catch(e){}
  window.tyUso={tap,init,checkAdmin,ev,view,flush,isOn,setOn,forget,isAdmin:()=>ls.get(K_ADM)==="1",page,actions,ctx:()=>{ try{ return Object.assign({},ctx()); }catch(e){ return {}; } }};
})();
