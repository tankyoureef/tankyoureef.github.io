"use strict";
/* v1.230: Reportar um problema. Parte carregada só quando usada (OD_FILES.reportar em nucleo.js).
   O formulário abre por cima de qualquer tela (botão flutuante ou Conta → Ajuda e sobre) e já leva junto onde a pessoa estava:
   tela, ficha aberta (habitante, espécie da biblioteca, praga, teste, lembrete, aquário), aquário, versão, idioma e aparelho.
   Banco: tabela reports + bucket privado reports (supabase/reportes.sql). Cada pessoa só vê os seus; o admin (is_owner) vê todos em #reportes. */
const RP_MAX=2000, RP_MIN=5;
const RP_KINDS=["bug","info","ideia"];
function rpKindLabel(k){ return k==="opiniao"?tt("Opinião do beta"):k==="info"?tt("Informação errada"):k==="ideia"?tt("Sugestão"):tt("Algo não funciona"); }
function rpScrName(v){ const m={beta:tt("Beta"),painel:tt("Painel"),parametros:tt("Parâmetros"),habitantes:tt("Habitantes"),wishlist:tt("Wishlist"),conta:tt("Conta"),biblioteca:tt("Biblioteca de animais"),comparar:tt("Comparar espécies"),
  lembretes:tt("Lembretes"),aquarios:tt("Aquários"),compartilhar:tt("Compartilhamentos"),log:tt("Histórico de alterações"),lixeira:tt("Lixeira de fotos"),ex:tt("Ex-habitantes"),backup:tt("Backup"),
  sobre:tt("Sobre e créditos"),idioma:tt("Idioma"),privacidade:tt("Privacidade"),estatisticas:tt("Estatísticas de uso"),uso:tt("Uso do app"),convidados:tt("Convidar aquarista"),convidar:tt("Novo convite"),
  convidado:tt("Convidar aquarista"),reportes:tt("Reportes")}; return m[v]||String(v||"—"); }
function rpItemLabel(t){ return t==="habitante"?tt("Habitante"):t==="biblioteca"?tt("Espécie da biblioteca"):t==="praga"?tt("Praga"):t==="teste"?tt("Teste"):t==="lembrete"?tt("Lembrete"):t==="aquario"?tt("Aquário"):tt("Item"); }
/* o que estava aberto na hora do toque */
function rpGrab(){ const k=S.modalKind, view=S.view==="conta"?(S.under||"conta"):S.view; let item=null;
  try{
    if(k==="resumo"||k==="coral"){ const id=k==="resumo"?S.rsId:(S.draft&&S.draft.id); const c=(S.allCorals||[]).find(x=>x.id===id)||(k==="coral"?S.draft:null);
      if(id) item={t:"habitante",id,n:(c&&c.name)||"",sp:(c&&c.species)||""}; }
    else if(k==="lib"&&S.libKey){ const it=typeof libGet==="function"?libGet(S.libKey):null; item={t:"biblioteca",id:S.libKey,n:(it&&it.name)||""}; }
    else if(k==="praga"&&S.prgId){ const p=typeof PRAGAS!=="undefined"?PRAGAS.find(x=>x.id===S.prgId):null; item={t:"praga",id:S.prgId,n:(p&&p.n)||""}; }
    else if(k==="test"&&S.editTest&&S.editTest.id) item={t:"teste",id:S.editTest.id,n:(S.editTest.date||"")};
    else if(k==="rem"&&S.rm&&S.rm.id) item={t:"lembrete",id:S.rm.id,n:S.rm.name||""};
    else if(k==="tank"||k==="tanks"){ const t=curTank(); if(t) item={t:"aquario",id:t.id,n:t.name||""}; }
  }catch(e){}
  const t=curTank(); const c=(window.tyUso&&tyUso.ctx)?tyUso.ctx():{v:APP_VERSION};
  return {screen:view||"painel",modal:k||null,item,tank:t?{id:t.id,n:t.name||""}:null,ctx:Object.assign(c,{v:APP_VERSION,lang:LANG,w:innerWidth,h:innerHeight})}; }
function rpCtxLine(r){ const c=r.ctx||{}, bits=[tt("Tela: {t}",{t:rpScrName(r.screen)})];
  if(r.item) bits.push(rpItemLabel(r.item.t)+(r.item.n?": "+r.item.n:""));
  else if(r.tank&&r.tank.n) bits.push(tt("Aquário")+": "+r.tank.n);
  bits.push(c.v||""); if(c.lang&&LANGS[c.lang]) bits.push(LANGS[c.lang].nome);
  const dev=[{android:"Android",iphone:"iPhone",ipad:"iPad",computador:tt("Computador")}[c.plat],c.model,{chrome:"Chrome",safari:"Safari",samsung:"Samsung Internet",firefox:"Firefox",edge:"Edge",opera:"Opera"}[c.br]].filter(Boolean).join(" · ");
  if(dev) bits.push(dev); return bits.filter(Boolean).join(" · "); }

/* ---------- formulário ---------- */
function rpHost(){ let h=document.getElementById("rphost"); if(!h){ h=document.createElement("div"); h.id="rphost"; document.body.appendChild(h); } return h; }
function rpOpen(){ const g=rpGrab(); S.rp={kind:g.item&&(g.item.t==="habitante"||g.item.t==="biblioteca"||g.item.t==="praga")?"info":"bug",text:"",photo:null,busy:false,err:"",g};
  rpDraw(); document.body.classList.add("rp-on"); rpFabSync(); setTimeout(()=>{ const t=document.getElementById("rptext"); if(t&&!matchMedia("(pointer:coarse)").matches) t.focus(); },60); }
function rpClose(){ if(S.rp&&S.rp.photo&&S.rp.photo.url) URL.revokeObjectURL(S.rp.photo.url); S.rp=null; const h=document.getElementById("rphost"); if(h) h.innerHTML=""; document.body.classList.remove("rp-on"); rpFabSync(); }
function rpDraw(){ const R=S.rp; if(!R) return; const h=rpHost();
  const ph={bug:tt("O que aconteceu? O que você esperava que acontecesse?"),info:tt("O que está errado e qual seria a informação certa?"),ideia:tt("O que você gostaria que o app fizesse?")}[R.kind];
  const n=R.text.trim().length;
  h.innerHTML=`<div class="overlay ask-ov sheet-ov rp-ov"><div class="modal narrow sheet rp" role="dialog" aria-modal="true" aria-labelledby="rph">
    <div class="mhead"><h2 id="rph">${tt("Reportar um problema")}</h2><button class="btn" type="button" data-act="rpclose">${tt("Cancelar")}</button></div>
    <div class="mbody rp-body">
      <div class="rp-kinds" role="radiogroup" aria-label="${tt("Tipo de reporte")}">${RP_KINDS.map(k=>`<button type="button" role="radio" class="rp-k" data-act="rpkind" data-k="${k}" aria-checked="${R.kind===k}">${rpI(k)}<span>${rpKindLabel(k)}</span></button>`).join("")}</div>
      <div class="field"><label for="rptext">${tt("Conte o que houve")}</label>
        <textarea id="rptext" rows="5" maxlength="${RP_MAX}" placeholder="${esc(ph)}">${esc(R.text)}</textarea>
        <span class="small muted rp-count" aria-live="polite">${tt("{n} de {m}",{n:tNum(n),m:tNum(RP_MAX)})}</span></div>
      <div class="rp-foto">${R.photo?`<div class="rp-thumb"><img src="${esc(R.photo.url)}" alt="${tt("Imagem anexada")}"><button type="button" class="btn sm" data-act="rpfotox">${tt("Tirar imagem")}</button></div>`
        :`<label class="btn rp-add">${rpI("img")}<span>${tt("Anexar print ou foto (opcional)")}</span><input type="file" accept="image/*" id="rpfile" hidden></label>`}</div>
      <div class="rp-ctx small"><b>${tt("Vai junto, para eu achar o problema:")}</b> ${esc(rpCtxLine(R.g))}</div>
      ${R.err?`<p class="small rp-err" role="alert">${esc(R.err)}</p>`:""}
      <button class="btn primary rp-send" type="button" data-act="rpsend"${R.busy||n<RP_MIN?" disabled":""}>${R.busy?tt("Enviando…"):tt("Enviar reporte")}</button>
    </div></div></div>`;
  const ta=h.querySelector("#rptext"); ta.addEventListener("input",()=>{ R.text=ta.value; const c=h.querySelector(".rp-count"), b=h.querySelector(".rp-send"), m=ta.value.trim().length;
    c.textContent=tt("{n} de {m}",{n:tNum(m),m:tNum(RP_MAX)}); if(!R.busy) b.disabled=m<RP_MIN; });
  const f=h.querySelector("#rpfile"); if(f) f.addEventListener("change",()=>{ const file=f.files&&f.files[0]; if(file) rpPhoto(file); }); }
function rpI(k){ const p={bug:'<path d="M8 8a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0z"/><path d="M12 10v8M4 12h4M16 12h4M5 6l3 2M19 6l-3 2M5 19l3-2M19 19l-3-2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/>',ideia:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  img:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'}[k]||"";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`; }
/* print reduzido no aparelho antes de subir (lado maior até 1600 px, JPEG) */
function rpPhoto(file){ const R=S.rp; if(!R) return; if(!/^image\//.test(file.type||"")){ R.err=tt("Escolha uma imagem."); rpDraw(); return; }
  const url=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ const sc=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)), cv=document.createElement("canvas");
    cv.width=Math.round(im.naturalWidth*sc); cv.height=Math.round(im.naturalHeight*sc); cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height); URL.revokeObjectURL(url);
    cv.toBlob(b=>{ if(!S.rp) return; if(!b){ R.err=tt("Não consegui ler esta imagem."); rpDraw(); return; } R.photo={blob:b,url:URL.createObjectURL(b)}; R.err=""; rpDraw(); },"image/jpeg",.82); };
  im.onerror=()=>{ URL.revokeObjectURL(url); R.err=tt("Não consegui ler esta imagem."); rpDraw(); }; im.src=url; }
async function rpSend(){ const R=S.rp; if(!R||R.busy) return; const text=R.text.trim(); if(text.length<RP_MIN) return;
  if(S.off||navigator.onLine===false){ R.err=tt("Sem conexão: o reporte precisa de internet para ser enviado. O texto continua aqui."); rpDraw(); return; }
  R.busy=true; R.err=""; rpDraw();
  const id=(crypto.randomUUID?crypto.randomUUID():"r"+Date.now()+Math.random().toString(16).slice(2)), uid=myUid(); let photo=null;
  try{
    if(R.photo){ photo=uid+"/"+id+".jpg"; const {error}=await S.sb.storage.from("reports").upload(photo,R.photo.blob,{contentType:"image/jpeg",upsert:false}); if(error) throw error; }
    const g=R.g; const {error}=await S.sb.from("reports").insert({id,kind:R.kind,text:text.slice(0,RP_MAX),screen:g.screen,modal:g.modal,item:g.item,tank:g.tank,ctx:g.ctx,photo}); if(error) throw error;
    if(window.tyUso) tyUso.ev("reportou_problema",R.kind+(photo?"_print":""));
    rpClose(); toast(tt("Obrigado! Seu reporte chegou."));
  }catch(e){ if(photo) S.sb.storage.from("reports").remove([photo]).catch(()=>{}); if(!S.rp) return; R.busy=false; R.err=tt("Não deu para enviar agora: {e}",{e:(e&&e.message)||e}); rpDraw(); } }

/* ---------- #reportes: só o admin ---------- */
function rpaLoad(force){ const P=S.rpa||(S.rpa={list:null,busy:false,err:"",flt:"novo",urls:{}}); if(P.busy||(P.list&&!force)) return; P.busy=true; P.err="";
  S.sb.from("reports").select("*").order("created_at",{ascending:false}).limit(300).then(async({data,error})=>{ P.busy=false;
    if(error){ P.err=error.message||String(error); render(); return; } P.list=data||[];
    const ps=P.list.filter(r=>r.photo&&!P.urls[r.photo]).map(r=>r.photo);
    if(ps.length){ try{ const {data:u}=await S.sb.storage.from("reports").createSignedUrls(ps,3600); (u||[]).forEach(x=>{ if(x&&x.signedUrl) P.urls[x.path]=x.signedUrl; }); }catch(e){} }
    if(S.view==="reportes") render(); },e=>{ P.busy=false; P.err=(e&&e.message)||String(e); render(); }); }
function vReportes(){ const P=S.rpa||{}; if(!P.list&&!P.busy&&!P.err) setTimeout(()=>rpaLoad(),0);
  const top=`<div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Reportes")}</h2><button class="btn sm" type="button" data-act="rparefresh" style="margin-left:auto">${tt("Atualizar")}</button></div>`;
  if(!(window.tyUso&&tyUso.isAdmin())) return `<section class="sec acct">${top}<p class="small muted">${tt("Esta página é só para quem cuida do app.")}</p></section>`;
  if(P.err) return `<section class="sec acct">${top}<p class="small rp-err">${esc(P.err)}</p></section>`;
  if(!P.list) return `<section class="sec acct">${top}${tyLoader()}</section>`;
  const nNovo=P.list.filter(r=>r.status!=="resolvido").length, flt=P.flt||"novo";
  const list=P.list.filter(r=>flt==="todos"||(flt==="novo"?r.status!=="resolvido":r.status==="resolvido"));
  const seg=(k,l)=>`<button type="button" data-act="rpaflt" data-f="${k}" aria-pressed="${flt===k}">${l}</button>`;
  const card=r=>{ const url=r.photo&&P.urls[r.photo], done=r.status==="resolvido";
    return `<article class="card rpa${done?" done":""}"><div class="rpa-top"><span class="chip ${r.kind==="bug"?"bad":r.kind==="info"?"warn":"acc"}">${rpKindLabel(r.kind)}</span><span class="small muted">${esc(fmtDT(r.created_at))}</span></div>
      <p class="rpa-text">${esc(r.text)}</p>
      ${url?`<a class="rpa-img" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${tt("Print enviado")}" loading="lazy"></a>`:r.photo?`<span class="small muted">${tt("Print enviado (não carregou)")}</span>`:""}
      <div class="small muted rpa-ctx">${esc(rpCtxLine(r))}</div>
      <div class="small muted">${esc(r.email||"")}${r.item&&r.item.sp?" · <i>"+esc(r.item.sp)+"</i>":""}</div>
      <div class="row"><button class="btn sm${done?"":" primary"}" type="button" data-act="rpares" data-id="${esc(r.id)}">${done?tt("Reabrir"):tt("Marcar como resolvido")}</button>${done&&r.resolved_at?`<span class="small muted">${tt("Resolvido em {d}",{d:esc(fmtDT(r.resolved_at))})}</span>`:""}</div></article>`; };
  return `<section class="sec acct">${top}
    <div class="seg rpa-seg" role="group" aria-label="${tt("Filtrar reportes")}">${seg("novo",tt("Novos ({n})",{n:tNum(nNovo)}))}${seg("resolvido",tt("Resolvidos"))}${seg("todos",tt("Todos"))}</div>
    ${list.length?`<div class="rpa-list">${list.map(card).join("")}</div>`:`<p class="small muted">${flt==="novo"?tt("Nenhum reporte novo."):tt("Nada por aqui.")}</p>`}
  </section>`; }
async function rpaRes(el){ const P=S.rpa; if(!P||!P.list) return; const r=P.list.find(x=>x.id===el.dataset.id); if(!r) return; const done=r.status!=="resolvido";
  el.disabled=true; const patch={status:done?"resolvido":"novo",resolved_at:done?new Date().toISOString():null};
  const {error}=await S.sb.from("reports").update(patch).eq("id",r.id); if(error){ el.disabled=false; toast(tt("Não deu para salvar: {e}",{e:error.message}),true); return; }
  Object.assign(r,patch); if(window.tyUso) tyUso.ev(done?"resolveu_reporte":"reabriu_reporte"); render(); toast(done?tt("Marcado como resolvido"):tt("Reaberto")); }
Object.assign(A,{
  rpopen(){ rpOpen(); }, rpclose(){ rpClose(); },
  rpkind(el){ if(!S.rp) return; S.rp.kind=el.dataset.k; const t=document.getElementById("rptext"); if(t) S.rp.text=t.value; rpDraw(); },
  rpfotox(){ if(!S.rp) return; if(S.rp.photo) URL.revokeObjectURL(S.rp.photo.url); S.rp.photo=null; const t=document.getElementById("rptext"); if(t) S.rp.text=t.value; rpDraw(); },
  rpsend(){ const t=document.getElementById("rptext"); if(t&&S.rp) S.rp.text=t.value; rpSend(); },
  rpaflt(el){ S.rpa.flt=el.dataset.f; render(); }, rparefresh(){ rpaLoad(true); render(); }, rpares(el){ rpaRes(el); }
});
document.addEventListener("click",e=>{ if(S.rp&&!S.rp.busy&&e.target.classList&&e.target.classList.contains("rp-ov")&&!S.rp.text.trim()&&!S.rp.photo) rpClose(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&S.rp&&!S.rp.busy){ e.stopPropagation(); rpClose(); } },true);
