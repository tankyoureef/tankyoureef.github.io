"use strict";
/* v1.176: tela Conta em lista agrupada (perfil no topo, seções, Sair neutro, Excluir conta só com aviso) */
const AIC={chat:'<path d="M4 5h16v11H10l-6 4z"/>',flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',chart:'<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M3 20h18"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',tank:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 11c3 1.5 6-1.5 9 0s6 1.5 9 0"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  ex:'<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
  backup:'<path d="M7 18a4.5 4.5 0 1 1 .9-8.9A6 6 0 0 1 19 11a3.5 3.5 0 0 1-1 7"/><path d="M12 12v8M9 15l3-3 3 3"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  theme:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  doc:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  logout:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/>',
  chev:'<path d="M9 6l6 6-6 6"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14a6.5 6.5 0 0 1 3 6"/>',
  book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'};
function aIco(k){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AIC[k]||""}</svg>`; }
/* uma linha da lista: link (href), botão (act) ou só informação; dis = precisa de internet */
function aRow(o){ const dis=!!o.dis, go=!dis&&(o.href||o.act);
  const inner=`<span class="ac-ic t-${o.tone||"gray"}">${o.flag?langFlag(o.flag):aIco(o.ic)}</span><span class="ac-tx"><span class="ac-t">${o.t}</span>${dis?`<span class="ac-s">${tt("Precisa de internet")}</span>`:o.s?`<span class="ac-s">${o.s}</span>`:""}</span>${!dis&&o.badge?`<span class="ac-b">${o.badge}</span>`:""}${!dis&&o.v!=null&&o.v!==""?`<span class="ac-v num">${o.v}</span>`:""}${go?`<span class="ac-cv">${aIco("chev")}</span>`:""}`;
  if(dis) return `<div class="ac-r dis" aria-disabled="true">${inner}</div>`;
  if(o.href) return `<a class="ac-r" href="${o.href}">${inner}</a>`;
  if(o.act) return `<button type="button" class="ac-r" data-act="${o.act}">${inner}</button>`;
  return `<div class="ac-r">${inner}</div>`; }
function aSec(title,rows){ return `<div class="ac-sec">${title?`<h3 class="ac-sh">${title}</h3>`:""}<div class="ac-grp">${rows}</div></div>`; }
function acctSince(){ const c=S.session&&S.session.user&&S.session.user.created_at; if(!c) return ""; const d=new Date(c); if(isNaN(d)) return "";
  return tt("Conta desde {d}",{d:d.toLocaleDateString(LOC,{month:"short",year:"numeric"}).replace(" de "," ")}); }
function habCount(){ return (S.allCorals||[]).filter(c=>!c.wish&&!c.gone).reduce((a,c)=>a+(catOf(c).qty?qtyOf(c):1),0); }
function vConta(){
  const email=(S.session&&S.session.user&&S.session.user.email)||"", pend=(S.session&&S.session.user&&S.session.user.new_email)||"";
  const th=themePref(), off=!!S.off;
  const opt=(k,l)=>`<button data-act="theme" data-t="${k}" aria-pressed="${th===k}">${l}</button>`;
  const nT=(S.tanks||[]).length, nH=habCount(), nX=(S.allTests||[]).length;
    /* contagens que vêm do servidor: lixeira e links ativos, carregadas uma vez ao abrir a Conta */
  let nTr=null, nSh=null;
  if(!off){ const T=S.trash||(S.trash={rows:[]}); if(!T.loaded&&!T.busy) setTimeout(()=>trashLoad(T),0); nTr=T.loaded&&!T.err?T.rows.length:null;
    if(!S.shr||S.shr.list==null){ if(!S.shr||!S.shr.loading) setTimeout(loadShares,0); } else if(!S.shr.err) nSh=S.shr.list.length; }
  if(!off&&(!S.cv||(!S.cv.list&&!S.cv.loading))) setTimeout(loadMembers,0);
  const nCv=cvList().filter(r=>r.owner_id===myUid()&&r.member_id!==myUid()).length;
  const g=goneCounts(), nG=(S.gone||[]).length;
  const gTxt=nG?[ttn(g.morreu,"{n} morreu","{n} morreram"),ttn(g.vendido,"{n} vendido","{n} vendidos"),ttn(g.doado,"{n} doado","{n} doados")].join(" · "):tt("Ninguém saiu do aquário ainda");
  const since=acctSince();
  const stat=(n,l)=>`<div><b class="num">${tNum(n)}</b><span>${l}</span></div>`;
  return `<section class="sec acct ac">
    <h2 class="sr">${tt("Minha conta")}</h2>
    <div class="ac-prof card">
      <div class="ac-top"><span class="ac-av" aria-hidden="true">${esc((email[0]||"?").toUpperCase())}</span>
        <div class="ac-who"><div class="ac-mail">${esc(email)}</div>${since?`<div class="small muted">${esc(since)}</div>`:""}</div></div>
      <div class="ac-stats">
        ${stat(nT,tt(nT===1?"aquário":"aquários"))}
        ${stat(nH,tt(nH===1?"habitante":"habitantes"))}
        ${stat(nX,tt(nX===1?"teste":"testes"))}
      </div>
    </div>
    ${aSec(tt("Explorar"),aRow({ic:"book",tone:"purple",t:tt("Biblioteca de animais"),s:tt("Fichas e fotos de todas as espécies"),v:libAll().length,href:libHref()}))}
    ${aSec(tt("Meus aquários"),
      aRow({ic:"tank",tone:"teal",t:tt("Aquários"),s:tt("Fotos e últimos parâmetros de cada um"),v:nT,href:"#aquarios"})+
      aRow({ic:"share",tone:"teal",t:tt("Compartilhamentos"),s:tt("Links para outras pessoas verem"),badge:nSh?ttn(nSh,"{n} ativo","{n} ativos"):"",href:"#compartilhar",dis:off})+
      aRow({ic:"users",tone:"teal",t:tt("Convidar aquarista"),s:tt("Para cuidar junto, com acesso para editar"),badge:nCv?ttn(nCv,"{n} pessoa","{n} pessoas"):"",href:"#convidados",dis:off})+
      (nG?aRow({ic:"ex",tone:"teal",t:tt("Ex-habitantes"),s:esc(gTxt),v:nG,href:"#ex"}):"")+
      aRow({ic:"bell",tone:"teal",t:tt("Lembretes"),s:tt("TPA, testes e limpezas"),v:rmMine().length||"",href:"#lembretes"}))}
    ${aSec(tt("Meus dados"),
      aRow({ic:"backup",tone:"blue",t:tt("Backup"),s:tt("Automático aos domingos"),href:"#backup"})+
      (nTr?aRow({ic:"trash",tone:"blue",t:tt("Lixeira de fotos"),s:tt("Fotos voltam em até {n} dias",{n:TRASH_DAYS}),v:nTr,href:"#lixeira"}):"")+
      aRow({ic:"history",tone:"blue",t:tt("Histórico de alterações"),s:tt("Tudo o que mudou, com data e hora"),href:"#log",dis:off}))}
    ${aSec(tt("Preferências"),aRow({ic:"user",tone:"purple",t:tt("Meu perfil"),s:esc(prfSum()),act:"prfopen"})+aRow({ic:"ruler",tone:"purple",t:tt("Unidades de medida"),s:esc(unitsTxt(uPref().t,uPref().v,uPref().s)),act:"unidopen"})+aRow({flag:LANG,tone:"flag",t:tt("Idioma"),s:esc(LANGS[LANG].nome),href:"#idioma"})+`<div class="ac-r ac-col"><div class="ac-rowtop"><span class="ac-ic t-purple">${aIco("theme")}</span><span class="ac-tx"><span class="ac-t">${tt("Aparência")}</span><span class="ac-s">${tt("\"Sistema\" segue o modo claro ou escuro do celular")}</span></span></div>
      <div class="seg ac-seg" role="group" aria-label="${tt("Modo de exibição")}">${opt("system",tt("Sistema"))}${opt("light",tt("Claro"))}${opt("dark",tt("Escuro"))}</div></div>`+rpFabRow())}
    ${window.tyUso&&tyUso.isAdmin()&&!off?aSec(tt("Administração"),aRow({ic:"chart",tone:"blue",t:tt("Uso do app"),s:tt("Quantas pessoas usam e o que mais fazem"),href:"#uso"})+aRow({ic:"flag",tone:"blue",t:tt("Reportes"),s:tt("O que as pessoas reportaram"),href:"#reportes"})):""}
    ${aSec(tt("Login e segurança"),
      aRow({ic:"mail",tone:"gray",t:tt("Meu e-mail"),s:pend?tt("Falta confirmar {e}",{e:esc(pend)}):esc(email),href:"#email",dis:off})+
      aRow({ic:"lock",tone:"gray",t:tt("Alterar minha senha"),s:tt("Com um código enviado para o seu e-mail"),href:"#senha",dis:off}))}
    ${betaOn()&&!off?aSec(tt("Beta do Tank You"),aRow({ic:"flag",tone:"purple",t:tt("Minhas missões do beta"),s:tt("Abrir no Painel"),act:"betashow"})+aRow({ic:"chat",tone:"purple",t:tt("Dar minha opinião"),s:tt("Uma nota e duas perguntas rápidas"),act:"betaop"})):""}
    ${aSec(tt("Ajuda e sobre"),
      aRow({ic:"flag",tone:"gray",t:tt("Reportar um problema"),s:tt("Algo não funciona, informação errada ou sugestão"),act:"rpopen",dis:off})+
      aRow({ic:"shield",tone:"gray",t:tt("Privacidade"),s:tt("Política de privacidade e estatísticas de uso"),href:"#privacidade"})+
      aRow({ic:"doc",tone:"gray",t:tt("Termos de uso"),s:tt("Regras para usar o app"),href:"#termos"})+
      aRow({ic:"info",tone:"gray",t:tt("Sobre e créditos"),s:tt("Versão, ícones e licenças"),v:APP_VERSION,href:"#sobre"}))}
    <div class="ac-out">
      <button class="btn ac-signout" data-act="signout">${aIco("logout")}${tt("Sair da conta")}</button>
      <span class="small muted">${tt("Seus dados continuam salvos na nuvem. A cópia para usar sem internet sai deste aparelho.")}</span>
      ${off?"":`<a class="ac-del" href="#excluir">${tt("Excluir minha conta")}</a>`}
    </div>
  </section>`;
}
/* v1.226: escolha do idioma (Conta → Preferências → Idioma). Cada idioma aparece escrito nele mesmo. */
function vIdioma(){
  const sub={pt:tt("Português do Brasil"),en:tt("Inglês dos Estados Unidos"),es:tt("Espanhol da Espanha")};
  const row=l=>`<button type="button" class="ac-r lang-r" role="radio" aria-checked="${l===LANG}" data-act="lang" data-l="${l}" lang="${LANGS[l].loc}"><span class="ac-ic t-flag">${langFlag(l)}</span><span class="ac-tx"><span class="ac-t">${esc(LANGS[l].nome)}</span><span class="ac-s" lang="${LOC}">${sub[l]}</span></span><span class="lang-ck" aria-hidden="true">${l===LANG?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':""}</span></button>`;
  return `<section class="sec acct ac">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Idioma")}</h2></div>
    <div class="ac-sec"><div class="ac-grp" role="radiogroup" aria-label="${tt("Idioma")}">${LANG_ORDER.map(row).join("")}</div></div>
    <p class="small muted lang-note">${tt("Na primeira vez, o app abre no idioma do celular. A sua escolha fica salva na conta e vale em todos os aparelhos.")}</p>
  </section>`;
}
function vBackup(){
  return `<section class="sec acct">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Backup")}</h2></div>
    <div class="card"><h3>${tt("Backup automático")}</h3>
      <span class="small muted">${tt("O app faz um backup automático do banco e das fotos todo domingo de madrugada.")}</span></div>
    <div class="card"><h3>${tt("Exportar uma cópia")}</h3>
      <div class="row"><button class="btn" data-act="exportar">${tt("Exportar backup (JSON)")}</button></div>
      <span class="small muted">${tt("Baixa uma cópia dos dados (aquários, habitantes e testes) para o seu aparelho.")}</span></div>
    <div class="card"><h3>${tt("Trazer meus dados")}</h3>
      <div class="row"><a class="btn" href="#importar">${tt("Importar da minha planilha")}</a></div>
      <span class="small muted">${tt("Traz habitantes e itens da Wishlist de uma planilha (CSV ou Excel). Você confere tudo antes e pode desfazer depois.")}</span></div>
    <div class="card"><h3>${tt("Cópia para usar sem internet")}</h3>
      <span class="small muted">${tt("O app também guarda neste aparelho uma cópia para usar sem internet (dados e fotos reduzidas): dá para consultar tudo e registrar testes, que sobem quando a conexão voltar. Ela é atualizada ao abrir e a cada Salvar, e é apagada ao sair da conta.")}</span></div>
  </section>`;
}
function vPrivacidade(){
  return `<section class="sec acct">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Privacidade")}</h2></div>
    ${aSec("",aRow({ic:"doc",tone:"gray",t:tt("Política de privacidade"),s:tt("Quais dados o app guarda e como apagar"),href:"#politica"})+
      (window.tyUso?aRow({ic:"chart",tone:"gray",t:tt("Estatísticas de uso"),href:"#estatisticas"}):""))}
  </section>`;
}
function vEstatisticas(){
  const on=!!(window.tyUso&&tyUso.isOn());
  return `<section class="sec acct">
    <div class="lg-top"><a class="btn sm ghost" href="#privacidade" aria-label="${tt("Voltar para Privacidade")}">←</a><h2>${tt("Estatísticas de uso")}</h2></div>
    <div class="card"><h3>${tt("O que é enviado")}</h3>
      <span class="small muted">${tt("O app conta quais telas e botões são usados, junto com o tipo de aparelho, o sistema e a versão do app. Cada aparelho é identificado só por um código aleatório. Seu nome, seu e-mail e nada do que você cadastra são enviados.")}</span></div>
    ${window.tyUso?aSec("",`<button type="button" class="ac-r" data-act="usostats" role="switch" aria-checked="${on}"><span class="ac-ic t-purple">${aIco("chart")}</span><span class="ac-tx"><span class="ac-t">${tt("Enviar estatísticas de uso")}</span><span class="ac-s">${tt("Ajuda a melhorar o Tank You")}</span></span><span class="ac-sw${on?" on":""}" aria-hidden="true"></span></button>`):""}
  </section>`;
}
function vSobre(){
  return `<section class="sec acct">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Sobre e créditos")}</h2></div>
    <div class="card"><h3>Tank You</h3><span class="small muted">${tt("Versão {v}",{v:`<span class="num">${APP_VERSION}</span>`})}</span></div>
    <div class="card"><h3>${tt("Créditos e licenças")}</h3>
      <p class="small muted">${tt("Ícones de habitantes: {site}, de Lorc, Delapouite e colaboradores, sob licença {lic}. Ícone de anêmona criado para o Tank You.",{site:'<a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>',lic:`<a href="https://creativecommons.org/licenses/by/3.0/deed.${LANG==="pt"?"pt_BR":LANG}" target="_blank" rel="noopener">CC BY 3.0</a>`})}</p></div>
  </section>`;
}
/* ---------- lixeira de fotos (tabela photo_trash) ----------
   Foto removida de um habitante ou aquário não é apagada na hora: entra na lixeira e o arquivo continua no armazenamento.
   A função weekly-backup (domingo) copia todas as fotos para o bucket privado "backups" e apaga do bucket "photos"
   o que está na lixeira há mais de 30 dias e não voltou a ser usado. */
const TRASH_DAYS=30;
async function trashPhotos(rows){ rows=(rows||[]).filter(r=>r&&r.path); if(!rows.length||!S.sb) return true;
  const now=new Date().toISOString();
  try{ const {error}=await S.sb.from("photo_trash").upsert(rows.map(r=>Object.assign({kind:"coral",ref_id:null,ref_name:null,item:null},r,{trashed_at:now})),{onConflict:"path"}); if(error) throw error; }
  catch(e){ console.warn("lixeira",e); return false; }
  if(S.trash) S.trash.loaded=false; return true; }
function trashLeft(r){ const d=Math.floor((Date.now()-new Date(r.trashed_at).getTime())/86400000); return Math.max(0,TRASH_DAYS-d); }
async function trashLoad(T){ if(!S.sb) return; T.busy=true;
  try{ const {data,error}=await S.sb.from("photo_trash").select("*").order("trashed_at",{ascending:false}); if(error) throw error; T.rows=data||[]; T.err=""; }
  catch(e){ T.err=errMsg(e); }
  T.busy=false; T.loaded=true; if(S.view==="lixeira"||S.view==="conta") render(); }
function trashCard(){ const T=S.trash||(S.trash={rows:[]}); if(!T.loaded&&!T.busy) setTimeout(()=>trashLoad(T),0);
  const n=T.loaded?T.rows.length:null;
  return `<div class="card"><h3>${tt("Lixeira de fotos")}</h3>
      <div class="row"><a class="btn" href="#lixeira">${tt("Abrir lixeira")}${n?` (${n})`:""}</a></div>
      <span class="small muted">${tt("Fotos removidas ficam aqui por {n} dias e podem voltar para a galeria. Depois disso, ainda ficam no backup.",{n:TRASH_DAYS})}</span></div>`; }
function trashKind(r){ return r.kind==="tank"?tt("Foto do aquário"):r.kind==="tank_deleted"?tt("Aquário excluído"):tt("Galeria"); }
function vLixeira(){ const T=S.trash||(S.trash={rows:[]}); if(!T.loaded&&!T.busy) setTimeout(()=>trashLoad(T),0);
  const body=!T.loaded?tyLoader():T.err?`<p class="small">${esc(T.err)}</p>`:!T.rows.length?`<p class="small muted">${tt("A lixeira está vazia.")}</p>`:
    `<div class="tr-list">${T.rows.map(r=>{ const left=trashLeft(r);
      return `<div class="tr-it"><img src="${esc(imgURL(r.path))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <div class="tr-tx"><div class="tr-nm">${esc(r.ref_name||tt("Sem nome"))}</div>
          <div class="small muted">${esc(trashKind(r))} · ${tt("removida em {d}",{d:tDate(String(r.trashed_at).slice(0,10))})}</div>
          <div class="small muted">${left>0?ttn(left,"Sai da lixeira em {n} dia","Sai da lixeira em {n} dias"):tt("Sai da lixeira no próximo domingo")}</div></div>
        <button class="btn sm" data-act="trrestore" data-p="${esc(r.path)}" ${T.busyP?"disabled":""}>${T.busyP===r.path?tt("Restaurando…"):tt("Restaurar")}</button></div>`; }).join("")}</div>`;
  return `<section class="sec">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Lixeira de fotos")}</h2></div>
    <p class="small muted">${tt("Fotos removidas ficam {n} dias aqui. Restaurar devolve a foto para a galeria de onde ela saiu.",{n:TRASH_DAYS})}</p>
    ${body}
  </section>`; }
async function trashRestore(path){ const T=S.trash; const r=T&&T.rows.find(x=>x.path===path); if(!r||T.busyP) return;
  T.busyP=path; render(); let msg=tt("Foto restaurada");
  try{
    if(r.kind==="coral"&&r.ref_id&&S.allCorals.some(x=>x.id===r.ref_id)){
      const c0=S.allCorals.find(x=>x.id===r.ref_id); const c=clone(c0); delete c.id;
      const it=Object.assign({},r.item||{id:path,light:"blue",d:today()},{id:path});
      if(!(c.gallery||[]).some(g=>g.id===path)) c.gallery=(c.gallery||[]).concat([it]);
      c.cover=Object.assign({},c.cover); if(it.light&&!c.cover[it.light]&&!it.frag) c.cover[it.light]=path;
      c.updatedAt=new Date().toISOString();
      await S.db.doc("corals/"+r.ref_id).set(c,tankOf("corals",r.ref_id)||undefined);
      msg=c0.name?tt("Foto de volta na galeria de {n}",{n:c0.name}):tt("Foto de volta na galeria do habitante");
    } else if(r.kind==="tank"&&r.ref_id&&S.tanks.some(x=>x.id===r.ref_id)){
      const t=S.tanks.find(x=>x.id===r.ref_id); const d=clone(t); const pos=d.position||0; delete d.id; delete d.position;
      const prev=d.photo; d.photo=path; d.updatedAt=new Date().toISOString();
      const {error}=await S.sb.from("tanks").upsert({id:t.id,data:d,position:pos,updated_at:d.updatedAt}); if(error) throw error;
      if(prev&&prev!==path) await trashPhotos([{path:prev,kind:"tank",ref_id:t.id,ref_name:d.name||""}]);
      await loadTanks(); msg=prev?tt("Foto do aquário restaurada. A anterior foi para a lixeira."):tt("Foto do aquário restaurada");
    } else msg=tt("Foto guardada. O habitante ou aquário não existe mais, então ela não volta para nenhuma galeria.");
    const {error}=await S.sb.from("photo_trash").delete().eq("path",path); if(error) throw error;
    T.rows=T.rows.filter(x=>x.path!==path); T.busyP=null; T.loaded=false; render(); toast(msg);
  }catch(e){ T.busyP=null; render(); toast(errMsg(e),true); } }
/* v1.176: o dono escolhe quais páginas o link mostra (qualquer combinação de Painel, Parâmetros, Habitantes e Wishlist).
   Links antigos sem páginas seguem o escopo: tudo = Parâmetros e Habitantes. O visitante cai na primeira página liberada. */
const SH_PAGES=[["painel",tt("Painel")],["parametros",tt("Parâmetros")],["habitantes",tt("Habitantes")],["wishlist",tt("Wishlist")]];
function shPagesOf(r){ const p=r&&Array.isArray(r.pages)&&r.pages.length?r.pages:(r&&r.scope==="params"?["parametros"]:r&&r.scope==="inhabitants"?["habitantes"]:["parametros","habitantes"]); return SH_PAGES.map(x=>x[0]).filter(k=>p.includes(k)); }
function shScopeOf(pg){ const P=pg.includes("parametros"), H=pg.includes("habitantes"); return P&&!H?"params":H&&!P?"inhabitants":"all"; }
function shPagesLabel(pg){ return pg.length===SH_PAGES.length?tt("Todas as páginas"):SH_PAGES.filter(x=>pg.includes(x[0])).map(x=>x[1]).join(", "); }
function roPages(){ return S.share&&S.share.pages||[]; }
function roFirst(){ return roPages()[0]||"parametros"; }
function roView(v){ return roPages().includes(v); }
function roHab(){ return !S.ro||roView("habitantes"); }
function fmtDT(iso){ const d=new Date(iso); if(isNaN(d)) return "—"; return tt("{d} às {h}",{d:tDate(iso),h:tTime(d)}); }
const SH_DUR=[["perm",tt("Permanente")],["1",ttn(1,"{n} dia","{n} dias")],["7",ttn(7,"{n} dia","{n} dias")],["30",ttn(30,"{n} dia","{n} dias")],["date",tt("Até uma data")]];
function shareURL(tok){ return location.origin+location.pathname+"?s="+encodeURIComponent(tok); }
function vShareGone(){ return `<section class="sec"><div class="card empty-state" style="padding:24px;display:grid;gap:10px;justify-items:center;text-align:center">
  <span style="font-size:36px">🐠</span><h2>${tt("Link indisponível")}</h2><span class="small muted">${tt("Este link expirou ou foi encerrado. Peça um link novo a quem compartilhou o aquário.")}</span></div></section>`; }
async function loadShares(){ if(S.ro||!S.sb||!S.session) return; S.shr=S.shr||{pages:["parametros","habitantes"],dur:"perm",date:"",tank:""}; if(S.shr.loading) return; S.shr.err=""; S.shr.loading=true;
  try{ const {data,error}=await S.sb.from("shares").select("id,token,tank_id,scope,pages,expires_at,created_at,created_by").order("created_at",{ascending:false}); if(error) throw error;
    const now=Date.now(); S.shr.list=data.filter(r=>!r.expires_at||new Date(r.expires_at).getTime()>now); }
  catch(e){ S.shr.list=S.shr.list||[]; S.shr.err=errMsg(e); }
  S.shr.loading=false; if(S.view==="compartilhar"||S.view==="conta") safeRender(); }
function vShare(){ const H=S.shr=S.shr||{pages:["parametros","habitantes"],dur:"perm",date:"",tank:""};
  if(!H.tank||!S.tanks.some(t=>t.id===H.tank)) H.tank=S.tank||(S.tanks[0]&&S.tanks[0].id)||"";
  if(!H.list&&!H.loading) setTimeout(loadShares,0);
  const tmw=new Date(Date.now()+864e5); const minD=`${tmw.getFullYear()}-${String(tmw.getMonth()+1).padStart(2,"0")}-${String(tmw.getDate()).padStart(2,"0")}`;
  const chip=(act,k,l,on)=>`<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${on}">${l}</button>`;
  const tname=id=>{ const t=S.tanks.find(x=>x.id===id); return t?t.name:tt("Aquário"); };
  const L=H.list;
  const rows=!L?tyLoader():!L.length?`<div class="empty-state small muted">${tt("Nenhum link ativo.")}</div>`:L.map(r=>{ const u=shareURL(r.token), arm=S.confirm["sh"+r.id];
    const head=`<div><b>${esc(tname(r.tank_id))}</b> · ${esc(shPagesLabel(shPagesOf(r)))}<div class="small muted">${r.expires_at?tt("Até {d}",{d:fmtDT(r.expires_at)}):tt("Permanente")}${r.created_by&&r.created_by!==myUid()?" · "+tt("criado por {n}",{n:esc(cvName(r.created_by))}):""}</div><div class="shurl num">${esc(u)}</div></div>`;
    if(H.ed&&H.ed.id===r.id) return `<div class="shrow sh-ed">${head}${shEditBox(r,minD,chip)}</div>`;
    return `<div class="shrow">${head}
      <div class="row"><button type="button" class="btn sm" data-act="shcopy" data-t="${esc(r.token)}">${tt("Copiar link")}</button>${navigator.share?`<button type="button" class="btn sm ghost" data-act="shsend" data-t="${esc(r.token)}">${tt("Enviar")}</button>`:""}<button type="button" class="btn sm ghost" data-act="shedit" data-id="${esc(r.id)}">${tt("Editar")}</button><button type="button" class="btn sm ghost danger" data-act="shend" data-id="${esc(r.id)}">${arm?tt("Toque de novo para encerrar"):tt("Encerrar")}</button></div></div>`; }).join("");
  return `<section class="sec acct">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Compartilhamentos")}</h2></div>
    <div class="card"><h3>${tt("Novo link")}</h3>
      <span class="small muted">${tt("Quem abrir o link vê o aquário sem login, só para ver. Valores pagos, preços e ex-habitantes não aparecem.")}</span>
      ${S.tanks.length>1?`<div class="field"><label for="sh-tank">${tt("Aquário")}</label><select id="sh-tank" data-shr="tank">${S.tanks.map(t=>`<option value="${esc(t.id)}"${t.id===H.tank?" selected":""}>${esc(t.name)}</option>`).join("")}</select></div>`:""}
      <div class="field"><label>${tt("Páginas que o link mostra")}</label><div class="filters" role="group" aria-label="${tt("Páginas que o link mostra")}">${SH_PAGES.map(([k,l])=>chip("shpg",k,l,H.pages.includes(k))).join("")}</div><span class="small muted">${tt("Escolha uma ou mais.")}</span></div>
      <div class="field"><label>${tt("Validade")}</label><div class="filters" role="group" aria-label="${tt("Validade")}">${SH_DUR.map(([k,l])=>chip("shdur",k,l,H.dur===k)).join("")}</div>
        ${H.dur==="date"?`<input type="date" id="sh-date" data-shr="date" min="${minD}" value="${esc(H.date||"")}" aria-label="${tt("Válido até o fim deste dia")}" style="margin-top:6px">`:""}
        <span class="small muted">${H.dur==="perm"?tt("Vale até você encerrar."):H.dur==="date"?tt("Vale até as 23:59 do dia escolhido. Depois para de abrir sozinho."):tt("Depois desse prazo o link para de abrir sozinho.")}</span></div>
      <div class="row"><button type="button" class="btn primary" data-act="shcreate"${H.busy?" disabled":""}>${H.busy?tt("Criando…"):tt("Criar link")}</button></div>
    </div>
    <div class="card"><h3>${tt("Links ativos")}</h3>${H.err?`<span class="small muted">${esc(H.err)}</span>`:""}${rows}
      <span class="small muted">${tt("Encerre um link para ele parar de abrir na hora.")}</span></div>
  </section>`; }
/* v1.175: editar um link ativo (conteúdo e prazo) sem mudar o endereço. O banco só deixa o dono mudar escopo e validade. */
function shExp(dur,date){ if(dur==="perm") return {exp:null}; if(dur==="date"){ if(!date) return {err:tt("Escolha a data em que o link para de valer.")}; const d=new Date(date+"T23:59:59"); if(isNaN(d)||d.getTime()<=Date.now()) return {err:tt("Escolha uma data a partir de amanhã.")}; return {exp:d.toISOString()}; } return {exp:new Date(Date.now()+(+dur)*864e5).toISOString()}; }
function shEditBox(r,minD,chip){ const E=S.shr.ed;
  const durs=[["keep",tt("Manter")]].concat(SH_DUR);
  const hint=E.dur==="keep"?(r.expires_at?tt("Continua valendo até {d}.",{d:fmtDT(r.expires_at)}):tt("Continua permanente.")):E.dur==="perm"?tt("Vale até você encerrar."):E.dur==="date"?tt("Vale até as 23:59 do dia escolhido."):tt("Conta a partir de agora: vale até {d}.",{d:fmtDT(new Date(Date.now()+(+E.dur)*864e5).toISOString())});
  return `<div class="sh-edbox">
    <div class="field"><label>${tt("Páginas que o link mostra")}</label><div class="filters" role="group" aria-label="${tt("Páginas que o link mostra")}">${SH_PAGES.map(([k,l])=>chip("shepg",k,l,E.pages.includes(k))).join("")}</div></div>
    <div class="field"><label>${tt("Validade")}</label><div class="filters" role="group" aria-label="${tt("Validade")}">${durs.map(([k,l])=>chip("shedur",k,l,E.dur===k)).join("")}</div>
      ${E.dur==="date"?`<input type="date" id="she-date" data-she="date" min="${minD}" value="${esc(E.date||"")}" aria-label="${tt("Válido até o fim deste dia")}" style="margin-top:6px">`:""}
      <span class="small muted">${hint}</span></div>
    <span class="small muted">${tt("O endereço do link continua o mesmo. Quem já tem o link vê a mudança ao abrir de novo.")}</span>
    <div class="row"><button type="button" class="btn primary sm" data-act="shesave"${E.busy?" disabled":""}>${E.busy?tt("Salvando…"):tt("Salvar")}</button><button type="button" class="btn sm ghost" data-act="shecancel"${E.busy?" disabled":""}>${tt("Cancelar")}</button></div></div>`; }
function shToggle(pg,k){ const on=pg.includes(k); if(on&&pg.length===1){ toast(tt("Deixe pelo menos uma página marcada."),true); return pg; } const n=on?pg.filter(x=>x!==k):pg.concat(k); return SH_PAGES.map(x=>x[0]).filter(x=>n.includes(x)); }
async function shCopy(tok){ const u=shareURL(tok); try{ await navigator.clipboard.writeText(u); return true; }catch(e){ return false; } }
/* ---------- log de alterações (tabela audit_log, gravada por triggers no banco) ---------- */
const LOG_PAGE=60;
const LOG_F={name:tt("Nome"),group:tt("Grupo"),species:tt("Espécie"),origin:tt("Origem"),source:tt("Nome da origem"),addedAt:tt("Entrada no aquário"),dippedAt:tt("Último dip"),zone:tt("Zona de iluminação"),notes:tt("Observações"),quarantine:tt("Quarentena"),qty:tt("Quantidade"),wish:tt("Wishlist"),priority:tt("Prioridade"),maxPrice:tt("Valor previsto"),paid:tt("Valor pago"),check:tt("Conferido"),"cover.blue":tt("Capa (luz azul)"),"cover.white":tt("Capa (luz branca)"),date:tt("Data"),time:tt("Hora"),tpa:tt("TPA"),tpaL:tt("TPA (litros)"),obs:tt("Observações"),liters:tt("Litros"),startedAt:tt("Início"),photo:tt("Foto"),emoji:tt("Emoji"),"dims.l":tt("Comprimento (cm)"),"dims.w":tt("Largura (cm)"),"dims.h":tt("Altura (cm)"),tank:tt("Aquário"),"gone.reason":tt("Motivo da saída"),"gone.at":tt("Data da saída")};
const LOG_FRAG={label:tt("Nome"),polyps:tt("Pólipos"),status:tt("Status"),price:tt("Preço"),"photos.blue":tt("Foto luz azul"),"photos.white":tt("Foto luz branca"),photoDate:tt("Data da foto")};
const LOG_ACT={create:[tt("Novo"),"ok"],update:[tt("Edição"),"acc"],move:[tt("Mudou de aquário"),"neutral"],remove:[tt("Removido do aquário"),"warn"],restore:[tt("Voltou ao aquário"),"ok"],delete:[tt("Apagado"),"bad"]};
function logLabel(k){ if(LOG_F[k]) return LOG_F[k]; const p=pFind(k); if(p) return p.l; if(k.startsWith("qual.")){ const q=pFind(k.slice(5)); return tt("{p} (sinal)",{p:q?q.l:k.slice(5)}); } return k; }
function logPhoto(id){ return id?`<img class="lg-th" src="${esc(imgURL(String(id)))}" alt="" loading="lazy" onerror="this.outerHTML='${tt("(foto apagada)")}'">`:"—"; }
function logVal(k,v){
  if(v==null||v===""||v===false&&k!=="wish") return "—";
  if(/^(cover\.|photo$|photos\.)/.test(k)) return logPhoto(v);
  if(k==="gone.reason"&&GONE[v]) return esc(GONE[v]);
  if(typeof v==="boolean") return v?tt("Sim"):tt("Não");
  const M={group:GROUP_LABEL,zone:ZONES,quarantine:QUAR,status:STATUS,priority:PRIO}[k]; if(M&&M[v]) return esc(M[v]);
  if(typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)) return tDate(v);
  if(typeof v==="number") return `<span class="num">${String(v).replace(".",DEC)}</span>`;
  if(typeof v==="object") return esc(JSON.stringify(v));
  const s=String(v); return esc(s.length>80?s.slice(0,79)+"…":s);
}
const LIGHT={blue:tt("luz azul"),white:tt("luz branca")};
function logLine(c){
  if(c.k==="gallery"){ const v=c.v||c.n||{}; const t=c.op==="add"?(v.ref?tt("Foto da internet adicionada"):tt("Foto adicionada")):c.op==="del"?tt("Foto removida"):tt("Foto alterada");
    const lt=c.op==="edit"&&c.o&&c.o.light!==v.light?`${LIGHT[c.o.light]||"—"} → ${LIGHT[v.light]||"—"}`:(LIGHT[v.light]||""); return `<li>${t}${lt?" · "+lt:""} ${logPhoto(v.id)}</li>`; }
  if(c.k==="frags"){ const v=c.v||{}; const lb=`<b>${esc(v.label||"")}</b>`; return `<li>${c.op==="add"?tt("Muda adicionada: {n}",{n:lb}):tt("Muda removida: {n}",{n:lb})}${v.polyps!=null?" · "+(+v.polyps===1?tt("{n} pólipo",{n:`<span class="num">${esc(v.polyps)}</span>`}):tt("{n} pólipos",{n:`<span class="num">${esc(v.polyps)}</span>`})):""}${v.status?" · "+esc(STATUS[v.status]||v.status):""}</li>`; }
  if(c.k==="frag") return `<li><b>${esc(c.label||tt("Muda"))}</b> · ${esc(LOG_FRAG[c.f]||c.f)}: ${logVal(c.f,c.o)} → ${logVal(c.f,c.n)}</li>`;
  if(c.k==="merged"){ const had=new Set((c.o||[]).map(x=>x&&x.id)); const nw=(c.n||[]).filter(x=>x&&!had.has(x.id)); return nw.length?`<li>${tt("Aglutinou: {n}",{n:nw.map(x=>`<b>${esc(x.name||tt("(sem nome)"))}</b>`).join(", ")})}</li>`:""; }
  return `<li>${esc(logLabel(c.k))}: ${logVal(c.k,c.o)} → ${logVal(c.k,c.n)}</li>`;
}
function logCreate(e){ const d=(e.changes||[])[0]||{};
  if(e.entity==="test"){ const p=allP().filter(x=>d[x.k]!=null&&d[x.k]!=="").map(x=>`${esc(x.l)} <span class="num">${String(d[x.k]).replace(".",DEC)}</span>`).join(" · "); return (p?`<li>${p}</li>`:"")+(d.obs?`<li>${logVal("obs",d.obs)}</li>`:""); }
  if(e.entity==="coral"){ const b=[d.group&&esc(GROUP_LABEL[d.group]||d.group),d.species&&esc(d.species),d.origin&&esc(d.origin)].filter(Boolean).join(" · "); return (d.wish?`<li>${tt("Na Wishlist")}</li>`:"")+(b?`<li>${b}</li>`:""); }
  return ""; }
function logName(e){ if(e.entity==="test"){ const [d,t]=String(e.name||"").split(" "); return tt("Teste de {d}",{d:tDate(d)+(t?" "+esc(t):"")}); } return esc(e.name||tt("(sem nome)"))+(e.entity==="tank"?" "+tt("(aquário)"):""); }
function logEntry(e,showName){ const dt=new Date(e.at); const hh=tTime(dt); const [al,ac]=LOG_ACT[e.action]||[e.action,"neutral"];
  const live=e.entity==="coral"&&e.action!=="delete"&&(S.allCorals||[]).some(c=>c.id===e.entity_id);
  const tk=e.entity!=="tank"&&S.tanks.length>1?(S.tanks.find(t=>t.id===e.tank_id)||{}).name:"";
  const lines=e.action==="create"?logCreate(e):e.action==="delete"?"":(e.changes||[]).map(logLine).join("");
  return `<div class="card lg-e"><div class="lg-h"><span class="t">${hh}</span><span class="chip ${ac}">${al}</span>${showName?(live?`<a class="nm" href="#h/${encodeURIComponent(e.entity_id)}">${logName(e)}</a>`:`<span class="nm">${logName(e)}</span>`):""}${tk?`<span class="chip neutral">${esc(tk)}</span>`:""}${e.by_user&&e.by_user!==myUid()?`<span class="lg-by small muted">${tt("por {n}",{n:esc(cvName(e.by_user))})}</span>`:""}</div>${lines?`<ul>${lines}</ul>`:""}</div>`; }
function logList(rows,showName){ let out="",day=""; const td=new Date().toDateString(), yd=new Date(Date.now()-864e5).toDateString();
  for(const e of rows){ const d=new Date(e.at), ds=d.toDateString(); if(ds!==day){ day=ds; out+=`<h3 class="lg-day">${ds===td?tt("Hoje"):ds===yd?tt("Ontem"):esc(tDate(e.at,false,{weekday:"short",day:"2-digit",month:"2-digit",year:"2-digit"}))}</h3>`; } out+=logEntry(e,showName); }
  return out; }
function logBody(L){ const main=L===S.log; if(L.err) return `<div class="card empty-state small">${esc(L.err)}</div>`; if(!L.loaded) return tyLoader();
  if(!L.rows.length) return `<div class="card empty-state small">${main&&(L.ent||L.q)?tt("Nenhum registro com esse filtro."):tt("Nenhuma alteração registrada ainda. O log começou a valer na versão v1.53.")}</div>`;
  return logList(L.rows,main)+(L.done?"":`<button class="btn sm" data-act="logmore" data-w="${main?"":"c"}">${L.busy?tt("Carregando…"):tt("Carregar mais")}</button>`); }
function logPaint(L){ const el=L===S.log?$("#log-list"):$("#lg-sheet"); if(el) el.innerHTML=logBody(L); }
async function logLoad(L,more){ if(!L||L.busy||!S.sb) return; L.busy=true; if(!more){ L.rows=[]; L.done=false; } else logPaint(L);
  try{ let q=S.sb.from("audit_log").select("id,at,tank_id,entity,entity_id,name,action,changes,by_user").order("at",{ascending:false}).order("id",{ascending:false}).range(L.rows.length,L.rows.length+LOG_PAGE-1);
    if(L.id) q=q.eq("entity","coral").eq("entity_id",L.id); else { if(L.ent) q=q.eq("entity",L.ent); if(L.q) q=q.filter("name","imatch",accentRx(L.q)); }
    const {data,error}=await q; if(error) throw error; L.rows=L.rows.concat(data||[]); L.done=(data||[]).length<LOG_PAGE; L.err=""; }
  catch(e){ L.err=errMsg(e); }
  L.busy=false; L.loaded=true; logPaint(L); }
function vLog(){ const L=S.log||(S.log={rows:[],ent:"",q:""}); if(!L.loaded&&!L.busy) setTimeout(()=>logLoad(L),0);
  const f=(k,l)=>`<button data-act="logent" data-e="${k}" aria-pressed="${(L.ent||"")===k}">${l}</button>`;
  return `<section class="sec">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Log de alterações")}</h2></div>
    <div class="filters" role="group" aria-label="${tt("Tipo")}">${f("",tt("Tudo"))}${f("coral",tt("Habitantes"))}${f("test",tt("Testes"))}${f("tank",tt("Aquários"))}</div>
    <input class="search" id="log-q" type="search" placeholder="${tt("Buscar pelo nome")}" value="${esc(L.q||"")}" aria-label="${tt("Buscar pelo nome")}" autocomplete="off">
    <div id="log-list" class="lg">${logBody(L)}</div>
  </section>`; }
function openCoralLog(){ const c=S.draft; if(!c||!c.id) return; const L=S.logC={rows:[],id:c.id}; const host=$("#cropper");
  host.innerHTML=`<div class="overlay crop-ov sheet-ov"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Histórico de alterações")}">
    <div class="mhead"><h2>${tt("Histórico · {n}",{n:esc(c.name||"")})}</h2><button class="btn sm ghost" type="button" data-act="lgclose">${tt("Fechar")}</button></div>
    <div class="mbody"><div id="lg-sheet" class="lg">${logBody(L)}</div></div></div></div>`;
  logLoad(L); }
let logT=null;
document.addEventListener("input",e=>{ if(e.target.id!=="log-q"||!S.log) return; clearTimeout(logT); const v=e.target.value.trim(); logT=setTimeout(()=>{ if(v===S.log.q) return; S.log.q=v; logLoad(S.log); },350); });
/* v1.226: idiomas na tela de entrada (antes do login não dá para abrir a Conta) */
function loginLangs(){ return `<div class="lang-pick" role="group" aria-label="${tt("Idioma")}">${LANG_ORDER.map(l=>`<button type="button" class="btn ghost sm" data-act="lang" data-l="${l}" lang="${LANGS[l].loc}" aria-pressed="${l===LANG}">${langFlag(l)}${esc(LANGS[l].nome.split(" (")[0])}</button>`).join("")}</div>`; }
/* v1.231: Política e Termos abrem também sem login */
function loginLegal(){ return `<p class="small muted lg-links"><a href="#politica">${tt("Política de privacidade")}</a> · <a href="#termos">${tt("Termos de uso")}</a></p>`; }
function vLogin(){
  const bi=betaInvLocal(), m=S.authMode||(S.authMode=bi?"signup":"login"); /* v1.250: quem chega pelo link do beta já cai em Criar conta */
  const gone=S.delDone?`<div class="card del-done" role="status"><h3>${tt("Sua conta foi excluída")}</h3><span class="small muted">${tt("Seus dados foram apagados. Obrigado por ter usado o Tank You.")}</span></div>`:"";
  if(m==="forgot") return `<form class="card login" id="forgotform">
    <h2>${tt("Esqueci minha senha")}</h2>
    <span class="small muted">${tt("Informe seu e-mail. Você pode criar uma senha nova ou entrar agora com um link que chega no seu e-mail.")}</span>
    <div class="field"><label for="f-email">${tt("E-mail")}</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
    <button class="btn primary" type="submit" data-via="senha">${tt("Criar uma nova senha")}</button>
    <button class="btn" type="submit" data-via="link">${tt("Entrar com um link no e-mail")}</button>
    <button class="btn ghost sm" type="button" data-act="authmode" data-m="login">${tt("Voltar para entrar")}</button>
  </form>${loginLangs()}${loginLegal()}`;
  const up=m==="signup";
  return `${gone}<form class="card login" id="loginform">
    <img class="logo" src="icons/mark.png" alt="Tank You">
    ${bi?`<span class="chip acc lg-beta" style="justify-self:center">${tt("Convite para o beta")}</span>`:""}
    <h2>${up?tt("Criar conta"):tt("Entrar no Tank You")}</h2>
    <span class="small muted">${up?(bi?tt("Este é o seu convite para testar o Tank You. Crie sua conta com o seu e-mail e confirme pelo link que vai chegar."):tt("Use o seu e-mail. Você vai receber um link de confirmação.")):tt("Entre para ver e editar seus aquários.")}</span>
    <div class="field"><label for="l-email">${tt("E-mail")}</label><input id="l-email" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="l-pass">${tt("Senha")}</label><input id="l-pass" name="password" type="password" minlength="8" autocomplete="${up?"new-password":"current-password"}" required></div>
    ${up?`<div class="field"><label for="l-pass2">${tt("Repita a senha")}</label><input id="l-pass2" name="password2" type="password" minlength="8" autocomplete="new-password" required></div>`:""}
    <button class="btn primary" type="submit">${up?tt("Criar conta"):tt("Entrar")}</button>
    ${up?"":`<button class="btn ghost sm" type="button" data-act="authmode" data-m="forgot">${tt("Esqueci minha senha")}</button>`}
    <button class="btn ghost sm" type="button" data-act="authmode" data-m="${up?"login":"signup"}">${up?tt("Já tenho conta"):tt("Primeiro acesso? Criar conta")}</button>
    ${up?`<span class="small muted lg-agree">${tt("Ao criar a conta, você concorda com os {t} e a {p}.",{t:`<a href="#termos">${tt("Termos de uso")}</a>`,p:`<a href="#politica">${tt("Política de privacidade")}</a>`})}</span>`:""}
  </form>${loginLangs()}${loginLegal()}`;
}
function vNewPass(){ const inv=!!S.inviteFlow;
  return `<form class="card login" id="newpassform">
    <h2>${inv?tt("Crie sua senha"):tt("Nova senha")}</h2>
    <span class="small muted">${inv?tt("Boas-vindas ao Tank You! Escolha uma senha com pelo menos 8 caracteres para entrar e cuidar dos aquários."):tt("Escolha uma senha com pelo menos 8 caracteres.")}</span>
    <div class="field"><label for="n-pass">${tt("Nova senha")}</label><input id="n-pass" name="password" type="password" minlength="8" autocomplete="new-password" required></div>
    <div class="field"><label for="n-pass2">${tt("Repita a nova senha")}</label><input id="n-pass2" name="password2" type="password" minlength="8" autocomplete="new-password" required></div>
    <button class="btn primary" type="submit">${inv?tt("Criar senha e entrar"):tt("Salvar nova senha")}</button>
    ${S.recoveryForced?"":`<button class="btn ghost sm" type="button" data-act="sendreset">${tt("Prefiro receber um link por e-mail")}</button><button class="btn ghost sm" type="button" data-act="cancelpass">${tt("Cancelar")}</button>`}
  </form>`;
}
/* v1.181: na rota #conta a tela de baixo (S.under) é desenhada e a Conta abre no painel lateral */
function render(){ const real=S.view; if(real==="conta") S.view=S.under||S.lastMain||"painel"; try{ render0(); } finally{ S.view=real; } chromeSync(); }
function render0(){ if(window.farolClose&&S.fpopId) farolClose(); renderOffbar();
  if(S.authReady && S.session && S.recovery){ $("#view").innerHTML=vNewPass(); $("#nav").hidden=true; $("#tankpick").hidden=true; return; }
  if(S.ro){ $("#robar").textContent=S.share?(S.share.expires?tt("Aquário compartilhado · só para ver · link válido até {d}",{d:fmtDT(S.share.expires)}):tt("Aquário compartilhado · só para ver")):"";
    if(S.roDead){ $("#view").innerHTML=vShareGone(); $("#nav").hidden=true; $("#tankpick").hidden=true; return; }
    if(!S.share){ $("#nav").hidden=true; $("#tankpick").hidden=true; return; } }
  if(S.authReady && !S.session && (S.view==="politica"||S.view==="termos")){ $("#view").innerHTML=odOk("legal")?vLegal(S.view):odWait("legal",()=>render()); $("#nav").hidden=true; $("#tankpick").hidden=true; return; }
  if(S.authReady && !S.session){ $("#view").innerHTML=vLogin(); $("#nav").hidden=true; $("#tankpick").hidden=true; return; }
  /* v1.250 · TY-002: quem entrou pelo link do beta responde ao consentimento antes de usar o app (Termos e Política continuam abrindo) */
  if(S.authReady && S.session && !S.recovery && betaAsk() && S.view!=="politica" && S.view!=="termos"){ $("#view").innerHTML=odOk("beta")?tyBeta.consent():odWait("beta",()=>render()); $("#nav").hidden=true; $("#tankpick").hidden=true; return; }
  $("#nav").hidden=false; renderTankPick();
  const v=S.view; document.querySelectorAll("nav a").forEach(a=>a.toggleAttribute("aria-current",false)||a.setAttribute("aria-current",a.dataset.v===(v==="lembretes"?"painel":v==="biblioteca"?(["painel","parametros","habitantes","wishlist"].includes(S.libFrom)?S.libFrom:""):v==="comparar"?"":v)?"page":"false"));
  const html = (S.tanksLoaded&&!S.tanks.length&&v!=="conta"&&v!=="log"&&v!=="ex"&&v!=="lixeira"&&v!=="compartilhar"&&v!=="backup"&&v!=="sobre"&&v!=="idioma"&&v!=="privacidade"&&v!=="estatisticas"&&v!=="biblioteca"&&v!=="comparar"&&v!=="aquarios"&&v!=="uso"&&v!=="convidados"&&v!=="convidar"&&v!=="convidado"&&v!=="reportes"&&v!=="politica"&&v!=="termos"&&v!=="excluir"&&v!=="email"&&v!=="senha")?vNoTank(): v==="aquarios"?vAquarios(): v==="parametros"?vParametros(): v==="habitantes"?vHabitantes(): v==="wishlist"?vHabitantes(): v==="conta"?vConta(): v==="log"?vLog(): v==="lixeira"?vLixeira(): v==="ex"?vEx(): v==="compartilhar"?vShare(): v==="convidados"?vConvidados(): v==="convidar"?vConvidar(): v==="convidado"?vConvidado(): v==="backup"?vBackup(): v==="idioma"?vIdioma(): v==="sobre"?vSobre(): v==="privacidade"?vPrivacidade(): v==="estatisticas"?vEstatisticas(): v==="biblioteca"?(odOk("biblioteca")?vBiblioteca():odWait("biblioteca",()=>{ if(S.view==="biblioteca") render(); })): v==="comparar"?(odOk("biblioteca")?vComparar():odWait("biblioteca",()=>{ if(S.view==="comparar") render(); })): v==="politica"||v==="termos"||v==="excluir"?(odOk("legal")?(v==="excluir"?vExcluir():vLegal(v)):odWait("legal",()=>{ if(["politica","termos","excluir"].includes(S.view)) render(); })): v==="lembretes"?vLembretes(): v==="uso"&&window.tyUso?tyUso.page(): v==="reportes"?(odOk("reportar")?vReportes():odWait("reportar",()=>{ if(S.view==="reportes") render(); })): v==="importar"?(odOk("importar")?vImportar():odWait("importar",()=>{ if(S.view==="importar") render(); })): v==="email"||v==="senha"?(odOk("seg")?(v==="email"?vEmail():vSenha()):odWait("seg",()=>{ if(["email","senha"].includes(S.view)) render(); })): vPainel();
  const view=$("#view"); const hadQ=document.activeElement&&document.activeElement.id==="q"; const pos=hadQ?document.activeElement.selectionStart:0;
  view.innerHTML=html; wishPeek();
  if(hadQ){ const q=$("#q"); if(q){ q.focus(); try{q.setSelectionRange(pos,pos);}catch(e){} } }
  if(S.fsOpen) drawFS();
}

/* v1.202: a busca de Habitantes e Wishlist troca só a lista, não a tela inteira. O campo fica como está (no iPhone a tela não pula para ele),
   os cards que continuam aparecendo são os mesmos (as fotos não recarregam) e a página não encolhe por baixo de onde a pessoa está, então o topo não sobe nem desce. */
function keepH(el){ if(!el) return; const d=document.documentElement; const need=Math.ceil(scrollY+innerHeight-(d.scrollHeight-el.offsetHeight)); el.style.minHeight=need>0?need+"px":""; el.style.alignContent=need>0?"start":""; }
function habQuick(){ const sec=document.querySelector("#view>.sec"), fb=sec&&sec.querySelector(".fbar");
  if(!fb||(S.view!=="habitantes"&&S.view!=="wishlist")) return render();
  const tmp=document.createElement("div"); tmp.innerHTML=vHabitantes(); const ns=tmp.querySelector(".sec"), nf=ns&&ns.querySelector(".fbar"); if(!nf) return render();
  const old=new Map(); sec.querySelectorAll(".grid>[data-id]").forEach(n=>old.set(n.dataset.id,n));
  ns.querySelectorAll(".grid>[data-id]").forEach(n=>{ const o=old.get(n.dataset.id); if(o) n.replaceWith(o); });
  keepH(sec);
  [...fb.children].forEach(ch=>{ if(!ch.classList.contains("frow")) ch.remove(); }); [...nf.children].forEach(ch=>{ if(!ch.classList.contains("frow")) fb.appendChild(ch); });
  while(fb.nextSibling) fb.nextSibling.remove(); while(nf.nextSibling) sec.appendChild(nf.nextSibling); }

/* ---------- aquários ---------- */
S.rowTank={tests:new Map(),corals:new Map(),reminders:new Map()}; S.allRems=[]; S.rmOpen=(()=>{ try{ return localStorage.getItem("ty-rm-open")==="1"; }catch(_){ return false; } })();
const tankOf=(col,id)=>S.rowTank[col].get(id)||"";
function curTank(){ return S.tanks.find(t=>t.id===S.tank)||null; }
function applyTank(){
  if(S.tanksLoaded && S.tanks.length && !curTank()) setTank(S.tanks[0].id,true);
  S.tests=S.allTests.filter(t=>tankOf("tests",t.id)===S.tank).concat(S.ro?[]:Q.forTank(S.tank));
  const mine=S.allCorals.filter(c=>tankOf("corals",c.id)===S.tank);
  S.corals=mine.filter(c=>!c.wish&&!c.gone); S.wish=mine.filter(c=>c.wish&&!c.gone); S.gone=S.allCorals.filter(c=>c.gone&&!c.wish);
}
function setTank(id,silent){ S.tank=id; if(!S.ro) try{ localStorage.setItem("ty-tank",id); }catch(e){} if(!silent){ applyTank(); render(); } }
async function loadTanks(){
  if(S.session&&S.session.offline) throw new Error(tt("Sem conexão."));
  const {data,error}=await S.sb.from("tanks").select("id,data,position,user_id").order("position").order("id"); if(error) throw error;
  /* aquários de quem me convidou vêm depois dos meus; o dono fica num mapa à parte para não ir parar no data do aquário */
  const me=myUid(); S.tkOwn={}; data.forEach(r=>{ S.tkOwn[r.id]=r.user_id||me; });
  const rows=data.filter(r=>!r.user_id||r.user_id===me).concat(data.filter(r=>r.user_id&&r.user_id!==me));
  S.tanks=rows.map(r=>Object.assign({},r.data,{id:r.id,position:r.position})); S.tanksLoaded=true; setTimeout(loadMembers,0); S.tanksFresh=true; PH.prime(S.tanks); applyTank(); render(); offCheck();
}
function tankThumb(t,lg){ return `<span class="tkth ${lg?"lg":""}">${t&&t.photo?`<img data-pid="${esc(t.photo)}" ${thumbSrc(t.photo)} alt="">`:esc((t&&t.emoji)||"🐠")}</span>`; }
function tankMeta(t){ const d=t.dims||{}; const dims=(d.l&&d.w&&d.h)?`${fmt(d.l,0)}×${fmt(d.w,0)}×${fmt(d.h,0)} cm`:""; return [volTxt(t.liters,0),dims].filter(Boolean).join(" · "); }
function renderTankPick(){
  const el=$("#tankpick"); if(!el) return;
  if(!S.session||!S.tanksLoaded){ el.hidden=true; return; } el.hidden=false;
  const t=curTank();
  if(S.ro){ el.innerHTML=`<div class="tpbtn tpro">${tankThumb(t)}<span class="nm">${esc(t?t.name:"")}</span></div>`; return; }
  el.innerHTML=`<button class="tpbtn" type="button" data-act="tptoggle" aria-haspopup="menu" aria-expanded="${!!S.tpOpen}" aria-label="${tt("Aquário selecionado: {n}",{n:esc(t?t.name:tt("nenhum"))})}">${tankThumb(t)}<span class="nm">${esc(t?t.name:tt("Escolher aquário"))}</span><span class="car">▾</span></button>
  ${S.tpOpen?`<div class="tpmenu" role="menu">
    ${S.tanks.map(k=>`<button type="button" role="menuitemradio" aria-checked="${k.id===S.tank}" aria-current="${k.id===S.tank}" data-act="tpselect" data-id="${esc(k.id)}">${tankThumb(k)}<span class="nm">${esc(k.name)}${tankShared(k.id)?`<span class="tp-own">${tt("Do {n}",{n:esc(ownerLabel(tankOwner(k.id)))})}</span>`:""}</span>${k.id===S.tank?`<span class="ico">✓</span>`:""}</button>`).join("")}
    ${S.tanks.length?"<hr>":""}
    ${S.tanks.length?`<button type="button" role="menuitem" data-act="tpedit"><span class="ico">✎</span><span class="nm">${tt("Editar aquários")}</span></button>`:""}
    <button type="button" role="menuitem" data-act="tpnew"><span class="ico">+</span><span class="nm">${tt("Novo aquário")}</span></button>
  </div>`:""}`;
}
/* ---------- Meu perfil (v1.233, TY-006 e TY-007): como te chamamos, nível, unidades e o que espera do app ----------
   Quem já usava o app ajusta aqui sem refazer o primeiro uso. Tudo em user_metadata; as unidades também ficam no aparelho. */
AIC.user='<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>';
function prfSum(){ const m=uMeta(), u=uPref(), nv=ONB_NIV().find(x=>x[0]===m.nivel); return [String(m.chamar||"").trim(),nv?nv[1]:""].filter(Boolean).join(" · ")||tt("Como te chamamos, nível e o que espera do app"); }
function openPerfil(){ const m=uMeta(), u=uPref(); S.prf={chamar:String(m.chamar||""),nivel:m.nivel||"",ut:u.t,uv:u.v,us:u.s,espera:Array.isArray(m.espera)?m.espera.slice():[]}; S.prfOrig=JSON.stringify(S.prf); S.modalKind="perfil"; S.confirm={}; renderModal(); if(window.tyUso) tyUso.ev("abriu_tela","perfil"); }
/* ---------- v1.256: Unidades de medida (preferência do app, fora do perfil). Cada toque já salva. ---------- */
AIC.ruler='<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>';
function openUnid(){ const u=uPref(); S.unid={ut:u.t,uv:u.v,us:u.s}; S.modalKind="unid"; S.confirm={}; renderModal(); if(window.tyUso) tyUso.ev("abriu_tela","unidades"); }
function modalUnid(){ const p=S.unid||{};
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow onb prf" role="dialog" aria-modal="true" aria-label="${tt("Unidades de medida")}">
    <div class="mhead"><h2>${tt("Unidades de medida")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody"><span class="hint">${tt("Valem para todos os aquários e para tudo o que você digita e vê no app.")}</span>
      ${onbUnitsHTML(p,"unidset")}</div></div></div>`; }
async function unidSet(f,v){ const p=S.unid; if(!p||p[f]===v) return; p[f]=v; renderModal();
  const ok=await metaSave({units:{t:p.ut,v:p.uv,s:p.us}}); if(window.tyUso) tyUso.ev("trocou_unidades",p.ut+"_"+p.uv+"_"+p.us);
  toast(ok?tt("Unidades salvas"):tt("Não deu para salvar agora. Tente de novo."),!ok); render(); renderModal(); }
function prfDirty(){ return !!S.prf&&JSON.stringify(S.prf)!==S.prfOrig; }
function modalPerfil(){ const p=S.prf;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow onb prf" role="dialog" aria-modal="true" aria-label="${tt("Meu perfil")}">
    <div class="mhead"><h2>${tt("Meu perfil")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody">
      <div class="field"><label for="prf-chamar">${tt("Como podemos te chamar?")}</label><input id="prf-chamar" data-prf="chamar" maxlength="40" autocomplete="given-name" value="${esc(p.chamar)}"><span class="hint">${tt("Aparece só para você. Fica de fora dos links compartilhados.")}</span></div>
      <div class="field"><span class="onb-lb">${tt("Experiência com aquário marinho")}</span><div class="onb-cards" role="radiogroup" aria-label="${tt("Nível")}">${ONB_NIV().map(([k,t,s])=>onbCard("prfnivel",k,p.nivel===k,ONB_NIV_IC[k],t,s)).join("")}</div><span class="hint">${tt("Isso muda só as dicas que você vê. Nenhuma função fica escondida.")}</span></div>
      <div class="field"><span class="onb-lb">${tt("O que você espera do app")}</span><div class="onb-cards" role="group" aria-label="${tt("O que você espera do app")}">${ONB_ESP().map(([k,ic,t])=>onbCard("prfesp",k,p.espera.includes(k),ic,t,"",true)).join("")}</div></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="prfsave" ${prfDirty()&&!S.saving?"":"disabled"}>${tt("Salvar")}</button></div>
    </div></div></div>`; }
async function prfSave(){ const p=S.prf; if(!p||S.saving) return; S.saving=true; renderModal();
  const data={chamar:p.chamar.trim(),nivel:p.nivel,espera:p.espera.slice()}; /* v1.256: unidades saíram do perfil (Conta → Unidades de medida) */
  const ok=await metaSave(data); S.saving=false;
  if(window.tyUso) tyUso.ev("salvou_perfil");
  if(ok) toast(tt("Perfil salvo")); S.prf=null; closeModalNow(); render(); }
Object.assign(A,{
  prfopen(){ openPerfil(); },
  unidopen(){ openUnid(); },
  unidset(el){ unidSet(el.dataset.f,el.dataset.v); },
  prfnivel(el){ if(!S.prf) return; S.prf.nivel=S.prf.nivel===el.dataset.v?"":el.dataset.v; renderModal(); },
  prfunit(el){ if(!S.prf) return; S.prf[el.dataset.f]=el.dataset.v; renderModal(); },
  prfesp(el){ if(!S.prf) return; const k=el.dataset.v, e=S.prf.espera; S.prf.espera=e.includes(k)?e.filter(x=>x!==k):e.concat(k); renderModal(); },
  prfsave(){ prfSave(); },
  tkprec(el){ if(!S.tk) return; precSet(S.tk,el.dataset.f,el.dataset.v); renderModal(); },
});
document.addEventListener("input",e=>{ const k=e.target.dataset&&e.target.dataset.prf; if(!k||!S.prf) return; S.prf[k]=e.target.value; const b=document.querySelector("[data-act=prfsave]"); if(b) b.disabled=!prfDirty(); });
function vNoTank(){ if(!S.onb) onbNew(); return vOnb(); }
/* lista para editar e reordenar */
function openTanks(){ S.tkOrder=S.tanks.map(t=>t.id); S.modalKind="tanks"; S.confirm={}; renderModal(); }
function orderDirty(){ return JSON.stringify(S.tkOrder||[])!==JSON.stringify(S.tanks.map(t=>t.id)); }
function modalTanks(){
  const ids=S.tkOrder||[]; const by=id=>S.tanks.find(t=>t.id===id);
  const rows=ids.map((id,i)=>{ const t=by(id); if(!t) return ""; const sel=id===S.tank;
    return `<div class="card tkrow ${sel?"sel":""}">
      <button type="button" class="info" data-act="tkpick" data-id="${esc(id)}" aria-label="${tt("Selecionar {n}",{n:esc(t.name)})}" style="display:flex;align-items:center;gap:10px">${tankThumb(t,true)}
        <span style="display:grid;gap:2px;min-width:0"><b>${esc(t.name)}</b><span class="small muted">${esc(tankMeta(t))||"&nbsp;"}</span>${sel?`<span class="chip acc" style="justify-self:start">${tt("Selecionado")}</span>`:""}</span></button>
      <div class="mv"><button class="btn sm" data-act="tkup" data-i="${i}" ${i===0?"disabled":""} aria-label="${tt("Subir {n}",{n:esc(t.name)})}">↑</button><button class="btn sm" data-act="tkdown" data-i="${i}" ${i===ids.length-1?"disabled":""} aria-label="${tt("Descer {n}",{n:esc(t.name)})}">↓</button>
      <button class="btn sm" data-act="tkopen" data-id="${esc(id)}" aria-label="${tt("Detalhes de {n}",{n:esc(t.name)})}">✎</button></div></div>`; }).join("");
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Editar aquários")}">
    <div class="mhead"><h2>${tt("Editar aquários")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody">
      <span class="small muted">${tt("Toque no aquário para selecionar. Use ↑ ↓ para mudar a ordem no menu e ✎ para ver os detalhes.")}</span>
      <div class="tklist">${rows}</div>
      <div class="toolbar" style="justify-content:space-between"><button class="btn" data-act="tpnew">+ ${tt("Novo aquário")}</button>
        <button class="btn primary" data-act="tksaveorder" ${orderDirty()&&!S.saving?"":"disabled"}>${tt("Salvar ordem")}</button></div>
    </div></div></div>`;
}
async function saveOrder(){
  if(!orderDirty()||S.saving) return; S.saving=true; renderModal();
  try{ const ids=S.tkOrder.slice();
    for(let i=0;i<ids.length;i++){ const t=S.tanks.find(x=>x.id===ids[i]); if(t&&!tankShared(t.id)&&t.position!==i){ const {error}=await S.sb.from("tanks").update({position:i,updated_at:new Date().toISOString()}).eq("id",ids[i]); if(error) throw error; } }
    await loadTanks(); S.tkOrder=S.tanks.map(t=>t.id); toast(tt("Ordem salva"));
  }catch(e){ toast(errMsg(e),true); }
  finally{ S.saving=false; if(S.modalKind==="tanks") renderModal(); }
}
/* ficha do aquário (criar e editar) */
function openTankForm(id,from){
  const t=id?S.tanks.find(x=>x.id===id):null; const d=(t&&t.dims)||{};
  S.tk={id:t?t.id:null, name:t?t.name||"":"", l:d.l??"", w:d.w??"", h:d.h??"", liters:t&&t.liters!=null?volIn(t.liters):"", stage:t?t.stage||"":"", setupAt:t?t.setupAt||"":"", setupPrec:t&&t.setupPrec?t.setupPrec:"d", startedAt:t?t.startedAt||"":"", startedPrec:t&&t.startedPrec?t.startedPrec:"d", photo:t?t.photo||"":"", photoLight:t?t.photoLight||"":"", emoji:t?t.emoji||"":"", origPhoto:t?t.photo||"":"", origName:t?t.name||"":"", uploads:[], del:false, from:from||null};
  S.tkOrig=JSON.stringify(tkData()); S.confirm={}; S.modalKind="tank"; S.tpOpen=false; renderTankPick(); renderModal();
  if(!t) setTimeout(()=>{ const n=$("#tk-name"); if(n) n.focus(); },60);
}
function numOrNull(v){ const r=parseNum(v); return r.v==null||r.bad?null:r.v; }
function tkData(){ const k=S.tk; const o={name:String(k.name||"").trim(), dims:{l:numOrNull(k.l),w:numOrNull(k.w),h:numOrNull(k.h)}, liters:volFrom(numOrNull(k.liters)), startedAt:k.startedPrec==="u"?"":k.startedAt||"", photo:k.photo||"", emoji:firstEmoji(k.emoji)}; if(!o.emoji) delete o.emoji;
  /* fase e datas com precisão (TY-008); dados antigos sem fase continuam iguais */
  if(k.stage) o.stage=k.stage; if(k.setupPrec==="u") o.setupPrec="u"; else if(k.setupAt){ o.setupAt=k.setupAt; o.setupPrec=k.setupPrec; } if(o.startedAt&&k.startedPrec!=="d") o.startedPrec=k.startedPrec; if(k.startedPrec==="u") o.startedPrec="u"; if(o.photo&&k.photoLight) o.photoLight=k.photoLight; return o; }
function firstEmoji(v){ v=String(v||"").trim(); if(!v) return ""; try{ if(Intl.Segmenter){ const it=new Intl.Segmenter("pt",{granularity:"grapheme"}).segment(v)[Symbol.iterator]().next(); return it.value?it.value.segment:""; } }catch(e){} return Array.from(v).slice(0,2).join(""); }
const TK_EMOJIS=["🐠","🐟","🐡","🦈","🐙","🦑","🦀","🦐","🐚","🪸","🐢","🌊","⭐","🏝️"];
function tkDirty(){ return !!S.tk && JSON.stringify(tkData())!==S.tkOrig; }
function grossL(){ const d=tkData().dims; return (d.l&&d.w&&d.h)?d.l*d.w*d.h/1000:null; }
function tkLiveUpdate(){ const h=$("#tk-gross"); if(h){ const g=grossL(); h.textContent=g?tt("Volume bruto pelas medidas: {v}",{v:volTxt(g,0)}):""; } }
function tankCounts(id){
  const tests=S.allTests.filter(t=>tankOf("tests",t.id)===id);
  const corals=S.allCorals.filter(c=>tankOf("corals",c.id)===id);
  const photos=new Set(); let frags=0;
  corals.forEach(c=>{ const cv=c.cover||{}; [cv.blue,cv.white].forEach(x=>x&&photos.add(x)); (c.gallery||[]).forEach(g=>g.id&&photos.add(g.id)); (c.frags||[]).forEach(f=>{ frags++; const p=f.photos||{}; [p.blue,p.white].forEach(x=>x&&photos.add(x)); }); });
  const t=S.tanks.find(x=>x.id===id); if(t&&t.photo) photos.add(t.photo);
  return {tests:tests.length, corals:corals.length, frags, photos:[...photos]};
}
function modalTank(){
  const k=S.tk, isNew=!k.id, g=grossL();
  const delBox=(!isNew&&k.del)?(()=>{ const n=tankCounts(k.id); const last=S.tanks.length<=1;
    return `<div class="card dangerbox"><h3 style="color:var(--bad)">${tt("Excluir “{n}”",{n:esc(k.origName)})}</h3>
      ${last?`<span class="small">${tt("Este é o seu único aquário. Crie outro antes de excluir este.")}</span>`:`
      <span class="small">${tt("<b>Todos os dados deste aquário serão apagados</b> e isso não pode ser desfeito:")}</span>
      <ul class="small"><li>${ttn(n.tests,"{n} teste de água","{n} testes de água")}</li><li>${tt("{c} da aba Habitantes e {f}",{c:ttn(n.corals,"{n} item","{n} itens"),f:ttn(n.frags,"{n} muda","{n} mudas")})}</li><li>${ttn(n.photos.length,"{n} foto, que fica {d} dias na lixeira de fotos","{n} fotos, que ficam {d} dias na lixeira de fotos",{d:TRASH_DAYS})}</li></ul>
      <span class="small muted">${tt("Se quiser guardar uma cópia, exporte o backup no menu ☰ › Backup antes.")}</span>
      <div class="field"><label for="tk-delname">${tt("Para confirmar, digite o nome do aquário")}</label><input id="tk-delname" autocomplete="off" placeholder="${esc(k.origName)}"></div>
      <div class="toolbar" style="justify-content:space-between"><button type="button" class="btn ghost" data-act="tkdelcancel">${tt("Cancelar")}</button>
        <button type="button" class="btn danger" id="tk-delgo" data-act="tkdelgo" disabled>${tt("Excluir definitivamente")}</button></div>`}
    </div>`; })():"";
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${isNew?tt("Novo aquário"):tt("Detalhes do aquário")}">
    <div class="mhead"><h2>${isNew?tt("Novo aquário"):esc(k.origName)}</h2><button class="btn" data-act="close">${k.from?tt("Voltar"):tt("Fechar")}</button></div>
    <form class="mbody" id="tankform">
      <div class="tkphoto"><div class="ph">${k.photo?`<img data-pid="${esc(k.photo)}" src="${esc(imgURL(k.photo))}" alt="">`:`<span class="small">${tt("sem foto")}</span>`}</div>
        <div style="display:grid;gap:6px;justify-items:start"><button type="button" class="btn sm" data-act="tkphoto">${k.photo?tt("Trocar foto"):tt("Enviar foto")}</button>
        ${k.photo?`<button type="button" class="btn sm ghost danger" data-act="tkphotodel">${tt("Remover foto")}</button>`:""}</div></div>
      <div class="form">
        <div class="field wide"><label for="tk-name">${tt("Nome")}</label><input id="tk-name" data-tk="name" required maxlength="60" value="${esc(k.name)}" placeholder="${tt("Display, Nano, Mudário…")}"></div>
        <div class="field wide"><label for="tk-emoji">${tt("Emoji")}</label><div class="emrow"><input id="tk-emoji" class="emin" data-tk="emoji" autocomplete="off" value="${esc(k.emoji||"")}" placeholder="🐠" aria-label="${tt("Emoji do aquário")}">${TK_EMOJIS.map(e=>`<button type="button" class="embtn" data-act="tkemoji" data-v="${e}" aria-pressed="${firstEmoji(k.emoji)===e}" aria-label="${tt("Usar {e}",{e})}">${e}</button>`).join("")}</div><span class="hint">${tt("Toque num sugerido ou digite qualquer emoji. Aparece no seletor quando o aquário não tem foto.")}</span></div>
        <div class="field"><label for="tk-l">${tt("Comprimento (cm)")}</label><input id="tk-l" data-tk="l" inputmode="decimal" autocomplete="off" value="${esc(String(k.l).replace(".",","))}"></div>
        <div class="field"><label for="tk-w">${tt("Largura (cm)")}</label><input id="tk-w" data-tk="w" inputmode="decimal" autocomplete="off" value="${esc(String(k.w).replace(".",","))}"></div>
        <div class="field"><label for="tk-h">${tt("Altura (cm)")}</label><input id="tk-h" data-tk="h" inputmode="decimal" autocomplete="off" value="${esc(String(k.h).replace(".",","))}"></div>
        <div class="field"><label for="tk-liters">${vU()==="gal"?tt("Volume (gal)"):tt("Litragem (L)")}</label><input id="tk-liters" data-tk="liters" inputmode="decimal" autocomplete="off" value="${esc(String(k.liters))}"><span class="hint" id="tk-gross">${g?tt("Volume bruto pelas medidas: {v}",{v:volTxt(g,0)}):""}</span></div>
        <div class="field wide"><label for="tk-stage">${tt("Fase do aquário")}</label><select id="tk-stage" data-tk="stage"><option value="">${tt("Não informada")}</option>${ONB_FASE().map(([v,,l])=>`<option value="${v}" ${k.stage===v?"selected":""}>${esc(l)}</option>`).join("")}</select><span class="hint">${tt("Quem muda a fase é você. O app nunca considera um aquário ciclado só pelo tempo.")}</span></div>
        <div class="field wide">${precField("tk","setup",tt("Início da montagem"),k.setupAt,k.setupPrec)}</div>
        <div class="field wide">${precField("tk","started",tt("Início da ciclagem"),k.startedAt,k.startedPrec)}<span class="hint">${tt("Com a data exata, o Painel mostra o “Dia N”.")}</span></div>
      </div>
      <div class="toolbar" style="justify-content:space-between">
        ${isNew?"<span></span>":(k.del?"<span></span>":tankShared(k.id)?`<span class="small muted">${tt("Só o dono pode excluir este aquário.")}</span>`:`<button type="button" class="btn ghost danger" data-act="tkdel">${tt("Excluir aquário")}</button>`)}
        <button type="submit" class="btn primary" ${S.saving?"disabled":""}>${isNew?tt("Adicionar aquário"):tt("Salvar alterações")}</button></div>
      ${delBox}
    </form></div></div>`;
}
function closeTankForm(keepUploads){
  const k=S.tk; if(k&&!keepUploads){ const up=(k.uploads||[]).filter(x=>x); if(up.length&&S.sb) S.sb.storage.from("photos").remove(up).catch(()=>{}); }
  const from=k&&k.from; S.tk=null; S.confirm={};
  if(from==="tanks"){ openTanks(); return; }
  S.modalKind=null; renderModal();
}
async function saveTank(){
  const k=S.tk; if(!k||S.saving) return;
  if(!(precOk(k.setupAt,k.setupPrec)&&precOk(k.startedAt,k.startedPrec))){ toast(tt("Data incompleta. Escolha a data ou toque em Não sei."),true); return; }
  const d=tkData(); if(!d.name){ toast(tt("Informe o nome do aquário."),true); const n=$("#tk-name"); if(n) n.focus(); return; }
  for(const [f,l] of [["l",tt("Comprimento")],["w",tt("Largura")],["h",tt("Altura")],["liters",tt("Litragem")]]){ const r=parseNum(k[f]); if(r.bad||(r.v!=null&&r.v<0)){ toast(tt("Confira o valor de {l}. Use números, com vírgula ou ponto.",{l}),true); return; } }
  const isNew=!k.id; const id=k.id||rid("k");
  const pos=isNew?(S.tanks.reduce((m,t)=>Math.max(m,t.position||0),-1)+1):(S.tanks.find(t=>t.id===id)||{}).position||0;
  d.updatedAt=new Date().toISOString();
  /* v1.233: guarda tudo o que a ficha não edita (alvos, parâmetros próprios, planejamento...); antes só alvos e planejamento passavam adiante */
  const cur0=S.tanks.find(t=>t.id===id); if(cur0){ const keep=Object.assign({},cur0); ["id","position","name","dims","liters","startedAt","startedPrec","setupAt","setupPrec","stage","photo","photoLight","emoji","updatedAt"].forEach(x=>delete keep[x]); Object.keys(keep).forEach(x=>{ if(!(x in d)) d[x]=keep[x]; }); if(d.targets&&!d.ttype) d.ttype="custom"; }
  S.saving=true; renderModal();
  try{
    const {error}=await S.sb.from("tanks").upsert({id,data:d,position:pos,updated_at:d.updatedAt}); if(error) throw error;
    if(k.origPhoto&&k.origPhoto!==d.photo) trashPhotos([{path:k.origPhoto,kind:"tank",ref_id:id,ref_name:d.name||""}]);
    const stale=(k.uploads||[]).filter(x=>x&&x!==d.photo); if(stale.length) S.sb.storage.from("photos").remove(stale).catch(()=>{});
    k.uploads=[];
    await loadTanks(); if(isNew) setTank(id);
    toast(isNew?tt("Aquário adicionado"):tt("Alterações salvas"));
    S.saving=false; closeTankForm(true);
  }catch(e){ toast(errMsg(e),true); S.saving=false; renderModal(); }
}
async function deleteTank(){
  const k=S.tk; if(!k||!k.id||S.saving) return; if(S.tanks.length<=1) return;
  const inp=$("#tk-delname"); if(!inp||inp.value.trim()!==String(k.origName||"").trim()){ toast(tt("Digite o nome do aquário para confirmar."),true); return; }
  const id=k.id; const n=tankCounts(id); S.saving=true; const b=$("#tk-delgo"); if(b){ b.disabled=true; b.textContent=tt("Excluindo…"); }
  try{
    const {error}=await S.sb.from("tanks").delete().eq("id",id); if(error) throw error;
    await trashPhotos(n.photos.map(p=>({path:p,kind:"tank_deleted",ref_id:id,ref_name:k.origName||""})));
    const up=(k.uploads||[]).filter(x=>x&&!n.photos.includes(x)); if(up.length) S.sb.storage.from("photos").remove(up).catch(()=>{});
    k.uploads=[];
    if(S.tank===id){ const next=S.tanks.find(t=>t.id!==id); if(next) setTank(next.id,true); }
    await Promise.all([loadTanks(), S.db.reload()]);
    toast(n.photos.length?tt("Aquário excluído. As fotos ficam na lixeira por {n} dias.",{n:TRASH_DAYS}):tt("Aquário excluído"));
    S.saving=false; k.from=k.from||null; closeTankForm(true);
  }catch(e){ S.saving=false; toast(errMsg(e),true); renderModal(); }
}
Object.assign(A,{
  trrestore(el){ trashRestore(el.dataset.p); },
  tptoggle(){ S.tpOpen=!S.tpOpen; renderTankPick(); },
  tpselect(el){ S.tpOpen=false; if(el.dataset.id!==S.tank){ setTank(el.dataset.id); toast(tt("Aquário: {n}",{n:(curTank()||{}).name||""})); } else renderTankPick(); },
  tpedit(){ S.tpOpen=false; renderTankPick(); openTanks(); },
  tpnew(){ const from=S.modalKind==="tanks"?"tanks":null; if(from&&orderDirty()){ toast(tt("Salve ou descarte a nova ordem primeiro."),true); return; } S.tpOpen=false; openTankForm(null,from); },
  tkpick(el){ setTank(el.dataset.id); renderModal(); },
  tkup(el){ const i=+el.dataset.i; const o=S.tkOrder; if(i>0){ [o[i-1],o[i]]=[o[i],o[i-1]]; } S.confirm={}; renderModal(); },
  tkdown(el){ const i=+el.dataset.i; const o=S.tkOrder; if(i<o.length-1){ [o[i+1],o[i]]=[o[i],o[i+1]]; } S.confirm={}; renderModal(); },
  tksaveorder(){ saveOrder(); },
  tkemoji(el){ if(!S.tk) return; S.tk.emoji=el.dataset.v; renderModal(); },
  tkopen(el){ if(orderDirty()){ toast(tt("Salve ou descarte a nova ordem primeiro."),true); return; } openTankForm(el.dataset.id,"tanks"); },
  async tkphoto(){ const id=await uploadPhoto(4/3); if(!id||!S.tk) return; S.tk.uploads.push(id); S.tk.photo=id; S.tk.photoLight=""; renderModal(); const l=await askLight(); if(S.tk&&S.tk.photo===id) S.tk.photoLight=l||""; toast(tt("Foto enviada. Toque em Salvar para manter.")); },
  tkphotodel(){ if(!S.tk) return; S.tk.photo=""; renderModal(); },
  tkdel(){ if(!S.tk) return; S.tk.del=true; renderModal(); setTimeout(()=>{ const i=$("#tk-delname"); if(i){ i.scrollIntoView({block:"center"}); } },60); },
  tkdelcancel(){ if(!S.tk) return; S.tk.del=false; renderModal(); },
  tkdelgo(){ deleteTank(); },
});

Object.assign(A,{
  logent(el){ const L=S.log; if(!L) return; L.ent=el.dataset.e||""; document.querySelectorAll('[data-act="logent"]').forEach(b=>b.setAttribute("aria-pressed",b===el)); logLoad(L); },
  logmore(el){ logLoad(el.dataset.w==="c"?S.logC:S.log,true); },
  coralLog(){ openCoralLog(); },
  lgclose(){ $("#cropper").innerHTML=""; S.logC=null; },
});
Object.assign(A,{
  shpg(el){ const H=S.shr; if(!H) return; H.pages=shToggle(H.pages,el.dataset.v); render(); },
  shdur(el){ if(!S.shr) return; S.shr.dur=el.dataset.v; render(); if(el.dataset.v==="date"){ const d=$("#sh-date"); if(d&&!S.shr.date) try{ d.showPicker(); }catch(_){} } },
  async shcreate(){ const H=S.shr; if(!H||H.busy) return; if(!H.tank){ toast(tt("Cadastre um aquário primeiro."),true); return; }
    let exp=null;
    if(H.dur==="date"){ if(!H.date){ toast(tt("Escolha a data em que o link para de valer."),true); return; } const d=new Date(H.date+"T23:59:59"); if(isNaN(d)||d.getTime()<=Date.now()){ toast(tt("Escolha uma data a partir de amanhã."),true); return; } exp=d.toISOString(); }
    else if(H.dur!=="perm"){ exp=new Date(Date.now()+(+H.dur)*864e5).toISOString(); }
    H.busy=true; render();
    try{ const {data,error}=await S.sb.from("shares").insert({tank_id:H.tank,scope:shScopeOf(H.pages),pages:H.pages,expires_at:exp}).select("id,token,tank_id,scope,pages,expires_at,created_at").single(); if(error) throw error;
      H.list=[data].concat((H.list||[]).filter(r=>r.id!==data.id)); H.busy=false; if(window.tyUso) tyUso.ev("criou_link"); render();
      toast(await shCopy(data.token)?tt("Link criado e copiado"):tt("Link criado. Toque em Copiar link")); }
    catch(e){ H.busy=false; render(); toast(errMsg(e),true); } },
  shedit(el){ const H=S.shr; if(!H) return; const r=(H.list||[]).find(x=>x.id===el.dataset.id); if(!r) return;
    const d=r.expires_at?new Date(r.expires_at):null; const ds=d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`:"";
    H.ed={id:r.id,pages:shPagesOf(r),dur:"keep",date:ds,busy:false}; render(); },
  shepg(el){ const E=S.shr&&S.shr.ed; if(!E) return; E.pages=shToggle(E.pages,el.dataset.v); render(); },
  shedur(el){ const E=S.shr&&S.shr.ed; if(!E) return; E.dur=el.dataset.v; render(); if(E.dur==="date"){ const d=$("#she-date"); if(d&&!E.date) try{ d.showPicker(); }catch(_){} } },
  shecancel(){ if(S.shr) S.shr.ed=null; render(); },
  async shesave(){ const H=S.shr, E=H&&H.ed; if(!E||E.busy) return; const r=(H.list||[]).find(x=>x.id===E.id); if(!r){ H.ed=null; render(); return; }
    const upd={}; if(E.pages.join()!==shPagesOf(r).join()){ upd.pages=E.pages; upd.scope=shScopeOf(E.pages); }
    if(E.dur!=="keep"){ const x=shExp(E.dur,E.date); if(x.err){ toast(x.err,true); return; } upd.expires_at=x.exp; }
    if(!Object.keys(upd).length){ H.ed=null; render(); toast(tt("Nada mudou")); return; }
    E.busy=true; render();
    try{ const {data,error}=await S.sb.from("shares").update(upd).eq("id",E.id).select("id,token,tank_id,scope,pages,expires_at,created_at"); if(error) throw error;
      if(!data||!data.length) throw Object.assign(new Error(tt("Não encontrei esse link. Ele pode ter expirado ou sido encerrado.")),{nf:true});
      H.list=(H.list||[]).map(x=>x.id===E.id?data[0]:x); H.ed=null; render(); toast(tt("Link atualizado. O endereço continua o mesmo")); }
    catch(e){ E.busy=false; render(); toast(e&&e.code==="22023"&&e.message?tt(e.message):(e&&!e.code&&e.nf?tt(e.message):errMsg(e)),true); if(e&&(e.code==="22023"||e.nf)) loadShares(); } }, /* i18n: dinâmico (mensagem do servidor) */
  async shcopy(el){ const ok=await shCopy(el.dataset.t); toast(ok?tt("Link copiado"):tt("Não consegui copiar. Segure o link para copiar."),!ok); },
  async shsend(el){ try{ await navigator.share({title:tt("Meu aquário no Tank You"),url:shareURL(el.dataset.t)}); }catch(e){} },
  async shend(el){ const id=el.dataset.id; if(!armConfirm("sh"+id)){ render(); setTimeout(()=>{ if(S.view==="compartilhar") render(); },4100); return; }
    S.confirm["sh"+id]=false;
    try{ const {error}=await S.sb.from("shares").delete().eq("id",id); if(error) throw error; if(S.shr) S.shr.list=(S.shr.list||[]).filter(r=>r.id!==id); render(); toast(tt("Link encerrado")); }
    catch(e){ render(); toast(errMsg(e),true); } },
});
/* ---------- convidar aquarista (prévia): quem cuida junto dos aquários ----------
   Os dados continuam na conta de quem é dono do aquário. A tabela members diz quem mais pode ver e editar.
   Quem convida segue como administrador; o convidado edita tudo nos aquários liberados, cria links e convida outras pessoas para eles. */
const CV_ST={enviado:[tt("Aguardando"),"warn"],ativo:[tt("Ativo"),"ok"],suspenso:[tt("Suspenso"),"neutral"]};
const CV_SEL="id,owner_id,member_id,email,nome,invited_by,status,all_tanks,tank_ids,owner_label,created_at,accepted_at,sent_at";
function myUid(){ return (S.session&&S.session.user&&S.session.user.id)||""; }
function myMail(){ return String((S.session&&S.session.user&&S.session.user.email)||"").toLowerCase(); }
function myNome(){ const m=S.session&&S.session.user&&S.session.user.user_metadata; return (m&&m.nome)||""; }
function tankOwner(id){ return (S.tkOwn&&S.tkOwn[id])||myUid(); }
function tankShared(id){ const o=S.tkOwn&&S.tkOwn[id]; return !!o&&o!==myUid(); }
function cvList(){ return (S.cv&&S.cv.list)||[]; }
/* o meu vínculo ativo com a conta de outra pessoa */
function cvMine(oid){ return cvList().find(r=>r.owner_id===oid&&r.member_id===myUid()&&r.status==="ativo"); }
function cvFirst(s){ return String(s||"").trim().split(/\s+/)[0]||""; }
function cvName(uid){ if(!uid) return ""; if(uid===myUid()) return tt("você");
  const m=cvList().find(r=>r.member_id===uid); if(m) return m.nome||m.email;
  const o=cvList().find(r=>r.owner_id===uid&&r.owner_label); return o?cvFirst(o.owner_label):tt("outra pessoa"); }
function ownerLabel(oid){ const m=cvList().find(r=>r.owner_id===oid&&r.owner_label); return m?cvFirst(m.owner_label):tt("outra pessoa"); }
/* contas em que posso convidar: a minha e as de quem me convidou */
function cvOwners(){ const me=myUid(), o=[me]; cvList().forEach(r=>{ if(r.member_id===me&&r.status==="ativo"&&!o.includes(r.owner_id)) o.push(r.owner_id); }); return o; }
function cvTanksOf(oid){ return (S.tanks||[]).filter(t=>tankOwner(t.id)===oid); }
/* null = todos os aquários daquela conta */
function cvScope(oid){ if(oid===myUid()) return null; const m=cvMine(oid); return !m?[]:m.all_tanks?null:(m.tank_ids||[]); }
function cvCanManage(r){ return r.owner_id===myUid()||(r.invited_by===myUid()&&!!cvMine(r.owner_id)); }
function cvTanksLabel(r){ if(r.all_tanks) return tt("Todos os aquários"); const ns=(r.tank_ids||[]).map(id=>{ const t=(S.tanks||[]).find(x=>x.id===id); return t?t.name:null; }).filter(Boolean);
  return ns.length?ns.join(", "):ttn((r.tank_ids||[]).length,"{n} aquário","{n} aquários"); }
async function loadMembers(){ if(S.ro||!S.sb||!S.session||S.session.offline) return; const C=S.cv=S.cv||{}; if(C.loading) return; C.loading=true; C.err="";
  try{ const {data,error}=await S.sb.from("members").select(CV_SEL).order("created_at"); if(error) throw error; C.list=data||[]; }
  catch(e){ C.list=C.list||[]; C.err=errMsg(e); }
  C.loading=false; cvPending(); try{ ntSync(); }catch(_){} if(["convidados","convidar","convidado","conta","aquarios"].includes(S.view)) safeRender(); else renderTankPick(); }
async function cvErr(error){ try{ const j=error&&error.context&&await error.context.json(); if(j&&j.error) return j.error; }catch(_){} return errMsg(error); }
/* convite que chegou para o meu e-mail: pergunta uma vez por sessão; quem veio pelo link do e-mail já aceitou lá */
function cvPending(){ const me=myMail(); if(!me||S.recovery) return; const C=S.cv; C.asked=C.asked||{};
  const p=cvList().filter(r=>r.status==="enviado"&&!r.member_id&&String(r.email).toLowerCase()===me&&r.owner_id!==myUid()&&!C.asked[r.id]);
  if(!p.length) return; p.forEach(r=>C.asked[r.id]=true);
  if(S.inviteFlow){ S.inviteFlow=false; (async()=>{ for(const r of p) await cvAnswer(r,true,true); })(); return; }
  cvAsk(p[0]); }
function cvAsk(r){ const host=document.createElement("div"); document.body.appendChild(host);
  const who=esc(cvFirst(r.owner_label)||tt("Uma pessoa")), tk=r.all_tanks?tt("todos os aquários"):cvTanksLabelFromInvite(r);
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" style="z-index:120"><div class="modal narrow sheet" role="alertdialog" aria-modal="true" aria-label="${tt("Convite para cuidar de um aquário")}"><div class="mhead"><h2>${tt("{n} convidou você",{n:who})}</h2></div><div class="mbody">
    <p class="small muted">${tt("Para cuidar junto de {t}. Você vai poder ver e editar tudo, e receber os lembretes no celular. Os seus aquários continuam só seus.",{t:esc(tk)})}</p>
    <div class="toolbar" style="flex-wrap:wrap"><button class="btn primary" type="button" data-act="cvyes">${tt("Aceitar convite")}</button><button class="btn ghost" type="button" data-act="cvno">${tt("Recusar")}</button><button class="btn ghost" type="button" data-cvx="1">${tt("Decidir depois")}</button></div><p class="small muted" style="margin:10px 0 0">${tt("Se decidir depois, o convite fica guardado no sino, no topo da tela.")}</p></div></div></div>`;
  host.addEventListener("click",async e=>{ const b=e.target.closest("button"); if(!b) return; e.stopPropagation();
    if(b.dataset.cvx){ host.remove(); return; }
    b.disabled=true; const ok=await cvAnswer(r,b.dataset.act==="cvyes"); if(ok) host.remove(); else b.disabled=false; }); }
/* o nome dos aquários só aparece para quem já aceitou; antes disso o convite mostra quantos são */
function cvTanksLabelFromInvite(r){ const n=(r.tank_ids||[]).length; return ttn(n,"um aquário","{n} aquários"); }
async function cvAnswer(r,yes,quiet){
  try{ const {error}=await S.sb.rpc("invite_answer",{p_id:r.id,p_accept:!!yes}); if(error) throw error;
    if(window.tyUso) tyUso.ev(yes?"aceitou_convite":"recusou_convite");
    if(yes){ await loadTanks(); if(S.db&&S.db.reload) await S.db.reload(); const t=(S.tanks||[]).find(x=>tankOwner(x.id)===r.owner_id); if(t&&!quiet) setTank(t.id); }
    await loadMembers(); toast(yes?(cvFirst(r.owner_label)?tt("Pronto. Os aquários de {n} já estão no seu app",{n:cvFirst(r.owner_label)}):tt("Pronto. Os aquários de quem convidou você já estão no seu app")):tt("Convite recusado")); return true; }
  catch(e){ toast(errMsg(e),true); return false; } }

function cvAv(s){ return `<span class="cv-av" aria-hidden="true">${esc((String(s||"?").trim()[0]||"?").toUpperCase())}</span>`; }
function cvRow(r){ const st=CV_ST[r.status]||["",""], go=cvCanManage(r);
  const by=r.invited_by&&r.invited_by!==r.owner_id?tt("Convite de {n}",{n:esc(cvName(r.invited_by))}):"";
  const sub=[r.nome?esc(r.email):"",esc(cvTanksLabel(r)),by].filter(Boolean).join(" · ");
  const inner=`${cvAv(r.nome||r.email)}<span class="ac-tx"><span class="ac-t">${esc(r.nome||r.email)}</span><span class="ac-s">${sub}</span></span><span class="chip ${st[1]}">${st[0]}</span>${go?`<span class="ac-cv">${aIco("chev")}</span>`:""}`;
  return go?`<a class="ac-r" href="#convidado/${esc(r.id)}" aria-label="${tt("{n}, {s}. Editar acesso",{n:esc(r.nome||r.email),s:st[0]})}">${inner}</a>`:`<div class="ac-r">${inner}</div>`; }
function vConvidados(){ const C=S.cv=S.cv||{}; if(!C.list&&!C.loading) setTimeout(loadMembers,0);
  const me=myUid(), L=C.list;
  const head=`<div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Convidar aquarista")}</h2></div>`;
  if(!L) return `<section class="sec acct">${head}${tyLoader()}</section>`;
  const owners=cvOwners();
  const secs=owners.map(oid=>{ const rows=L.filter(r=>r.owner_id===oid&&r.member_id!==me);
    const title=oid===me?tt("Pessoas que cuidam dos meus aquários"):tt("Na conta de {n}",{n:esc(ownerLabel(oid))});
    return aSec(title,rows.length?rows.map(cvRow).join(""):`<div class="ac-r"><span class="ac-tx"><span class="ac-s">${tt("Ninguém convidado ainda.")}</span></span></div>`); }).join("");
  const mine=L.filter(r=>r.member_id===me&&r.owner_id!==me);
  const mineSec=mine.length?aSec(tt("Aquários que eu cuido"),mine.map(r=>{ const arm=S.confirm["cvl"+r.id], ts=cvTanksOf(r.owner_id).map(t=>t.name).join(", ");
    return `<div class="ac-r cv-mine">${cvAv(r.owner_label)}<span class="ac-tx"><span class="ac-t">${cvFirst(r.owner_label)?tt("Do {n}",{n:esc(cvFirst(r.owner_label))}):tt("Do dono")}</span><span class="ac-s">${r.status==="suspenso"?tt("Acesso suspenso por quem convidou"):esc(ts||cvTanksLabel(r))}</span></span>
      <button type="button" class="btn sm ghost danger" data-act="cvleave" data-id="${esc(r.id)}">${arm?tt("Toque de novo para sair"):tt("Sair")}</button></div>`; }).join("")):"";
  return `<section class="sec acct cv">${head}
    <div class="card cv-intro"><h3>${tt("Cuidar junto")}</h3>
      <span class="small muted">${tt("Quem você convida vê e edita tudo nos aquários que você liberar: habitantes, testes, alvos, parâmetros, lembretes e links. Os dados continuam na sua conta, e você pode suspender ou remover o acesso quando quiser.")}</span>
      <div class="row"><a class="btn primary" href="#convidar">+ ${tt("Convidar aquarista")}</a></div></div>
    ${C.err?`<div class="card"><span class="small muted">${esc(C.err)}</span></div>`:""}
    ${secs}${mineSec}
  </section>`; }
/* formulário de convite */
function cvForm(){ const owners=cvOwners(); const F=S.cvf=S.cvf||{owner:owners[0],email:"",nome:"",meu:myNome(),all:true,tanks:[],busy:false};
  if(!owners.includes(F.owner)) F.owner=owners[0]; const sc=cvScope(F.owner); if(sc&&F.all){ F.all=false; } return F; }
function cvPick(F,scope){ const ts=cvTanksOf(F.owner).filter(t=>!scope||scope.includes(t.id));
  return `<div class="cv-tks" role="group" aria-label="${tt("Aquários liberados")}">${ts.map(t=>`<label class="cv-tk"><input type="checkbox" data-cvt="${esc(t.id)}"${F.tanks.includes(t.id)?" checked":""}>${tankThumb(t)}<span>${esc(t.name)}</span></label>`).join("")||`<span class="small muted">${tt("Nenhum aquário nesta conta.")}</span>`}</div>`; }
function cvAccess(F,scope,pfx){ const canAll=!scope;
  return `<div class="field"><label>${tt("Aquários")}</label>
    ${canAll?`<div class="seg" role="group" aria-label="${tt("Quais aquários")}">${["all","some"].map(k=>`<button type="button" data-act="cvall" data-v="${k}" aria-pressed="${(k==="all")===F.all}">${k==="all"?tt("Todos"):tt("Só alguns")}</button>`).join("")}</div>`:""}
    ${F.all&&canAll?`<span class="small muted">${pfx==="ed"?tt("Inclui os aquários que forem criados depois."):tt("Inclui também os aquários que forem criados depois.")}</span>`:cvPick(F,scope)}
    ${!canAll?`<span class="small muted">${tt("Você só pode liberar os aquários que você cuida.")}</span>`:""}</div>`; }
function vConvidar(){ const F=cvForm(), owners=cvOwners(), sc=cvScope(F.owner);
  const acct=owners.length>1?`<div class="field"><label for="cv-own">${tt("Conta")}</label><select id="cv-own" data-cvf="owner">${owners.map(o=>`<option value="${esc(o)}"${o===F.owner?" selected":""}>${o===myUid()?tt("Meus aquários"):tt("Aquários do {n}",{n:esc(ownerLabel(o))})}</option>`).join("")}</select></div>`:"";
  return `<section class="sec acct cv">
    <div class="lg-top"><a class="btn sm ghost" href="#convidados" aria-label="${tt("Voltar para Convidar aquarista")}">←</a><h2>${tt("Novo convite")}</h2></div>
    <form class="card" id="cvform" novalidate>
      ${acct}
      <div class="field"><label for="cv-mail">${tt("E-mail da pessoa")}</label><input id="cv-mail" data-cvf="email" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(F.email)}" placeholder="${tt("nome@exemplo.com")}" required></div>
      <div class="field"><label for="cv-nome">${tt("Como chamar")} <span class="muted">${tt("(opcional)")}</span></label><input id="cv-nome" data-cvf="nome" maxlength="60" autocomplete="off" value="${esc(F.nome)}" placeholder="${tt("Ex.: Marina")}"></div>
      <div class="field"><label for="cv-meu">${tt("Meu nome no convite")}</label><input id="cv-meu" data-cvf="meu" maxlength="60" autocomplete="given-name" value="${esc(F.meu)}" placeholder="${tt("Ex.: Álvaro")}"><span class="hint">${tt("Aparece no e-mail: “{n} convidou você…”.",{n:esc(cvFirst(F.meu)||tt("Seu nome"))})}</span></div>
      ${cvAccess(F,sc,"new")}
      <div class="cv-can"><b>${tt("O que essa pessoa vai poder fazer")}</b>
        <ul><li>${tt("Ver e editar habitantes, testes, alvos e parâmetros")}</li><li>${tt("Receber os lembretes no celular")}</li><li>${tt("Criar links e convidar outras pessoas para estes aquários")}</li></ul>
        <b class="cv-not">${tt("O que essa pessoa não pode fazer")}</b>
        <ul><li>${sc===null&&F.owner===myUid()?tt("Excluir um aquário inteiro (isso só você faz)"):tt("Excluir um aquário inteiro (isso só o dono faz)")}</li></ul></div>
      <div class="row"><button type="submit" class="btn primary" data-act="cvsend"${F.busy?" disabled":""}>${F.busy?tt("Enviando…"):tt("Enviar convite")}</button></div>
      <span class="small muted">${tt("A pessoa recebe um e-mail para criar a conta. O link vale por 24 horas, e você pode reenviar depois. Quem já tem conta no Tank You vê o convite ao abrir o app.")}</span>
    </form>
  </section>`; }
function vConvidado(){ const r=cvList().find(x=>x.id===S.cvId);
  const head=t=>`<div class="lg-top"><a class="btn sm ghost" href="#convidados" aria-label="${tt("Voltar para Convidar aquarista")}">←</a><h2>${t}</h2></div>`;
  if(!r){ if(!S.cv||!S.cv.list) { if(!S.cv||!S.cv.loading) setTimeout(loadMembers,0); return `<section class="sec acct">${head(tt("Convidado"))}${tyLoader()}</section>`; }
    return `<section class="sec acct">${head(tt("Convidado"))}<div class="card"><span class="small muted">${tt("Este convite não existe mais.")}</span></div></section>`; }
  if(!cvCanManage(r)) return `<section class="sec acct">${head(esc(r.nome||r.email))}<div class="card"><span class="small muted">${tt("Só quem fez este convite, ou o dono dos aquários, pode mudar este acesso.")}</span></div></section>`;
  const E=S.cved&&S.cved.id===r.id?S.cved:(S.cved={id:r.id,owner:r.owner_id,all:!!r.all_tanks,tanks:(r.tank_ids||[]).slice(),busy:false});
  const sc=cvScope(r.owner_id), st=CV_ST[r.status]||["",""];
  const dirty=E.all!==!!r.all_tanks||(!E.all&&E.tanks.slice().sort().join()!==(r.tank_ids||[]).slice().sort().join());
  const fdate=d=>d?fmtDT(d):"";
  const arm=S.confirm["cvd"+r.id];
  return `<section class="sec acct cv">
    ${head(esc(r.nome||r.email))}
    <div class="card cv-who">${cvAv(r.nome||r.email)}<div><div><b>${esc(r.nome||r.email)}</b> <span class="chip ${st[1]}">${st[0]}</span></div>
      <div class="small muted">${esc(r.email)}</div>
      <div class="small muted">${[tt("Convite de {n}",{n:esc(cvName(r.invited_by))}),r.status==="enviado"&&r.sent_at?tt("e-mail enviado em {d}",{d:esc(fdate(r.sent_at))}):"",r.accepted_at?tt("aceitou em {d}",{d:esc(fdate(r.accepted_at))}):""].filter(Boolean).join(" · ")}</div></div></div>
    <div class="card"><h3>${tt("Acesso")}</h3>${cvAccess(E,sc,"ed")}
      <div class="row"><button type="button" class="btn primary" data-act="cvsave"${!dirty||E.busy?" disabled":""}>${E.busy?tt("Salvando…"):tt("Salvar acesso")}</button></div></div>
    ${r.status==="enviado"?`<div class="card"><h3>${tt("Convite ainda não aceito")}</h3><span class="small muted">${tt("O link do e-mail vale por 24 horas depois de cada envio.")}</span>
      <div class="row"><button type="button" class="btn" data-act="cvresend"${E.busy?" disabled":""}>${tt("Reenviar convite")}</button></div></div>`:""}
    ${r.status!=="enviado"?`<div class="card"><h3>${r.status==="ativo"?tt("Suspender acesso"):tt("Acesso suspenso")}</h3>
      <span class="small muted">${r.status==="ativo"?tt("A pessoa para de ver os aquários na hora e deixa de receber os lembretes. Você pode reativar depois."):tt("A pessoa não vê os aquários nem recebe lembretes. Reative para ela voltar a cuidar junto.")}</span>
      <div class="row"><button type="button" class="btn${r.status==="ativo"?" ghost":" primary"}" data-act="cvsusp"${E.busy?" disabled":""}>${r.status==="ativo"?tt("Suspender acesso"):tt("Reativar acesso")}</button></div></div>`:""}
    <div class="card"><h3>${r.status==="enviado"?tt("Cancelar convite"):tt("Remover de vez")}</h3>
      <span class="small muted">${r.status==="enviado"?tt("O link do e-mail deixa de funcionar."):tt("A pessoa sai da lista e perde o acesso. O que ela cadastrou continua nos aquários.")}</span>
      <div class="row"><button type="button" class="btn ghost danger" data-act="cvdel"${E.busy?" disabled":""}>${arm?tt("Toque de novo para confirmar"):r.status==="enviado"?tt("Cancelar convite"):tt("Remover de vez")}</button></div></div>
  </section>`; }
function cvSite(){ return location.origin+location.pathname.replace(/[^/]*$/,""); }
async function cvSend(){ const F=S.cvf; if(!F||F.busy) return;
  ["email","nome","meu"].forEach(k=>{ const i=document.querySelector(`[data-cvf="${k}"]`); if(i) F[k]=i.value; });
  const email=String(F.email||"").trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ toast(tt("Confira o e-mail da pessoa."),true); const i=$("#cv-mail"); if(i) i.focus(); return; }
  if(!F.all&&!F.tanks.length){ toast(tt("Escolha pelo menos um aquário."),true); return; }
  F.busy=true; render();
  try{ const meu=String(F.meu||"").trim(); if(meu&&meu!==myNome()){ const {error}=await S.sb.auth.updateUser({data:{nome:meu}}); if(error) throw error; }
    const {data,error}=await S.sb.functions.invoke("convidar",{body:{mode:"invite",owner:F.owner,email,nome:String(F.nome||"").trim(),all:!!F.all,tanks:F.all?[]:F.tanks,site:cvSite(),lang:LANG}});
    if(error) throw new Error(await cvErr(error)); if(data&&data.error) throw new Error(data.error);
    if(window.tyUso) tyUso.ev("convidou_aquarista");
    S.cvf=null; await loadMembers(); location.hash="#convidados";
    toast(data&&data.existing?tt("Essa pessoa já tem conta no Tank You. O convite aparece quando ela abrir o app."):tt("Convite enviado para {e}",{e:email})); }
  catch(e){ F.busy=false; render(); toast(e&&e.message?tt(e.message):errMsg(e),true); } } /* i18n: dinâmico (mensagem do servidor) */
async function cvRpc(fn,args,ev,msg){ const E=S.cved; if(E) E.busy=true; render();
  try{ const {error}=await S.sb.rpc(fn,args); if(error) throw error; if(window.tyUso&&ev) tyUso.ev(ev); await loadMembers(); if(E) E.busy=false; render(); if(msg) toast(msg); return true; }
  catch(e){ if(E) E.busy=false; render(); toast(e&&e.message?tt(e.message):errMsg(e),true); return false; } } /* i18n: dinâmico (mensagem do servidor) */
Object.assign(A,{
  cvall(el){ const T=S.view==="convidar"?S.cvf:S.cved; if(!T) return; T.all=el.dataset.v==="all"; render(); },
  cvsend(el,e){ if(e) e.preventDefault(); cvSend(); },
  async cvsave(){ const E=S.cved; if(!E||E.busy) return; if(!E.all&&!E.tanks.length){ toast(tt("Escolha pelo menos um aquário."),true); return; }
    await cvRpc("member_set",{p_id:E.id,p_all:!!E.all,p_tanks:E.all?[]:E.tanks,p_status:null},"editou_acesso",tt("Acesso salvo")); S.cved=null; render(); },
  async cvsusp(){ const r=cvList().find(x=>x.id===S.cvId); if(!r) return; const to=r.status==="ativo"?"suspenso":"ativo";
    await cvRpc("member_set",{p_id:r.id,p_all:null,p_tanks:null,p_status:to},to==="suspenso"?"suspendeu_acesso":"reativou_acesso",to==="suspenso"?tt("Acesso suspenso"):tt("Acesso reativado")); },
  async cvresend(){ const r=cvList().find(x=>x.id===S.cvId), E=S.cved; if(!r||(E&&E.busy)) return; if(E) E.busy=true; render();
    try{ const {data,error}=await S.sb.functions.invoke("convidar",{body:{mode:"resend",id:r.id,site:cvSite(),lang:LANG}}); if(error) throw new Error(await cvErr(error)); if(data&&data.error) throw new Error(data.error);
      if(window.tyUso) tyUso.ev("reenviou_convite"); await loadMembers(); toast(data&&data.existing?tt("Essa pessoa já tem conta no Tank You. O convite aparece quando ela abrir o app."):tt("Convite reenviado")); }
    catch(e){ toast(e&&e.message?tt(e.message):errMsg(e),true); } /* i18n: dinâmico (mensagem do servidor) */
    if(E) E.busy=false; render(); },
  async cvdel(){ const r=cvList().find(x=>x.id===S.cvId); if(!r) return; if(!armConfirm("cvd"+r.id)){ render(); setTimeout(()=>{ if(S.view==="convidado") render(); },4100); return; }
    S.confirm["cvd"+r.id]=false; const was=r.status;
    if(await cvRpc("member_remove",{p_id:r.id},"removeu_acesso",was==="enviado"?tt("Convite cancelado"):tt("Acesso removido"))){ S.cved=null; location.hash="#convidados"; } },
  async cvleave(el){ const id=el.dataset.id, r=cvList().find(x=>x.id===id); if(!r) return; if(!armConfirm("cvl"+id)){ render(); setTimeout(()=>{ if(S.view==="convidados") render(); },4100); return; }
    S.confirm["cvl"+id]=false;
    try{ const {error}=await S.sb.rpc("member_remove",{p_id:id}); if(error) throw error; if(window.tyUso) tyUso.ev("saiu_de_aquario");
      await loadMembers(); await loadTanks(); if(S.db&&S.db.reload) await S.db.reload(); toast(cvFirst(r.owner_label)?tt("Você saiu dos aquários do {n}",{n:cvFirst(r.owner_label)}):tt("Você saiu dos aquários do dono")); }
    catch(e){ render(); toast(errMsg(e),true); } },
});
/* contador "N dias atrás": refaz a tela quando o dia local muda (meia-noite, ou ao voltar para o app) */
(function(){ let d=today(); const chk=()=>{ if(today()!==d){ d=today(); if(S.authReady&&S.session&&!S.recovery) safeRender(); } };
  const arm=()=>{ const n=new Date(); const nx=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,2); setTimeout(()=>{ chk(); arm(); },Math.max(1000,nx-n)); };
  arm(); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) chk(); }); window.addEventListener("focus",chk); })();
/* ---------- sino de notificações (prévia): convites, lembretes que tocaram e parâmetros fora do alvo ----------
   A lista é montada com os dados que o app já tem. Só a marca de "lida" fica guardada (tabela notice_reads, uma linha por notificação lida),
   para valer em todos os aparelhos da conta. Convite não se marca como lido: sai da lista quando a pessoa aceita ou recusa. */
const NT_DAYS=30, NT_HOUR="09:00";
function ntReadSet(){ const N=S.nt=S.nt||{}; if(!N.read){ N.read=new Set(); try{ JSON.parse(localStorage.getItem("ty-lidas-"+myUid())||"[]").forEach(k=>N.read.add(k)); }catch(_){} } return N.read; }
function ntSaveLocal(){ try{ localStorage.setItem("ty-lidas-"+myUid(),JSON.stringify([...ntReadSet()].slice(-400))); }catch(_){} }
async function ntLoad(){ if(S.ro||!S.sb||!S.session||S.session.offline) return; const N=S.nt=S.nt||{}; if(N.loading||N.loaded===myUid()) return; N.loading=true;
  try{ const {data,error}=await S.sb.from("notice_reads").select("key"); if(!error){ const r=ntReadSet(); (data||[]).forEach(x=>r.add(x.key)); N.loaded=myUid(); ntSaveLocal(); } }catch(_){}
  N.loading=false; ntSync(); }
async function ntMark(keys){ keys=keys.filter(k=>!ntReadSet().has(k)); if(!keys.length) return; keys.forEach(k=>ntReadSet().add(k)); ntSaveLocal(); ntSync();
  if(S.ro||!S.sb||!S.session||S.session.offline) return;
  try{ await S.sb.from("notice_reads").upsert(keys.map(key=>({key})),{onConflict:"user_id,key",ignoreDuplicates:true}); }catch(_){} }
function ntTankName(id){ const t=(S.tanks||[]).find(x=>x.id===id); return t?t.name:tt("Aquário"); }
/* todas as notificações de agora, das mais novas para as mais antigas */
function ntItems(){ if(S.ro||!S.session) return []; const out=[], tanks=new Set((S.tanks||[]).map(t=>t.id)), me=myMail();
  cvList().filter(r=>r.status==="enviado"&&!r.member_id&&String(r.email).toLowerCase()===me&&r.owner_id!==myUid()).forEach(r=>{
    const who=cvFirst(r.owner_label);
    out.push({key:"cv:"+r.id,k:"cv",ic:"users",at:r.sent_at||r.created_at||"",t:who?tt("{n} convidou você para cuidar junto",{n:who}):tt("Uma pessoa convidou você para cuidar junto"),s:r.all_tanks?tt("Todos os aquários"):cvTanksLabelFromInvite(r).replace(/^./,c=>c.toUpperCase()),id:r.id}); });
  const now=rmNow(), td=today();
  (S.allRems||[]).forEach(r=>{ const tk=tankOf("reminders",r.id); if(!tanks.has(tk)||r.paused||!r.next) return; const st=rmState(r);
    if(st.k!=="late"&&!(st.k==="today"&&(r.time||NT_HOUR)<=now)) return;
    out.push({key:"rm:"+r.id+":"+r.next,k:"rm",ic:"bell",at:r.next+"T"+(r.time||NT_HOUR),t:r.name||tt("Lembrete"),s:ntTankName(tk)+" · "+rmWhen(r).t+(rmIsLast(r)?" · "+tt("última vez"):""),tank:tk,bad:st.k==="late"}); });
  (S.allRems||[]).forEach(r=>{ const tk=tankOf("reminders",r.id); if(!tanks.has(tk)||!rmEnded(r)) return; const d=rmEndedOn(r); if(!d||d<rmAdd(td,-NT_DAYS)) return; const e=rmEnd(r)||{};
    out.push({key:"re:"+r.id+":"+d,k:"re",ic:"bell",at:d+"T23:00",t:tt("Terminou: {n}",{n:r.name||tt("Lembrete")}),s:ntTankName(tk)+" · "+(e.k==="count"?tt("{a} de {b} feitas",{a:tNum(rmDoneCount(r)),b:tNum(+e.n||1)}):tt("último dia {d}",{d:fmtDate(e.date||d,true)})),tank:tk}); });
  const lim=rmAdd(td,-NT_DAYS), byTank=new Map();
  (S.allTests||[]).forEach(x=>{ const tk=tankOf("tests",x.id); if(!tanks.has(tk)||!x.date||x.date<lim) return; const l=byTank.get(tk)||[]; l.push(x); byTank.set(tk,l); });
  byTank.forEach((ts,tk)=>{ const t=(S.tanks||[]).find(x=>x.id===tk); ts.sort((a,b)=>tkey(a)<tkey(b)?1:-1);
    allP(t).filter(p=>!p.hid&&p.ok).forEach(p=>{ const x=ts.find(y=>y[p.k]!=null); if(!x) return; const st=status(p,x[p.k],(x.qual||{})[p.k]); if(st!=="bad"&&st!=="warn") return;
      out.push({key:"pa:"+x.id+":"+p.k,k:"pa",ic:"drop",at:x.date+"T"+(()=>{ const m=minutes(x.time); return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0"); })(),t:st==="bad"?tt("{p} fora do alvo",{p:p.l}):tt("{p} pede atenção",{p:p.l}),
        s:ntTankName(tk)+" · "+fmtV(p,x)+(p.u?" "+p.u:"")+" · "+tt("alvo {a}",{a:p.alvo}),tank:tk,bad:st==="bad"}); }); });
  const rd=ntReadSet(); out.forEach(n=>n.read=n.k!=="cv"&&rd.has(n.key));
  return out.sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:0); }
function ntCount(){ return ntItems().filter(n=>!n.read).length; }
const NT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
function ntSync(){ const b=$("#bellbtn"), mb=$("#menubtn"); if(!b) return; b.hidden=!mb||mb.hidden; if(b.hidden){ if(S.ntOpen) ntClose(); return; }
  const N=S.nt=S.nt||{}; if(N.loaded!==myUid()&&!N.loading) setTimeout(ntLoad,0);
  const n=ntCount(), c=b.querySelector(".nt-ct"); c.hidden=!n; c.textContent=n>99?"99+":String(n); /* v1.220: acima de 99 o número para em 99+ */
  b.setAttribute("aria-label",n?(n>99?tt("Notificações: mais de 99 novas"):ttn(n,"Notificações: {n} nova","Notificações: {n} novas")):tt("Notificações"));
  try{ if(navigator.setAppBadge){ n?navigator.setAppBadge(Math.min(n,99)):navigator.clearAppBadge(); } }catch(_){}
  if(S.ntOpen) ntPaint(); }
function ntRow(n){ const cls="nt-it"+(n.read?" nt-rd":"")+(n.bad?" nt-bad":"");
  const side=n.k==="cv"?`<button class="btn sm primary" type="button" data-act="ntgo" data-key="${esc(n.key)}">${tt("Responder")}</button>`
    :n.read?"":`<button class="nt-ck" type="button" data-act="ntread" data-key="${esc(n.key)}" aria-label="${tt("Marcar como lida: {t}",{t:esc(n.t)})}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`;
  return `<li class="${cls}"><button class="nt-main" type="button" data-act="ntgo" data-key="${esc(n.key)}"><span class="nt-ic nt-${n.k}" aria-hidden="true">${n.k==="cv"?aIco("users"):n.k==="rm"?NT_SVG:rmIco("drop")}</span>
    <span class="nt-tx"><b>${esc(n.t)}</b><span class="small muted">${esc(n.s)}</span></span>${n.read?"":`<span class="nt-dot" aria-label="${tt("Nova")}"></span>`}</button>${side}</li>`; }
function ntHtml(){ const L=ntItems(), nu=L.filter(n=>!n.read), rd=L.filter(n=>n.read), canAll=nu.some(n=>n.k!=="cv");
  return `<div class="nt-hd"><h2 id="nt-title">${tt("Notificações")}</h2>${canAll?`<button class="btn sm ghost" type="button" data-act="ntall">${tt("Marcar todas como lidas")}</button>`:""}<button class="iconbtn nt-x" type="button" data-act="ntclose" aria-label="${tt("Fechar notificações")}">✕</button></div>
    ${!L.length?`<p class="nt-empty muted">${tt("Nada novo por aqui. Convites, lembretes que tocaram e parâmetros fora do alvo aparecem neste sino.")}</p>`:""}
    ${nu.length?`<ul class="nt-list">${nu.map(ntRow).join("")}</ul>`:L.length?`<p class="nt-empty muted">${tt("Você já viu tudo.")}</p>`:""}
    ${rd.length?`<p class="nt-sec small muted">${tt("Lidas")}</p><ul class="nt-list">${rd.map(ntRow).join("")}</ul>`:""}`; }
function ntPlace(){ const p=$("#ntpop"), b=$("#bellbtn"); if(!p||!b) return; const r=b.getBoundingClientRect(); const q=p.querySelector(".nt-pop"); p.style.top=""; q.style.top=Math.max(8,Math.round(r.bottom+8))+"px";
  /* v1.220: a janela nunca passa da borda esquerda; no celular ela ocupa a largura toda (12 px de cada lado) */
  const vw=document.documentElement.clientWidth||innerWidth, w=q.offsetWidth||Math.min(400,vw-24); q.style.right=Math.max(12,Math.min(Math.round(vw-r.right),Math.round(vw-w-12)))+"px"; }
function ntPaint(){ const p=$("#ntpop .nt-pop"); if(!p) return; const st=p.scrollTop, f=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.key;
  p.innerHTML=ntHtml(); p.scrollTop=st; ntPlace(); const keep=f&&p.querySelector(`[data-key="${f.replace(/["\\]/g,"\\$&")}"]`); (keep||p.querySelector(".nt-x")).focus({preventScroll:true}); }
function ntOpen(){ if(S.ntOpen) return; S.ntOpen=true; const h=document.createElement("div"); h.id="ntpop";
  h.innerHTML=`<div class="nt-bg" data-act="ntclose"></div><div class="nt-pop" role="dialog" aria-modal="false" aria-labelledby="nt-title"></div>`; document.body.appendChild(h);
  const b=$("#bellbtn"); if(b) b.setAttribute("aria-expanded","true"); ntPaint(); }
function ntClose(){ if(!S.ntOpen) return; S.ntOpen=false; const h=$("#ntpop"); if(h) h.remove(); const b=$("#bellbtn"); if(b){ b.setAttribute("aria-expanded","false"); if(!b.hidden) b.focus({preventScroll:true}); } }
document.addEventListener("keydown",e=>{ if(S.ntOpen&&e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); ntClose(); } },true);
window.addEventListener("resize",()=>{ if(S.ntOpen) ntPlace(); });
Object.assign(A,{
  ntopen(){ if(S.ntOpen){ ntClose(); return; } ntOpen(); try{ tyUso.ev("abriu_notificacoes"); }catch(_){} },
  ntclose(){ ntClose(); },
  ntread(el){ ntMark([el.dataset.key]); try{ tyUso.ev("leu_notificacao"); }catch(_){} },
  ntall(){ const ks=ntItems().filter(n=>!n.read&&n.k!=="cv").map(n=>n.key); ntMark(ks); try{ tyUso.ev("leu_todas_notificacoes"); }catch(_){} toast(ttn(ks.length,"{n} notificação marcada como lida","{n} notificações marcadas como lidas")); },
  ntgo(el){ const n=ntItems().find(x=>x.key===el.dataset.key); if(!n) return; ntClose();
    if(n.k==="cv"){ const r=cvList().find(x=>x.id===n.id); if(r) cvAsk(r); return; }
    ntMark([n.key]); try{ tyUso.ev("abriu_notificacao"); }catch(_){}
    if(n.tank&&n.tank!==S.tank) setTank(n.tank,true); applyTank();
    location.hash=(n.k==="rm"||n.k==="re")?"#lembretes/"+encodeURIComponent(n.tank):"#parametros"; scrollTo(0,0); },
});
["ntopen","ntclose","ntgo","ntread","ntall"].forEach(k=>OFF_OK.add(k));
/* ---------- v1.181: menu ☰ da conta, foto no Painel e Meus aquários ---------- */
function chromeSync(){ const nav=$("#nav"), mb=$("#menubtn"); if(mb) mb.hidden=!!(nav.hidden||S.ro||!S.session);
  try{ drawerSync(); }catch(e){} try{ heroSync(); }catch(e){} try{ ntSync(); }catch(e){} try{ rpFabSync(); }catch(e){} if(S.view==="aquarios") aqSync(); }
/* painel lateral: a rota #conta mostra a tela de baixo (S.under) e abre a Conta por cima */
function drawerSync(){ const d=$("#drawer"); if(!d) return;
  const want=S.view==="conta"&&!$("#nav").hidden&&!S.ro&&!!S.session&&!S.recovery;
  const mb=$("#menubtn"), hd=document.querySelector("header"), mn=document.querySelector("main");
  if(want){ const b=$("#drbody"), st=b.scrollTop; b.innerHTML=vConta(); b.scrollTop=st;
    if(!S.drOpen){ S.drOpen=true; clearTimeout(S.drT); d.hidden=false; const p=d.querySelector(".dr-panel"); p.style.transform=""; p.style.transition="";
      document.documentElement.classList.add("dr-open"); hd.inert=true; mn.inert=true; if(mb) mb.setAttribute("aria-expanded","true");
      requestAnimationFrame(()=>requestAnimationFrame(()=>{ d.classList.add("open"); const x=d.querySelector(".dr-x"); if(x) x.focus({preventScroll:true}); })); }
    return; }
  if(!S.drOpen) return;
  S.drOpen=false; d.classList.remove("open"); document.documentElement.classList.remove("dr-open"); hd.inert=false; mn.inert=false; if(mb) mb.setAttribute("aria-expanded","false");
  clearTimeout(S.drT); S.drT=setTimeout(()=>{ if(S.drOpen) return; d.hidden=true; const p=d.querySelector(".dr-panel"), bg=d.querySelector(".dr-bg"); p.style.transform=""; p.style.transition=""; bg.style.opacity=""; },300);
  if(mb&&!mb.hidden&&MAINV.includes(S.view)) mb.focus({preventScroll:true}); }
function drClose(){ if(!S.drOpen) return; if(history.state&&history.state.ty==="dr") history.back();
  else location.replace(location.pathname+location.search+"#"+(S.under||S.lastMain||"painel")); }
document.addEventListener("keydown",e=>{ if(!S.drOpen) return; const busy=S.modalKind||S.askOpen||S.fsOpen||document.querySelector("#modal .overlay,#askhost .overlay,#cropper .overlay,#viewer>*");
  if(busy) return;
  if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); drClose(); return; }
  if(e.key==="Tab"){ const f=[...document.querySelectorAll("#drawer .dr-panel a[href],#drawer .dr-panel button:not([disabled])")].filter(x=>x.offsetParent!==null); if(!f.length) return;
    const a=f[0], z=f[f.length-1]; if(e.shiftKey&&document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey&&document.activeElement===z){ e.preventDefault(); a.focus(); } else if(!document.activeElement.closest||!document.activeElement.closest("#drawer")){ e.preventDefault(); a.focus(); } } },true);
/* arrastar o painel para a direita fecha */
(function(){ let x0=null,y0=0,dx=0,drag=false,pid=null; const P=()=>document.querySelector("#drawer .dr-panel"), B=()=>document.querySelector("#drawer .dr-bg");
  document.addEventListener("pointerdown",e=>{ if(!S.drOpen||e.pointerType==="mouse"||S.modalKind) return; if(!(e.target.closest&&e.target.closest("#drawer .dr-panel"))) return; if(e.target.closest(".seg")) return; x0=e.clientX; y0=e.clientY; dx=0; drag=false; pid=e.pointerId; });
  document.addEventListener("pointermove",e=>{ if(x0==null||e.pointerId!==pid) return; const ddx=e.clientX-x0, ddy=e.clientY-y0;
    if(!drag){ if(Math.abs(ddy)>10&&Math.abs(ddy)>Math.abs(ddx)){ x0=null; return; } if(ddx>12&&ddx>Math.abs(ddy)*1.3){ drag=true; P().style.transition="none"; B().style.transition="none"; } else return; }
    dx=Math.max(0,ddx); P().style.transform=`translateX(${dx}px)`; B().style.opacity=String(Math.max(0,1-dx/P().offsetWidth)); },{passive:true});
  const end=()=>{ if(x0==null) return; x0=null; if(!drag) return; drag=false; S.drSwiped=Date.now(); const p=P(), b=B(); p.style.transition=""; b.style.transition="";
    if(dx>Math.min(110,p.offsetWidth*.3)){ p.style.transform="translateX(102%)"; b.style.opacity="0"; drClose(); } else { p.style.transform=""; b.style.opacity=""; } };
  document.addEventListener("pointerup",end); document.addEventListener("pointercancel",end); })();
document.addEventListener("click",e=>{ if(S.drSwiped&&Date.now()-S.drSwiped<400){ e.preventDefault(); e.stopPropagation(); return; }
  const a=e.target.closest&&e.target.closest('a[href="#conta"]'); if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button>0) return;
  /* "←" de uma subpágina aberta pelo menu: volta no histórico em vez de empilhar outra Conta */
  if(S.subFromDr){ e.preventDefault(); e.stopPropagation(); history.back(); } },true);
Object.assign(A,{
  menuopen(){ if(S.view==="conta"){ drClose(); return; } S.tpOpen=false; const u=S.view||"painel";
    history.pushState({ty:"dr",under:u},"",location.pathname+location.search+"#conta"); route(); },
  drclose(){ drClose(); },
  aqprev(){ aqStep(-1); }, aqnext(){ aqStep(1); },
  aqgo(el){ const id=el.dataset.id; if(id!==S.tank) setTank(id,true); applyTank(); location.hash="#painel"; scrollTo(0,0); toast(tt("Aquário: {n}",{n:(curTank()||{}).name||""})); },
  aqedit(el){ openTankForm(el.dataset.id,null); },
  aqeye(el){ const h=!aqHidden(); try{ localStorage.setItem("ty-aq-hide",h?"1":"0"); }catch(_){}
    const sec=el.closest(".aq"); if(sec) sec.classList.toggle("aq-off",h); el.outerHTML=aqEyeBtn(h); const b=document.querySelector(".aq-eye"); if(b) b.focus(); },
});
["menuopen","drclose","aqprev","aqnext","aqgo","aqeye","parmore"].forEach(k=>OFF_OK.add(k));
/* foto do aquário atrás do Painel: some (sobe e esmaece) ao rolar e volta ao descer. v1.217: aparece também no link compartilhado */
function heroOn(){ const t=curTank(); const v=S.view==="conta"?S.under:S.view;
  return !!(S.session&&!S.recovery&&S.tanksLoaded&&t&&t.photo&&t.photo!==S.heroBad&&MAINV.includes(v)&&!$("#nav").hidden); }
function heroSync(){ const h=$("#hero"); if(!h) return; const on=heroOn(), root=document.documentElement;
  if(on){ const t=curTank(), img=h.querySelector("img"); if(img.dataset.hero!==t.photo){ img.dataset.hero=t.photo; img.onerror=()=>{ S.heroBad=t.photo; heroSync(); }; img.src=imgURL(t.photo); } }
  const was=!h.hidden; h.hidden=!on; root.classList.toggle("has-hero",on); if(!on) root.classList.remove("onphoto");
  heroLayout(); if(on&&!was) heroScroll(); }
function heroLayout(){ const mn=document.querySelector("main"); if(!document.documentElement.classList.contains("has-hero")){ mn.style.marginTop=""; return; }
  const hero=$("#hero"), br=document.querySelector("header .brand"); if(br) hero.style.setProperty("--hOff",Math.round(br.getBoundingClientRect().bottom+6)+"px"); hero.style.setProperty("--hEnd",Math.round(document.querySelector("header").getBoundingClientRect().bottom)+"px");
  const H=hero.offsetHeight, hh=document.querySelector("header").offsetHeight; S.heroTop=Math.max(24,Math.round(H-24-hh)); mn.style.marginTop=S.heroTop+"px"; heroScroll(); }
function heroScroll(){ const root=document.documentElement; if(!root.classList.contains("has-hero")) return; const h=$("#hero"), img=h.querySelector("img"), H=h.offsetHeight, y=Math.max(0,scrollY);
  h.style.opacity=String(Math.max(0,1-y/(H*.8)).toFixed(3));
  img.style.transform=matchMedia("(prefers-reduced-motion: reduce)").matches?"":`translate3d(0,${(-y*.4).toFixed(1)}px,0) scale(${(1+Math.min(y,H)/H*.06).toFixed(3)})`;
  const a=Math.min(1,y/Math.max(1,S.heroTop||1)); root.style.setProperty("--hdrA",a.toFixed(3)); root.classList.toggle("onphoto",a<.6); }
(function(){ let raf=0; addEventListener("scroll",()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; heroScroll(); }); },{passive:true});
  addEventListener("resize",()=>{ heroLayout(); aqArrows(); }); })();
/* Meus aquários: carrossel com a foto e os últimos parâmetros por cima */
const AQ_ORDER=["kh","ca","mg","no3","po4","sg","ph","temp","nh3","no2"];
const AQ_LAB={kh:"KH",ca:"Ca",mg:"Mg",no3:"NO₃",po4:"PO₄",sg:"Sal",ph:"pH",temp:"Temp",nh3:"NH₃",no2:"NO₂"};
function aqInfo(t){ const tests=(S.allTests||[]).filter(x=>tankOf("tests",x.id)===t.id).sort((a,b)=>tkey(a)<tkey(b)?-1:1);
  const AP=allP(t), chips=[]; AQ_ORDER.map(k=>AP.find(q=>q.k===k)).concat(AP.filter(q=>q.mine)).forEach(p=>{ if(!p||p.hid) return; const k=p.k; for(let i=tests.length-1;i>=0;i--){ const r=tests[i]; if(r[k]!=null){ chips.push({p,r,st:status(p,r[k],(r.qual||{})[k])}); break; } } });
  const lt=tests.filter(hasParams).pop()||null;
  const hab=(S.allCorals||[]).filter(c=>!c.wish&&!c.gone&&tankOf("corals",c.id)===t.id).reduce((a,c)=>a+(catOf(c).qty?qtyOf(c):1),0);
  return {chips,last:lt,hab}; }
function aqHidden(){ try{ return localStorage.getItem("ty-aq-hide")==="1"; }catch(_){ return false; } }
function aqEyeBtn(h){ const svg=h?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6 0 9.5 7 9.5 7a16.6 16.6 0 0 1-3 3.8"/><path d="M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  return `<button type="button" class="btn sm ghost aq-eye" data-act="aqeye" aria-pressed="${h?"true":"false"}" aria-label="${h?tt("Mostrar parâmetros nas fotos"):tt("Esconder parâmetros das fotos")}" title="${h?tt("Mostrar parâmetros"):tt("Esconder parâmetros")}">${svg}</button>`; }
function vAquarios(){ const ts=S.tanks||[], off=!!S.off, hid=aqHidden();
  const arr=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const cards=ts.map(t=>{ const I=aqInfo(t), sel=t.id===S.tank;
    const chips=I.chips.map(({p,r,st})=>`<span class="aq-chip ${st}" title="${esc(p.l)}: ${p.ok?tt("{s} (alvo {a})",{s:SLAB[st],a:esc(p.alvo)}):tt("sem alvo")}"><span class="l">${esc(AQ_LAB[p.k]||p.s||p.l)}</span><b>${esc(fmtV(p,r))}${p.k==="temp"?"°":""}</b><span class="sr"> ${SLAB[st]}</span></span>`).join("");
    const meta=[volTxt(t.liters,0),ttn(I.hab,"{n} habitante","{n} habitantes")].filter(Boolean).join(" · ");
    const when=I.last?tt("Último teste {d}",{d:fmtDate(I.last.date)})+(agoTxt(I.last.date)?" · "+agoTxt(I.last.date):""):tt("Nenhum teste ainda");
    return `<article class="card aq-card${sel?" sel":""}" aria-label="${esc(t.name)}">
      <div class="aq-ph"><span class="aq-emo" aria-hidden="true">${esc(t.emoji||"🐠")}</span>${t.photo?`<img src="${esc(imgURL(t.photo))}" alt="${tt("Foto do aquário {n}",{n:esc(t.name)})}" loading="lazy" decoding="async" onerror="this.remove()">`:""}
        <div class="aq-chips">${chips||`<span class="aq-chip none"><span class="l">${tt("Sem parâmetros registrados")}</span></span>`}</div>
        <div class="aq-cap"><b>${esc(t.name)}</b>${meta?`<span>${esc(meta)}</span>`:""}${tankShared(t.id)?`<span class="aq-own">${tt("Do {n}",{n:esc(ownerLabel(tankOwner(t.id)))})}</span>`:""}</div></div>
      <div class="aq-foot"><span class="when">${esc(when)}</span>
        ${off?"":`<button type="button" class="btn sm ghost" data-act="aqedit" data-id="${esc(t.id)}" aria-label="${tt("Editar {n}",{n:esc(t.name)})}">${tt("Editar")}</button>`}
        <button type="button" class="btn sm primary" data-act="aqgo" data-id="${esc(t.id)}">${sel?tt("Abrir Painel"):tt("Ver Painel")}</button></div></article>`; }).join("");
  const add=off?"":`<button type="button" class="aq-new" data-act="tpnew"><span class="pl" aria-hidden="true">+</span>${tt("Novo aquário")}</button>`;
  return `<section class="sec aq${hid?" aq-off":""}">
    <div class="aq-head"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Meus aquários")}</h2>${ts.length?aqEyeBtn(hid):""}${ts.length>1&&!off?`<button type="button" class="btn sm ghost" data-act="tpedit">${tt("Mudar a ordem")}</button>`:""}</div>
    ${ts.length?`<div class="aq-leg" aria-hidden="true"><span class="ok">${tt("No alvo")}</span><span class="warn">${tt("Atenção")}</span><span class="bad">${tt("Fora do alvo")}</span><span>${tt("Último valor de cada parâmetro")}</span></div>`:""}
    <div class="aq-wrap"><button type="button" class="aq-arr p" data-act="aqprev" aria-label="${tt("Aquário anterior")}">${arr("M15 6l-6 6 6 6")}</button>
      <div class="aq-track" tabindex="0" aria-label="${tt("Aquários, passe para o lado")}">${cards}${add}</div>
      <button type="button" class="aq-arr n" data-act="aqnext" aria-label="${tt("Próximo aquário")}">${arr("M9 6l6 6-6 6")}</button></div>
    ${ts.length>1?`<div class="aq-dots" aria-hidden="true">${ts.map(()=>"<i></i>").join("")}</div>`:""}
  </section>`; }
function aqSync(){ const tr=document.querySelector(".aq-track"); if(!tr) return;
  if(S.aqX!=null) tr.scrollLeft=S.aqX; else { const c=tr.querySelector(".aq-card.sel"); if(c) tr.scrollLeft=c.offsetLeft-parseFloat(getComputedStyle(tr).paddingLeft||0); S.aqX=tr.scrollLeft; }
  if(!tr.dataset.on){ tr.dataset.on="1"; let raf=0; tr.addEventListener("scroll",()=>{ S.aqX=tr.scrollLeft; if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; aqArrows(); }); },{passive:true}); }
  aqArrows(); }
function aqCards(){ return [...document.querySelectorAll(".aq-track>.aq-card,.aq-track>.aq-new")]; }
function aqIndex(){ const tr=document.querySelector(".aq-track"); if(!tr) return 0; const cs=aqCards(), x=tr.scrollLeft+parseFloat(getComputedStyle(tr).paddingLeft||0);
  let best=0,bd=1e9; cs.forEach((c,i)=>{ const d=Math.abs(c.offsetLeft-x); if(d<bd){ bd=d; best=i; } }); return best; }
function aqArrows(){ const tr=document.querySelector(".aq-track"); if(!tr) return; const max=tr.scrollWidth-tr.clientWidth-2;
  const p=document.querySelector(".aq-arr.p"), n=document.querySelector(".aq-arr.n"); if(p) p.disabled=tr.scrollLeft<=2; if(n) n.disabled=tr.scrollLeft>=max;
  const i=aqIndex(), dots=document.querySelectorAll(".aq-dots i"); const k=tr.scrollLeft>=max?dots.length-1:Math.min(i,dots.length-1); dots.forEach((d,j)=>d.classList.toggle("on",j===k)); }
function aqStep(dir){ const tr=document.querySelector(".aq-track"); if(!tr) return; const cs=aqCards(); const i=Math.max(0,Math.min(cs.length-1,aqIndex()+dir));
  const left=cs[i].offsetLeft-parseFloat(getComputedStyle(tr).paddingLeft||0);
  tr.scrollTo({left,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); }

/* v1.230: botão flutuante de reportar problema (canto de baixo à direita). Some com teclado aberto, em formulários, na Conta e se a pessoa desligar
   (Conta → Preferências, vale para este aparelho). O formulário e a página #reportes ficam em js/reportar.js, carregado só no primeiro toque. */
function rpFabOn(){ try{ return localStorage.getItem("ty-rp-fab")!=="0"; }catch(e){ return true; } }
function rpFabRow(){ const on=rpFabOn(); return `<button type="button" class="ac-r" data-act="rpfab" role="switch" aria-checked="${on}"><span class="ac-ic t-purple">${aIco("flag")}</span><span class="ac-tx"><span class="ac-t">${tt("Botão de reportar")}</span><span class="ac-s">${tt("Botão flutuante em todas as telas. Desligado, fica em Ajuda e sobre.")}</span></span><span class="ac-sw${on?" on":""}" aria-hidden="true"></span></button>`; }
function rpFabSync(){ let b=document.getElementById("rpfab"); const nav=$("#nav");
  const mk=S.modalKind, want=!!S.session&&!S.ro&&!S.recovery&&nav&&!nav.hidden&&rpFabOn()&&!S.rp&&!["conta","reportes"].includes(S.view)&&!(S.view==="importar"&&S.imp&&S.imp.step==="previa")&&(!mk||["resumo","lib","praga"].includes(mk))&&!S.askOpen;
  if(!want){ if(b) b.hidden=true; return; }
  if(!b){ b=document.createElement("button"); b.id="rpfab"; b.type="button"; b.className="rpfab"; b.dataset.act="rpopen";
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>'; document.body.appendChild(b); }
  b.setAttribute("aria-label",tt("Reportar um problema")); b.title=tt("Reportar um problema"); b.hidden=false; }
document.addEventListener("focusin",e=>{ const t=e.target; if(t&&t.matches&&t.matches("input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]),textarea,select,[contenteditable]")) document.body.classList.add("rp-kb"); });
document.addEventListener("focusout",()=>{ setTimeout(()=>{ const a=document.activeElement; if(!(a&&a.matches&&a.matches("input,textarea,select,[contenteditable]"))) document.body.classList.remove("rp-kb"); },80); });
A.rpfab=()=>{ const on=!rpFabOn(); try{ localStorage.setItem("ty-rp-fab",on?"1":"0"); }catch(e){} if(window.tyUso) tyUso.ev(on?"ligou_botao_reportar":"desligou_botao_reportar"); render(); };
