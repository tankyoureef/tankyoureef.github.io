"use strict";
/* ---------- routing ---------- */
function safeRender(){ try{ render(); }catch(e){ fail(tt("Esta tela não abriu direito. Toque em Tentar de novo. Detalhe: {e}",{e:(e&&e.message||e)})); } }
function tryPendingOpen(){ const id=S.pendingOpen; if(!id||!S.allCorals||!S.allCorals.length) return; const c=S.allCorals.find(x=>x.id===id); if(!c) return; S.pendingOpen=null;
  const t=tankOf("corals",id); if(t&&t!==S.tank) setTank(t,true); applyTank(); if(c.wish&&S.view!=="wishlist"){ history.replaceState(null,"","#wishlist"); S.view="wishlist"; } render(); openResumo(id); }
function route(){ let h=location.hash.replace("#","");
  if(h.startsWith("lembretes/")){ const t=decodeURIComponent(h.slice(10)); history.replaceState(null,"",location.pathname+location.search+"#lembretes"); h="lembretes"; /* v1.188: aviso do celular abre no aquário do lembrete */
    if(t&&!S.ro&&t!==S.tank){ if(S.tanks.some(x=>x.id===t)){ setTank(t,true); applyTank(); } else if(!S.tanksLoaded){ S.tank=t; try{ localStorage.setItem("ty-tank",t); }catch(e){} } } } if(h.startsWith("h/")){ S.pendingOpen=decodeURIComponent(h.slice(2)); history.replaceState(null,"","#habitantes"); h="habitantes"; setTimeout(tryPendingOpen,0); }
  if(h.startsWith("convidado/")){ S.cvId=decodeURIComponent(h.slice(10)); if(S.cved&&S.cved.id!==S.cvId) S.cved=null; h="convidado"; }
  if(h==="vitrine"){ history.replaceState(null,"","#wishlist"); h="wishlist"; }
  if(h==="corais"||h==="animais"){ history.replaceState(null,"","#habitantes"); h="habitantes"; } let nv=["painel","parametros","habitantes","wishlist","conta","log","ex","lixeira","compartilhar","backup","sobre","privacidade","estatisticas","biblioteca","lembretes","aquarios","uso","convidados","convidar","convidado","idioma","reportes","politica","termos","excluir","importar","email","senha","comparar"].includes(h)?h:"painel"; if(S.off&&(nv==="email"||nv==="senha"||nv==="excluir"||nv==="importar"||nv==="log"||nv==="lixeira"||nv==="compartilhar"||nv==="convidados"||nv==="convidar"||nv==="convidado")){ nv="conta"; history.replaceState(null,"",location.pathname+location.search+"#conta"); }
  if(S.ro&&!roView(nv)){ nv=roFirst(); if(S.share) history.replaceState(null,"",location.pathname+location.search+"#"+nv); }
  if(nv==="log"&&S.view!=="log"&&S.log) S.log.loaded=false; if(nv==="lixeira"&&S.view!=="lixeira"&&S.trash) S.trash.loaded=false; if(nv==="compartilhar"&&S.view!=="compartilhar") loadShares(); if(nv==="convidados"&&S.view!=="convidados"&&S.cv&&!S.cv.loading) loadMembers(); if(nv==="convidar"&&S.view!=="convidar") S.cvf=null; if(nv==="biblioteca"&&S.view!=="biblioteca") S.libFrom=S.routed?S.view:"conta"; if(nv==="comparar"&&S.view!=="comparar") S.cmpFrom=S.routed&&S.view!=="conta"?S.view:"biblioteca"; S.routed=true;
  /* v1.232: importar planilha lembra de onde veio (volta para lá e escolhe Habitantes ou Wishlist como lista padrão) */
  if(nv==="importar"&&S.view!=="importar"){ S.impFrom=S.view; S.impList=S.view==="wishlist"?"wish":"hab"; S.impTank=S.tank; S.impErr=""; if(S.imp&&S.imp.step==="feito") S.imp=null; }
  /* v1.181: o que fica atrás do menu, e se a subpágina veio do menu (o "←" volta no histórico) */
  const pv=S.view;
  if(nv==="conta"){ const st=history.state; S.under=(st&&st.ty==="dr"&&st.under&&st.under!=="conta")?st.under:(pv&&pv!=="conta"&&MAINV.includes(pv)?pv:(S.lastMain||"painel")); }
  else { if(MAINV.includes(nv)) S.lastMain=nv; S.subFromDr=(pv==="conta"&&!MAINV.includes(nv))?true:(nv===pv?!!S.subFromDr:false); if(nv!=="aquarios") S.aqX=null; }
  S.view=nv; if(window.tyUso&&!S.ro) tyUso.view(nv); safeRender(); if(pv==="conta"&&nv!=="conta"&&nv!==S.under) scrollTo(0,0); }
window.addEventListener("hashchange", route);
route();

/* ---------- data (Supabase) ---------- */
/* ficha salva em outro aparelho depois de aberta: pergunta antes de gravar por cima */
function askConflict(gone){ return new Promise(res=>{ const host=document.createElement("div"); document.body.appendChild(host);
  const title=gone?tt("Esta ficha foi excluída em outro aparelho"):tt("Esta ficha mudou em outro aparelho");
  const body=gone?tt("Ela foi excluída depois que você abriu aqui. Se salvar, ela volta com as suas alterações."):tt("Ela foi salva em outro aparelho depois que você abriu aqui. Se você salvar, as alterações feitas lá se perdem.");
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" style="z-index:120" data-cf="bg"><div class="modal narrow sheet" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhead"><h2>${esc(title)}</h2></div><div class="mbody"><p class="small muted">${esc(body)}</p><div class="toolbar" style="flex-wrap:wrap"><button class="btn primary" type="button" data-cf="fresh">${gone?tt("Não salvar"):tt("Ver a versão nova")}</button><button class="btn ghost" type="button" data-cf="keep">${gone?tt("Salvar mesmo assim"):tt("Salvar a minha")}</button></div></div></div></div>`;
  host.addEventListener("click",e=>{ const a=e.target.closest("[data-cf]"); if(!a) return; if(a.dataset.cf==="bg"&&e.target!==a) return; e.stopPropagation(); host.remove(); res(a.dataset.cf==="keep"?"keep":"fresh"); }); }); }
/* estatísticas de uso (uso.js): registro novo vira um evento, sem nada do conteúdo */
function usoNew(col,d){ if(col==="tests"){ if(!(d&&d.icp)) tyUso.ev("lancou_teste"); }
  else if(col==="corals") tyUso.ev(d&&d.wish?"adicionou_wishlist":"adicionou_habitante",S.view==="comparar"?"comparar":S.view==="biblioteca"||S.modalKind==="lib"?"biblioteca":"manual");
  else if(col==="reminders") tyUso.ev("criou_lembrete",S.modalKind==="rmprontos"?"pronto":"zero");
  else tyUso.ev("novo_registro",col); /* coleção nova: conta sozinha, sem precisar de código novo */ }
function askLeave(n){ return new Promise(res=>{ const host=document.createElement("div"); document.body.appendChild(host);
  const title=ttn(n,"Você tem {n} teste esperando internet","Você tem {n} testes esperando internet");
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" style="z-index:120" data-cf="bg"><div class="modal narrow sheet" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhead"><h2>${esc(title)}</h2></div><div class="mbody"><p class="small muted">${n===1?tt("Ele ainda não subiu. Se você sair da conta agora, ele se perde."):tt("Eles ainda não subiram. Se você sair da conta agora, eles se perdem.")}</p><div class="toolbar" style="flex-wrap:wrap"><button class="btn primary" type="button" data-cf="stay">${tt("Ficar")}</button><button class="btn ghost danger" type="button" data-cf="go">${tt("Sair mesmo assim")}</button></div></div></div></div>`;
  host.addEventListener("click",e=>{ const a=e.target.closest("[data-cf]"); if(!a) return; if(a.dataset.cf==="bg"&&e.target!==a) return; e.stopPropagation(); host.remove(); res(a.dataset.cf==="go"); }); }); }
function makeDB(sb){
  const L={tests:[],corals:[],reminders:[]}, C={tests:new Map(),corals:new Map(),reminders:new Map()}, T={tests:new Map(),corals:new Map(),reminders:new Map()}, U={tests:new Map(),corals:new Map(),reminders:new Map()};
  const emit=col=>{ S.rowTank[col]=T[col]; const docs=[...C[col].entries()].map(([id,d])=>({id,exists:true,data:()=>d})); L[col].forEach(f=>f({docs,metadata:{fromCache:false}})); };
  async function load(col){ if(S.session&&S.session.offline) throw new Error(tt("Sem conexão.")); const {data,error}=await sb.from(col).select("id,data,tank_id,updated_at"); if(error) throw error; C[col]=new Map(data.map(r=>[r.id,r.data])); T[col]=new Map(data.map(r=>[r.id,r.tank_id])); U[col]=new Map(data.map(r=>[r.id,r.updated_at])); emit(col); }
  return {
    load, reload(){ return Promise.all(["tests","corals","reminders"].map(c=>load(c).catch(()=>{}))); },
    reset(){ ["tests","corals","reminders"].forEach(c=>{ C[c]=new Map(); T[c]=new Map(); U[c]=new Map(); emit(c); }); },
    collection(col){ return { onSnapshot(next,err){ L[col].push(next); load(col).catch(e=>err&&err(e)); return ()=>{}; } }; },
    doc(path){ const [col,id]=path.split("/"); return {
      async set(data,toTank){ if(S.off) throw new Error(tt("Sem conexão: não dá para salvar agora.")); const tank_id=toTank||T[col].get(id)||S.tank; if(!tank_id) throw new Error(tt("Selecione um aquário primeiro."));
        const known=U[col].get(id), now=new Date().toISOString(); let stamp=null;
        if(known){ /* só grava se ninguém salvou esta ficha desde que ela foi carregada aqui */
          const {data:rows,error}=await sb.from(col).update({data,tank_id,updated_at:now}).eq("id",id).eq("updated_at",known).select("updated_at"); if(error) throw error;
          if(rows&&rows.length) stamp=rows[0].updated_at;
          else { const {data:cur,error:e2}=await sb.from(col).select("updated_at").eq("id",id).maybeSingle(); if(e2) throw e2;
            if(await askConflict(!cur)!=="keep"){ await load(col).catch(()=>{});
              if(col==="corals"&&S.modalKind==="coral"&&S.draft&&S.draft.id===id){ if(S.allCorals.some(c=>c.id===id)){ await discardCoral(); renderModal(); } else closeModalNow(); }
              else if(col==="tests"&&S.editTest&&S.editTest.id===id) closeModalNow();
              const e=new Error("conflict"); e.code="conflict"; throw e; } } }
        if(!stamp){ const {data:rows,error}=await sb.from(col).upsert({id,data,tank_id,updated_at:now}).select("updated_at"); if(error) throw error; stamp=(rows&&rows[0]&&rows[0].updated_at)||now; }
        if(!known&&window.tyUso) usoNew(col,data);
        C[col].set(id,clone(data)); T[col].set(id,tank_id); U[col].set(id,stamp); emit(col); },
      async delete(){ if(S.off) throw new Error(tt("Sem conexão: não dá para apagar agora.")); const {error}=await sb.from(col).delete().eq("id",id); if(error) throw error; C[col].delete(id); T[col].delete(id); U[col].delete(id); emit(col); } }; },
    /* v1.232: importar planilha. Um único insert: ou entram todas as linhas, ou nenhuma. O app só mostra depois que o banco confirma. */
    async insertMany(col,rows){ if(S.off) throw new Error(tt("Sem conexão: não dá para salvar agora.")); const now=new Date().toISOString();
      const recs=rows.map(r=>({id:r.id,data:r.data,tank_id:r.tank,updated_at:now})); if(recs.some(r=>!r.tank_id)) throw new Error(tt("Selecione um aquário primeiro."));
      const {data,error}=await sb.from(col).insert(recs).select("id,updated_at"); if(error) throw error;
      const st=new Map((data||[]).map(r=>[r.id,r.updated_at])); recs.forEach(r=>{ C[col].set(r.id,clone(r.data)); T[col].set(r.id,r.tank_id); U[col].set(r.id,st.get(r.id)||now); }); emit(col); return recs.length; },
    /* v1.232: desfazer uma importação (apaga em partes de 100) */
    async deleteMany(col,ids){ if(S.off) throw new Error(tt("Sem conexão: não dá para apagar agora.")); let n=0;
      try{ for(let i=0;i<ids.length;i+=100){ const part=ids.slice(i,i+100); const {data,error}=await sb.from(col).delete().in("id",part).select("id"); if(error) throw error;
        (data||[]).forEach(r=>{ C[col].delete(r.id); T[col].delete(r.id); U[col].delete(r.id); n++; }); } }
      finally{ emit(col); } return n; }
  };
}
/* visitante do link: lê tudo de uma vez pela função share_view; nada é gravado */
async function loadShare(sb){
  const {data,error}=await sb.rpc("share_view",{p_token:String(RO_TOKEN||"")}); if(error) throw error;
  const R=document.documentElement.classList;
  if(!data||!data.tank){ S.roDead=true; S.share=null; S.allTests=[]; S.allCorals=[]; S.allRems=[]; S.tests=[]; S.corals=[]; S.modalKind=null; renderModal(); render(); return; }
  S.roDead=false; S.share={scope:data.scope,pages:shPagesOf({pages:data.pages,scope:data.scope}),expires:data.expires_at||null}; SH_PAGES.forEach(([k])=>R.toggle("ro-no-"+k,!S.share.pages.includes(k)));
  const tk=data.tank; S.tanks=[Object.assign({},tk.data||{},{id:tk.id,position:0})]; S.tank=tk.id; S.tanksLoaded=true;
  const T=data.tests||[], C=data.corals||[];
  S.rowTank.tests=new Map(T.map(r=>[r.id,tk.id])); S.rowTank.corals=new Map(C.map(r=>[r.id,tk.id]));
  S.allTests=T.map(r=>Object.assign({id:r.id},r.data)); S.allCorals=C.map(r=>normCoral(Object.assign({id:r.id},r.data))); PH.prime(data);
  applyTank();
}
function roDB(sb){ const no=async()=>{ throw new Error(tt("Este aquário está aberto só para ver.")); };
  return { load:()=>Promise.resolve(), reload(){ return loadShare(sb).then(()=>render()).catch(()=>{}); }, reset(){},
    collection(){ return { onSnapshot(){ return ()=>{}; } }; }, doc(){ return { set:no, delete:no }; } }; }
(async ()=>{
  if(!window.supabase){ setBanner(tt("O app não carregou. Confira a internet e toque em Tentar de novo.")); return; }
  const noLock=async(name,timeout,fn)=>await fn();
  if(S.ro){ document.documentElement.classList.add("ro"); setBanner(tt("Abrindo o aquário compartilhado…"));
    let sb; try{ sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"ty-share",lock:noLock}}); }
    catch(e){ fail(tt("O app não abriu direito. Toque em Tentar de novo. Detalhe: {e}",{e:(e&&e.message||e)})); return; }
    S.sb=sb; S.session={ro:true,user:{email:""}}; S.db=roDB(sb);
    try{ await loadShare(sb); if(window.tyUso) tyUso.init(sb,APP_VERSION,{share:true}); }catch(e){ S.authReady=true; fail(tt("Não consegui abrir o aquário compartilhado ({e}). Verifique a internet e toque em Tentar de novo.",{e:errMsg(e)})); return; }
    S.authReady=true; setBanner(""); route();
    document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible" && !S.modalKind) loadShare(sb).then(route).catch(()=>{}); });
    return; }
  /* v1.254: volta dos links de troca de e-mail (e de link vencido), com aviso no idioma do app */
  { const H=location.hash;
    if(/message=Confirmation(\+|%20)link(\+|%20)accepted/i.test(H)){ S.linkMsg=tt("Falta só um passo: abra também o link que chegou no outro e-mail para concluir a troca."); S.linkEv="troca_email_meio"; history.replaceState(null,"",location.pathname+location.search); }
    else if(/type=email_change/.test(H)){ S.linkMsg=tt("Pronto! Seu e-mail foi trocado. Use o e-mail novo para entrar."); S.linkEv="troca_email_confirmada"; }
    else if(/error_code=otp_expired|error=access_denied/.test(H)){ S.linkMsg=tt("Este link venceu ou já foi usado. Peça outro no app."); S.linkEv="link_vencido"; history.replaceState(null,"",location.pathname+location.search); } }
  if(/type=recovery/.test(location.hash+location.search)){ S.recovery=true; S.recoveryForced=true; }
  if(/type=invite/.test(location.hash+location.search)){ S.recovery=true; S.recoveryForced=true; S.inviteFlow=true; }
  let sb;
  try{ sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,lock:noLock}}); }
  catch(e){ fail(tt("O app não abriu direito. Toque em Tentar de novo. Detalhe: {e}",{e:(e&&e.message||e)})); return; }
  S.sb=sb; S.db=makeDB(sb); if(window.tyUso) tyUso.init(sb,APP_VERSION);
  let subscribed=false;
  const start=()=>{
    if(window.tyUso) tyUso.checkAdmin(); langSync(sb,S.session); /* v1.226: idioma salvo na conta */
    if(subscribed){ S.db.reload(); loadTanks().catch(()=>{}); return; } subscribed=true;
    const uid=()=>S.session&&S.session.user&&S.session.user.id;
    const offOr=fb=>{ if(S.early){ S.early=false; renderOffbar(); } enterOffline(uid()).then(ok=>{ if(!ok) fb(); }).catch(()=>fb()); };
    loadTanks().catch(e=>offOr(()=>setBanner(errMsg(e))));
    const timer=setTimeout(()=>offOr(()=>fail(tt("Os dados ainda não chegaram. Verifique a conexão."))),navigator.onLine===false?1500:10000);
    let gt=false,gc=false; const done=()=>{ if(gt&&gc){ clearTimeout(timer); if(!S.off) setBanner(""); S.dataReady=true; offCheck(); let pv=null; try{ pv=sessionStorage.getItem("ty-ptr"); sessionStorage.removeItem("ty-ptr"); }catch(e){} if(pv) toast(pv!==APP_VERSION?tt("App atualizado para {v}",{v:APP_VERSION}):tt("Atualizado")); } };
    S.db.collection("tests").onSnapshot(s=>{ S.allTests=s.docs.map(d=>Object.assign({id:d.id},d.data())); applyTank(); gt=true; done(); render(); if(S.dataReady) offCheck(); }, e=>{ clearTimeout(timer); offOr(()=>setBanner(errMsg(e))); });
    S.db.collection("reminders").onSnapshot(s=>{ S.allRems=s.docs.map(d=>Object.assign({id:d.id},d.data())); S.remsReady=true; S.remsErr=null; render(); if(S.modalKind==="rem"||S.modalKind==="rmprontos") renderModal(); if(S.dataReady) offCheck(); },
      e=>{ S.remsReady=true; const miss=e&&(e.code==="PGRST205"||e.code==="42P01"||/reminders/.test(e.message||"")); if(miss||!S.allRems.length) S.remsErr=miss?tt("Os lembretes não estão disponíveis agora. Tente de novo mais tarde."):tt("Não consegui carregar os lembretes agora."); render(); });
    S.db.collection("corals").onSnapshot(s=>{
      S.allCorals=s.docs.map(d=>normCoral(Object.assign({id:d.id},d.data()))); PH.prime(S.allCorals); applyTank(); gc=true; done(); if(S.pendingOpen) setTimeout(tryPendingOpen,0);
      if(gc&&S.session&&!S.allCorals.length&&!S.allTests.length&&!S.tanks.length) setBanner(tt("Nenhum dado visível para esta conta. Confira se entrou com o e-mail certo."));
      render(); if(S.dataReady) offCheck();
      if(S.modalKind==="coral" && S.draft && !S.dirty && !S.saving && !S.isNew){
        const fresh=S.allCorals.find(c=>c.id===S.draft.id);
        if(!fresh){ S.modalKind=null; S.draft=null; renderModal(); }
        else { const a=clone(fresh), b=clone(S.draft); delete a.updatedAt; delete b.updatedAt; if(JSON.stringify(a)!==JSON.stringify(b) && !document.activeElement.matches("input,textarea")){ S.draft=clone(fresh); renderModal(); } }
      }
    }, e=>{ clearTimeout(timer); offOr(()=>setBanner(errMsg(e))); });
  };
  /* v1.224: com login salvo neste aparelho, abre na hora com a cópia guardada (a mesma do modo sem internet) e troca pelos dados do banco quando chegam.
     Enquanto isso a barra mostra "Atualizando…" e só dá para fazer o que o modo sem internet permite. */
  if(!S.recovery&&navigator.onLine!==false){ let su=""; try{ const v=JSON.parse(localStorage.getItem("sb-"+new URL(SB_URL).hostname.split(".")[0]+"-auth-token")||"null"); su=(v&&v.user&&v.user.id)||""; }catch(_){}
    if(su){ S.early=true; let ok=false; try{ ok=await enterOffline(su); }catch(_){} if(!ok) S.early=false; } }
  const earlyUndo=()=>{ S.early=false; S.off=false; document.documentElement.classList.remove("off"); S.dataReady=false; S.tanksFresh=false;
    S.tests=[]; S.corals=[]; S.allTests=[]; S.allCorals=[]; S.allRems=[]; S.tanks=[]; S.tanksLoaded=false; S.tpOpen=false; S.modalKind=null; S.draft=null; renderModal(); };
  let session=null, authErr=null;
  try{
    const r=await Promise.race([sb.auth.getSession(), new Promise((_,rej)=>setTimeout(()=>rej(new Error(tt("tempo esgotado ao verificar o login"))),navigator.onLine===false?2500:9000))]);
    session=r&&r.data?r.data.session:null; authErr=(r&&r.error)||null;
  }catch(e){ authErr=e; }
  S.authReady=true;
  const netErr=navigator.onLine===false||(!!authErr&&authErr.name!=="AuthApiError");
  if(!session&&netErr){
    if(S.early){ S.early=false; renderOffbar(); }
    const ok=await enterOffline(null);
    if(!ok&&authErr){ render(); fail(tt("Não consegui verificar o login ({e}). Verifique a internet e toque em Tentar de novo.",{e:(authErr&&authErr.message||authErr)})); return; }
  } else { if(!session&&authErr) OFF.clear(); if(!session&&S.early) earlyUndo(); S.session=session; setBanner(""); }
  if(session&&!subscribed) start(); render();
  if(S.linkMsg){ const m=S.linkMsg; S.linkMsg=""; setTimeout(()=>{ setBanner(m); setTimeout(()=>{ const b=$("#banner"); if(b&&b.textContent===m) setBanner(""); },15000); },300); if(S.linkEv&&window.tyUso) tyUso.ev(S.linkEv); }
  /* conexão voltou: com login válido, troca a cópia local pelos dados do banco */
  const reconnect=()=>{ renderOffbar(); if(!S.session) return;
    if(S.session.offline){ sb.auth.getSession().then(r=>{ const s=r&&r.data&&r.data.session; if(s&&S.session&&S.session.offline){ if(s.user.id!==S.session.user.id) return; S.session=s; start(); render(); } }).catch(()=>{}); return; }
    if(S.off){ S.db.reload(); loadTanks().catch(()=>{}); } else Q.flush(); };
  window.addEventListener("online",reconnect); window.addEventListener("offline",renderOffbar);
  Q.load().then(()=>{ if(S.tanksLoaded){ applyTank(); render(); } else renderOffbar(); Q.flush(); });
  sb.auth.onAuthStateChange((ev,sess)=>{
    if(ev==="SIGNED_OUT") OFF.clear();
    if(S.session&&S.session.offline){
      if(sess&&sess.user&&sess.user.id===S.session.user.id){ S.session=sess; start(); render(); return; }
      if(sess||ev==="SIGNED_OUT"){ S.off=false; document.documentElement.classList.remove("off"); S.session=null; S.dataReady=false; S.tanksFresh=false;
        S.tests=[]; S.corals=[]; S.allTests=[]; S.allCorals=[]; S.allRems=[]; S.tanks=[]; S.tanksLoaded=false; S.tpOpen=false; S.modalKind=null; renderModal();
        if(sess){ OFF.clear(); S.session=sess; start(); } render(); }
      return; }
    if(ev==="SIGNED_IN"&&sess&&sess.user) OFF.load().then(sn=>{ if(sn&&sn.uid!==sess.user.id) OFF.clear(); });
    const had=!!S.session; S.session=sess;
    if(ev==="PASSWORD_RECOVERY"){ S.recovery=true; S.recoveryForced=true; }
    if(sess && !had){ setBanner(""); start(); }
    if(!sess && had){ S.off=false; document.documentElement.classList.remove("off"); S.dataReady=false; S.tanksFresh=false; S.tests=[]; S.corals=[]; S.allTests=[]; S.allCorals=[]; S.allRems=[]; S.tanks=[]; S.tanksLoaded=false; S.tpOpen=false; S.modalKind=null; S.draft=null; renderModal(); }
    render(); });
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible" && S.session && !S.modalKind){ if(S.session.offline){ reconnect(); return; } S.db.reload(); loadTanks().catch(()=>{}); } });
})();
try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(_){}
/* zoom com os dedos liberado na página; só fica bloqueado onde o app tem o próprio gesto de ampliar (visualizador de fotos, mapa da rocha, barra de faixas) */
const ownPinch=t=>!!(t&&t.closest&&t.closest(".viewer,.rs-vp,.tg-tr"));
["gesturestart","gesturechange","gestureend"].forEach(ev=>document.addEventListener(ev,e=>{ if(ownPinch(e.target)) e.preventDefault(); },{passive:false}));
document.addEventListener("touchmove",e=>{ if(e.touches&&e.touches.length>1&&ownPinch(e.target)) e.preventDefault(); },{passive:false});
/* ---------- puxar para atualizar ---------- */
(()=>{
  const el=$("#ptr"); if(!el) return;
  const TH=70, MAX=110; let y0=null,x0=0,dy=0,pulling=false,busy=false;
  const blocked=t=>!S.session||!S.db||S.modalKind||S.tpOpen||S.drOpen||document.querySelector(".overlay")||(t&&t.closest&&t.closest("input,textarea,select,.tpmenu,.cropbox"));
  const show=d=>{ const r=Math.min(d,TH)/TH; el.classList.remove("anim"); el.style.opacity=String(Math.min(1,r*1.2)); el.style.transform=`translateY(${Math.min(d,MAX)-50}px) rotate(${r*270}deg)`; el.classList.toggle("ready",d>=TH); };
  const hide=()=>{ el.classList.add("anim"); el.classList.remove("ready","busy"); el.style.opacity="0"; el.style.transform="translateY(-60px)"; el.setAttribute("aria-label",""); };
  /* efeito de fechar e abrir: procura versão nova do app e recarrega a página (dados vêm junto) */
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  async function updateSW(){
    if(!("serviceWorker" in navigator)) return;
    const reg=await navigator.serviceWorker.getRegistration(); if(!reg) return;
    await Promise.race([reg.update().catch(()=>{}),sleep(4000)]);
    const nw=reg.installing||reg.waiting; if(!nw) return;
    await Promise.race([new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",r,{once:true})),sleep(5000)]);
  }
  async function refresh(){
    busy=true; el.classList.add("anim","busy"); el.classList.remove("ready"); el.style.opacity="1"; el.style.transform="translateY(14px)"; el.setAttribute("aria-label",tt("Atualizando…"));
    const t0=Date.now();
    if(navigator.onLine===false){ await sleep(500); hide(); busy=false; toast(tt("Sem conexão. Tente de novo quando a internet voltar."),true); return; }
    try{ await updateSW(); }catch(e){}
    const wait=500-(Date.now()-t0); if(wait>0) await sleep(wait);
    try{ sessionStorage.setItem("ty-ptr",APP_VERSION); }catch(e){}
    location.reload();
  }
  S.ptrRefresh=refresh;
  document.addEventListener("touchstart",e=>{ y0=null; pulling=false; dy=0;
    if(busy||e.touches.length!==1||window.scrollY>0||blocked(e.target)) return;
    y0=e.touches[0].clientY; x0=e.touches[0].clientX; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(y0===null) return;
    if(e.touches.length!==1||window.scrollY>0){ y0=null; if(pulling){ pulling=false; hide(); } return; }
    const ry=e.touches[0].clientY-y0, rx=e.touches[0].clientX-x0;
    if(!pulling){ if(Math.abs(rx)>Math.abs(ry)&&Math.abs(rx)>8){ y0=null; return; } if(ry<=8) { if(ry<0) y0=null; return; } pulling=true; }
    dy=Math.max(0,ry-8)*0.55; if(e.cancelable) e.preventDefault(); show(dy); },{passive:false});
  const end=()=>{ if(y0===null) return; y0=null; if(!pulling) return; pulling=false; if(dy>=TH&&!blocked()) refresh(); else hide(); };
  document.addEventListener("touchend",end,{passive:true}); document.addEventListener("touchcancel",()=>{ y0=null; if(pulling){ pulling=false; hide(); } },{passive:true});
})();
const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
setInterval(()=>{ if(document.hidden||reduceMotion) return; document.querySelectorAll("#view .ph.rot").forEach(el=>{ const sl=el.querySelectorAll(":scope > .rs"); if(sl.length<2) return; let i=[...sl].findIndex(x=>x.classList.contains("on")); if(i<0) i=0; sl[i].classList.remove("on"); sl[(i+1)%sl.length].classList.add("on"); }); },2000);
/* v1.261 (TY-035): o sw.js guarda na instalação só o que abre o app. Depois, a página pede: já, os dicionários do idioma dela
   (os mesmos arquivos que acabaram de abrir a página, então vêm do cache do navegador); uns 20 s depois, as partes carregadas só quando usadas,
   para o modo sem internet ter tudo sem disputar a internet com os dados e as fotos da primeira visita */
function swWarm(){ try{ const urls=[...document.querySelectorAll('script[src*="i18n/"]')].map(s=>s.src);
  navigator.serviceWorker.ready.then(reg=>{ const w=reg.active; if(!w) return; if(urls.length) w.postMessage({ty:"warm",urls});
    setTimeout(()=>{ try{ (reg.active||w).postMessage({ty:"extras"}); }catch(e){} },20000); }).catch(()=>{}); }catch(e){} }
if("serviceWorker" in navigator && !S.ro) window.addEventListener("load",()=>{ navigator.serviceWorker.register("sw.js").catch(()=>{}); swWarm(); });
