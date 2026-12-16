"use strict";
/* ---------- lembretes (v1.179, etapa 1: só dentro do app) ----------
   Tabela reminders (mesmo formato de tests): data = {name, icon, mode:"int"|"dias", every, days:[0-6], next:"AAAA-MM-DD", time, act:"none"|"tpa"|"test", liters, params:[], panel, paused, obs, log:[{d,t,k,prev,tid}]}
   Feito ou pulado: o próximo conta a partir do dia em que foi feito (atrasos não se acumulam). Por dias da semana: o próximo dia marcado. */
const RM_IC=["drop","chem","tank","flow","temp","sun","care","corais","peixes","invert","alga","wild"];
const RM_ICL={drop:"Gota",chem:"Frasco de teste",tank:"Aquário",flow:"Fluxo de água",temp:"Raio",sun:"Sol",care:"Coração",corais:"Corais",peixes:"Peixes",invert:"Invertebrados",alga:"Alga",wild:"Globo"};
const RM_WD=["dom.","seg.","ter.","qua.","qui.","sex.","sáb."], RM_WD1=["D","S","T","Q","Q","S","S"], RM_INT=[1,2,3,7,14,30,60];
const RM_PRONTOS=[
  {g:"Água",items:[{n:"TPA",ic:"drop",e:14,act:"tpa",l:20,on:1},{n:"Repor o reservatório do topoff",ic:"drop",e:7,on:1},{n:"Conferir a salinidade",ic:"chem",e:7,act:"test",p:["sg"]}]},
  {g:"Testes",items:[{n:"Testar KH",ic:"chem",e:3,act:"test",p:["kh"],on:1},{n:"Testar Ca e Mg",ic:"chem",e:7,act:"test",p:["ca","mg"]},{n:"Testar NO3 e PO4",ic:"chem",e:7,act:"test",p:["no3","po4"]}]},
  {g:"Limpeza",items:[{n:"Limpar o vidro",ic:"tank",e:3,on:1},{n:"Limpar o sump",ic:"flow",e:30},{n:"Limpar tampa e luminária (sal)",ic:"sun",e:14}]},
  {g:"Filtragem",items:[{n:"Trocar os filter socks",ic:"flow",e:3,on:1},{n:"Limpar o copo do skimmer",ic:"flow",e:7,on:1},{n:"Trocar o carvão ativado",ic:"flow",e:30},{n:"Trocar o GFO",ic:"flow",e:30},{n:"Podar a chaeto do refúgio",ic:"alga",e:14}]},
  {g:"Equipamentos",items:[{n:"Limpar bombas de circulação e retorno",ic:"temp",e:90},{n:"Calibrar a sonda de pH",ic:"chem",e:30},{n:"Calibrar o refratômetro",ic:"chem",e:30},{n:"Trocar pré-filtros do RO/DI",ic:"drop",e:90}]},
  {g:"Corais e dosagem",items:[{n:"Alimentar os corais",ic:"corais",mode:"dias",days:[1,5]},{n:"Repor os recipientes da dosadora",ic:"drop",e:30},{n:"Dosagem manual",ic:"drop",e:1}]}];
function rmIco(k){ return CAT_ICON[k]?catIcon(k):rsI(RS_IC[k]?k:"drop"); }
function rmBadge(r,muted){ return `<span class="rm-bd${muted?" mu":""}" aria-hidden="true">${rmIco(r.icon||"drop")}</span>`; }
function rmAdd(iso,n){ const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function rmDiff(a,b){ return Math.round((Date.parse(b+"T12:00:00")-Date.parse(a+"T12:00:00"))/864e5); } /* dias de a até b */
function rmWd(iso){ return new Date(iso+"T12:00:00").getDay(); }
function rmNow(){ const d=new Date(); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
/* próximo dia depois de "from" (o dia em que foi feito) */
function rmNextAfter(r,from){ if(r.mode==="dias"){ const ds=(r.days||[]).length?r.days:[rmWd(from)]; for(let i=1;i<=7;i++){ const d=rmAdd(from,i); if(ds.includes(rmWd(d))) return d; } return rmAdd(from,7); }
  return rmAdd(from,Math.max(1,+r.every||1)); }
function rmEveryTxt(r){ if(r.mode==="dias"){ const ds=(r.days||[]).slice().sort(); return ds.length===7?"Todo dia":ds.length?ds.map(i=>RM_WD[i].replace(".","")).join(", ").replace(/^./,c=>c.toUpperCase()):"Sem dia marcado"; }
  const n=Math.max(1,+r.every||1); return n===1?"Todo dia":"A cada "+n+" dias"; }
function rmActTxt(r){ return r.act==="tpa"?"registra a TPA":r.act==="test"?"registra o teste":""; }
/* v1.222: lembrete com fim. r.end={k:"count"|"date", n, date:"AAAA-MM-DD", since:"AAAA-MM-DDTHH:MM"} (sem end = repete sempre).
   Por vezes: só "feito" conta, a partir de since. Por data: depois do último dia ele para. Ao acabar, r.ended={d,why} e r.next fica vazio (o servidor para de avisar). */
function rmEnd(r){ const e=r&&r.end; return e&&(e.k==="count"||e.k==="date")?e:null; }
function rmStamp(){ const d=new Date(); return today()+"T"+rmNow()+":"+String(d.getSeconds()).padStart(2,"0"); }
function rmDoneCount(r){ const e=rmEnd(r), s=(e&&e.since)||""; return (r.log||[]).filter(x=>x.k==="done"&&(x.s||(x.d+"T"+(x.t||"00:00")))>=s).length; }
function rmLeft(r){ const e=rmEnd(r); return e&&e.k==="count"?Math.max(0,(+e.n||1)-rmDoneCount(r)):null; }
function rmEnded(r){ if(r.ended) return true; const e=rmEnd(r); return !!e&&e.k==="date"&&!!e.date&&e.date<today(); }
function rmEndedOn(r){ return r.ended?r.ended.d:(rmEnd(r)||{}).date||""; }
function rmIsLast(r){ const e=rmEnd(r); if(!e||rmEnded(r)||!r.next) return false; return e.k==="count"?rmLeft(r)===1:rmNextAfter(r,r.next)>e.date; }
function rmEndTxt(r){ const e=rmEnd(r); if(!e) return ""; if(e.k==="count") return rmDoneCount(r)+" de "+(+e.n||1)+" feitas"; return "até "+fmtDate(e.date,true); }
/* datas previstas a partir da próxima (se fizer no dia certo) */
function rmPlan(r,max){ const e=rmEnd(r); if(!e||!r.next) return []; const lim=e.k==="count"?Math.max(0,(+e.n||1)-(r.id?rmDoneCount(r):0)):400, out=[]; let d=r.next;
  while(out.length<lim&&out.length<=max&&(e.k!=="date"||(e.date&&d<=e.date))){ out.push(d); d=rmNextAfter(r,d); } return out; }
function rmMeta(r){ return [rmEveryTxt(r),r.time||"",rmActTxt(r),rmEndTxt(r)].filter(Boolean).join(" · "); }
function rmMine(){ return (S.allRems||[]).filter(r=>tankOf("reminders",r.id)===S.tank); }
/* situação: late (atrasado, n dias), today, soon (n dias), later, paused */
function rmState(r){ if(rmEnded(r)) return {k:"ended"}; if(r.paused) return {k:"paused"}; if(!r.next) return {k:"later",n:999}; const n=rmDiff(today(),r.next);
  return n<0?{k:"late",n:-n}:n===0?{k:"today",n:0}:n<=7?{k:"soon",n}:{k:"later",n}; }
function rmLast(r){ const l=r.log||[]; return l.length?l[l.length-1]:null; }
function rmDoneToday(r){ const e=rmLast(r); return !!e&&e.d===today()&&e.k==="done"; }
function rmPending(list){ return list.filter(r=>{ const s=rmState(r); return s.k==="late"||s.k==="today"; }).sort((a,b)=>(a.next<b.next?-1:a.next>b.next?1:String(a.time||"99").localeCompare(String(b.time||"99")))); }
function rmWhen(r){ const s=rmState(r); if(s.k==="late") return {t:s.n===1?"Atrasado 1 dia":"Atrasado "+s.n+" dias",c:"bad"}; if(s.k==="today") return {t:r.time?"Hoje às "+r.time:"Hoje",c:"warn"};
  if(s.k==="soon") return {t:s.n===1?"Amanhã":"Em "+s.n+" dias",c:"neutral"}; if(s.k==="paused") return {t:"Pausado",c:"neutral"}; if(s.k==="ended") return {t:"Encerrado",c:"neutral"}; return {t:r.next?fmtDate(r.next,true):"Sem data",c:"neutral"}; }
function rmCk(r,done){ const lab=done?"Desfazer: "+r.name:"Marcar como feito: "+r.name;
  return `<button type="button" class="rm-ck edit${done?" on":""}" data-act="${done?"rmundo":"rmdone"}" data-id="${esc(r.id)}" aria-label="${esc(lab)}"><span aria-hidden="true">${done?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>':""}</span></button>`; }
function rmRow(r,o){ o=o||{}; const done=!!o.done, w=rmWhen(r);
  const meta=done?"Feito hoje"+(rmLast(r).t?" às "+rmLast(r).t:"")+(r.ended&&r.ended.d===today()?" · era a última":rmEnd(r)&&rmEnd(r).k==="count"?" · "+rmEndTxt(r):""):o.meta!=null?o.meta:(o.showWhen&&w.c!=="neutral"?`<span class="rm-${w.c}">${w.t}</span>`:rmMeta(r));
  const right=o.right!=null?o.right:done?"":(o.chip?`${rmIsLast(r)?'<span class="chip rm-last">última vez</span>':""}<span class="chip ${w.c}">${o.chip===true?w.t:o.chip}</span>`:"");
  return `<div class="rm-row${done?" done":""}">${o.noCk?"":rmCk(r,done)}${rmBadge(r,done||r.paused)}<button type="button" class="rm-tx" data-act="rmedit" data-id="${esc(r.id)}"><span class="rm-n">${esc(r.name)}</span><span class="rm-m">${meta}</span></button>${right}${o.tools&&!S.ro?rmTools(r):""}</div>`; }
function rmTools(r){ const del=S.rmqDel===r.id;
  const pz=r.paused?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
  return `<span class="rm-tools edit"><button type="button" class="rm-ib" data-act="rmqpause" data-id="${esc(r.id)}" aria-label="${r.paused?"Retomar":"Pausar"} ${esc(r.name)}" title="${r.paused?"Retomar":"Pausar"}">${pz}</button>`
    +`<button type="button" class="rm-ib del${del?" conf":""}" data-act="rmqdel" data-id="${esc(r.id)}" aria-label="${del?"Toque de novo para excluir":"Excluir"} ${esc(r.name)}" title="Excluir">${del?"Excluir?":aIco("trash")}</button></span>`; }
/* card do Painel: recolhido mostra só o atrasado há mais tempo; o toque no título abre e fecha (fica lembrado neste aparelho) */
function rmCard(){ if(S.ro||!S.remsReady) return ""; const mine=rmMine(); const act=mine.filter(r=>!r.paused&&r.panel!==false);
  if(!mine.length) return S.remsErr?"":`<section class="sec"><div class="card rm-empty"><span class="rm-bd" aria-hidden="true">${rmIco("drop")}</span><div><b>Lembretes</b><div class="small muted">TPA, testes e limpezas no dia certo.</div></div><a class="btn sm edit" href="#lembretes">Criar</a></div></section>`;
  const pend=rmPending(act), doneT=act.filter(r=>rmDoneToday(r)&&!pend.includes(r));
  if(!pend.length){ const nx=act.filter(r=>r.next).sort((a,b)=>a.next<b.next?-1:1)[0];
    return `<section class="sec"><a class="card rm-slim" href="#lembretes"><span class="rm-bd ok" aria-hidden="true">${rsI("ok")}</span><span class="rm-tx0"><b>Nada para hoje</b><span class="small muted">${nx?esc(nx.name)+" "+(rmDiff(today(),nx.next)===1?"amanhã":"em "+rmDiff(today(),nx.next)+" dias"):"Nenhum lembrete ativo"}</span></span><span class="rm-cv" aria-hidden="true">${aIco("chev")}</span></a></section>`; }
  const open=!!S.rmOpen, late=pend.filter(r=>rmState(r).k==="late").length, hoje=pend.length-late;
  const chips=(late?`<span class="chip bad">${late} ${late===1?"atrasado":"atrasados"}</span>`:"")+(hoje?`<span class="chip warn">${hoje} hoje</span>`:"");
  const first=pend[0], rest=pend.slice(1), more=rest.length;
  const soon=act.filter(r=>rmState(r).k==="soon").sort((a,b)=>a.next<b.next?-1:1).slice(0,3);
  const soonTxt=soon.map(r=>{ const n=rmDiff(today(),r.next); return esc(r.name)+" "+(n===1?"amanhã":RM_WD[rmWd(r.next)]); }).join(" · ");
  return `<section class="sec"><div class="card rm-card">
    <button type="button" class="rm-hd" data-act="rmtoggle" aria-expanded="${open}"><b>Lembretes</b>${chips}<span class="rm-chev${open?" up":""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></span></button>
    ${rmRow(first,{showWhen:true})}
    ${open?rest.map(r=>rmRow(r,{showWhen:true})).join("")+doneT.map(r=>rmRow(r,{done:true,right:""})).join("")
      +(soonTxt?`<div class="rm-soon"><b>Próximos:</b> ${soonTxt}</div>`:"")
      +`<div class="rm-ft"><button type="button" class="rm-lk mu" data-act="rmtoggle">Recolher</button><a class="rm-lk" href="#lembretes">Ver todos</a></div>`
      :(more?`<button type="button" class="rm-lk rm-more" data-act="rmtoggle" aria-expanded="false">Mais ${more} para hoje <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`
        :`<a class="rm-lk" href="#lembretes">Ver todos os lembretes</a>`)}
  </div></section>`; }
/* tela Lembretes (#lembretes): pendentes, todos e histórico */
/* v1.188: avisos de lembrete no celular (Web Push). Quem envia é o servidor (função send-reminders, a cada 5 min); aqui o aparelho só se inscreve. */
function pushIOS(){ return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1); }
function pushStandalone(){ return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true; }
function pushOk(){ return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window; }
function pushDevice(){ const u=navigator.userAgent; const os=/Android/.test(u)?"Android":pushIOS()?(/iPad/.test(u)?"iPad":"iPhone"):/Mac/.test(u)?"Mac":/Windows/.test(u)?"Windows":"Computador";
  const br=/Edg\//.test(u)?"Edge":/SamsungBrowser/.test(u)?"Samsung":/Firefox\//.test(u)?"Firefox":/Chrome\//.test(u)?"Chrome":/Safari\//.test(u)?"Safari":"Navegador"; return os+" · "+br; }
function pushB64(t){ t=t.replace(/-/g,"+").replace(/_/g,"/"); while(t.length%4) t+="="; const b=atob(t), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; }
function pushReady(){ return Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,6000)).then(()=>{ throw new Error("O app ainda está terminando de instalar. Feche, abra de novo e tente outra vez."); })]); }
async function pushCheck(){ const P=S.push=S.push||{}; if(P.checking) return; P.checking=true;
  try{ if(!pushOk()){ P.st="unsup"; return; } P.perm=Notification.permission;
    const reg=await pushReady(); const sub=await reg.pushManager.getSubscription(); P.endpoint=sub?sub.endpoint:"";
    if(S.sb&&S.session){ const {data,error}=await S.sb.from("push_subs").select("endpoint,device,last_ok,last_err"); if(!error) P.list=data||[]; }
    P.st=sub&&(P.list||[]).some(x=>x.endpoint===sub.endpoint)?"on":"off"; }
  catch(e){ P.st=P.st||"off"; }
  finally{ P.checking=false; P.checked=true; if(S.view==="lembretes") render(); } }
async function pushOn(){ const P=S.push=S.push||{}; if(P.busy) return;
  let perm; try{ perm=await Notification.requestPermission(); }catch(e){ perm=Notification.permission; } /* pedido direto do toque (o iPhone exige) */
  P.perm=perm; if(perm!=="granted"){ render(); return; }
  P.busy=true; render();
  try{ let pub=(await S.sb.rpc("push_public_key")).data;
    if(!pub){ const r=await S.sb.functions.invoke("send-reminders",{body:{mode:"key"}}); pub=r.data&&r.data.pub; }
    if(!pub) throw new Error("não consegui a chave de envio");
    const reg=await pushReady(); let sub=await reg.pushManager.getSubscription();
    if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64(pub)});
    const j=sub.toJSON(); let {error}=await S.sb.rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_device:pushDevice()});
    if(error&&(error.code==="PGRST202"||/push_subscribe/.test(error.message||""))) ({error}=await S.sb.from("push_subs").upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,device:pushDevice(),last_err:null},{onConflict:"endpoint"}));
    if(error) throw error;
    P.endpoint=j.endpoint; P.st="on"; P.busy=false; if(window.tyUso) tyUso.ev("ligou_avisos"); await pushCheck(); await pushTest(true); }
  catch(e){ toast("Não deu para ligar os avisos: "+(e&&e.message||e)); }
  finally{ P.busy=false; render(); } }
async function pushTest(auto){ const P=S.push||{}; if(!P.endpoint) return;
  try{ const {data,error}=await S.sb.functions.invoke("send-reminders",{body:{mode:"test",endpoint:P.endpoint}}); if(error) throw error;
    toast(data&&data.ok?(auto?"Avisos ligados. Mandei um aviso de teste para este aparelho.":"Aviso de teste enviado."):"O aviso de teste não saiu. Tente de novo em instantes."); }
  catch(e){ toast("O aviso de teste não saiu: "+(e&&e.message||e)); } }
async function pushOff(){ const P=S.push=S.push||{}; if(P.busy) return; P.busy=true; render();
  try{ const reg=await pushReady(); const sub=await reg.pushManager.getSubscription(); const ep=sub?sub.endpoint:P.endpoint;
    if(sub) await sub.unsubscribe().catch(()=>{}); if(ep){ const {error}=await S.sb.from("push_subs").delete().eq("endpoint",ep); if(error) throw error; }
    P.endpoint=""; P.st="off"; toast("Avisos desligados neste aparelho."); }
  catch(e){ toast("Não deu para desligar: "+(e&&e.message||e)); }
  finally{ P.busy=false; render(); pushCheck(); } }
function pushCard(){ if(S.ro||S.off) return ""; const P=S.push||{}; if(!P.checked&&!P.checking&&pushOk()) setTimeout(pushCheck,0);
  let txt, btns="";
  if(!pushOk()) txt=pushIOS()&&!pushStandalone()?"No iPhone, os avisos só funcionam com o Tank You na tela de início. No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início, e abra o app por lá."
    :pushIOS()?"Este iPhone precisa do iOS 16.4 ou mais novo para receber avisos.":"Este navegador não recebe avisos. No celular, use o Chrome no Android ou o app na tela de início do iPhone.";
  else if(P.perm==="denied") txt="Os avisos estão bloqueados para o Tank You neste aparelho. Libere nas configurações de notificação do celular e volte aqui.";
  else if(!P.checked) txt="Conferindo este aparelho…";
  else if(P.st==="on"){ txt="Ligados neste aparelho. Com hora marcada, o aviso chega até 5 minutos depois dela; sem hora, chega às 9h."; btns=`<button class="btn sm" data-act="pushtest">Enviar teste</button><button class="btn sm" data-act="pushoff">Desligar</button>`; }
  else { txt="Receba um aviso no celular quando um lembrete vencer, mesmo com o app fechado."; btns=`<button class="btn sm primary" data-act="pushon">Ligar avisos neste aparelho</button>`; }
  const others=(P.list||[]).filter(x=>x.endpoint!==P.endpoint).length;
  return `<section class="rm-sec"><h3 class="rm-lb">Avisos no celular</h3><div class="card rm-push"><div class="rm-push-t"><span class="rm-push-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AIC.bell}</svg></span><span class="small">${esc(txt)}</span></div>${others?`<div class="small muted">Também ligados em ${others===1?"outro aparelho":others+" outros aparelhos"}.</div>`:""}${btns?`<div class="rm-acts">${P.busy?'<span class="small muted">Um instante…</span>':btns}</div>`:""}</div></section>`; }
function vLembretes(){ const tab=S.rmTab||"pend", mine=rmMine();
  const segB=(k,l)=>`<button type="button" data-act="rmtab" data-v="${k}" aria-pressed="${tab===k}">${l}</button>`;
  let body="";
  if(S.remsErr) body=`<div class="card empty-state">${esc(S.remsErr)}</div>`;
  else if(!mine.length) body=`<div class="card rm-start"><b>Nenhum lembrete neste aquário ainda</b><span class="small muted">Comece pelos prontos (TPA, testes, vidro, filtros) ou crie um do zero. O próximo de cada um conta a partir do dia em que você fizer.</span>
      <div class="toolbar"><button class="btn primary edit" data-act="rmprontos">Criar lembrete pronto</button><button class="btn edit" data-act="rmnew">Criar do zero</button></div></div>`;
  else if(tab==="pend"){ const act=mine.filter(r=>!r.paused);
    const late=act.filter(r=>rmState(r).k==="late").sort((a,b)=>a.next<b.next?-1:1), hoje=act.filter(r=>rmState(r).k==="today"||(rmDoneToday(r)&&rmState(r).k!=="late"&&rmState(r).k!=="today")), soon=act.filter(r=>rmState(r).k==="soon"&&!rmDoneToday(r)).sort((a,b)=>a.next<b.next?-1:1);
    const sec=(t,h)=>h?`<section class="rm-sec"><h3 class="rm-lb">${t}</h3>${h}</section>`:"";
    const lateH=late.map(r=>`<div class="card">${rmRow(r,{chip:rmState(r).n===1?"1 dia":rmState(r).n+" dias",tools:true})}<div class="rm-acts edit"><button class="btn sm primary" data-act="rmdone" data-id="${esc(r.id)}">Feito</button><button class="btn sm" data-act="rmsnooze" data-id="${esc(r.id)}">Adiar 1 dia</button><button class="btn sm" data-act="rmskip" data-id="${esc(r.id)}">Pular</button></div></div>`).join("");
    const hojeH=hoje.length?`<div class="card">${hoje.map(r=>rmDoneToday(r)&&rmState(r).k!=="today"?rmRow(r,{done:true,tools:true}):rmRow(r,{chip:"hoje",tools:true})).join("")}</div>`:"";
    const days=Array.from({length:7},(_,i)=>rmAdd(today(),i+1));
    const strip=soon.length?`<div class="card rm-strip">${days.map(d=>{ const has=soon.some(r=>r.next===d); return `<div class="rm-day"><span>${RM_WD[rmWd(d)].replace(".","")}</span><b class="num">${+d.slice(8)}</b><i class="${has?"on":""}"></i></div>`; }).join("")}</div>`:"";
    const soonH=soon.length?`${strip}<div class="card">${soon.map(r=>rmRow(r,{noCk:true,chip:rmDiff(today(),r.next)===1?"amanhã":"em "+rmDiff(today(),r.next)+" dias",tools:true})).join("")}</div>`:"";
    const paused=mine.filter(r=>r.paused&&!rmEnded(r));
    body=(late.length||hoje.length||soon.length)?sec("Atrasados",lateH)+sec("Hoje, "+RM_WD[rmWd(today())]+" "+(+today().slice(8)),hojeH)+sec("Próximos 7 dias",soonH)
      :`<div class="card pn-ok"><span class="pn-tick" aria-hidden="true">✓</span><div><b>Nada para os próximos 7 dias</b><div class="small muted">Veja todos os lembretes na aba Todos.</div></div></div>`;
    body+=sec("Pausados",paused.length?`<div class="card">${paused.map(r=>rmRow(r,{noCk:true,meta:rmEveryTxt(r)+" · pausado",chip:false,right:"",tools:true})).join("")}</div>`:""); }
  else if(tab==="todos"){ const all=mine.filter(r=>!rmEnded(r)).sort((a,b)=>abc(a.name,b.name)), fim=mine.filter(rmEnded).sort((a,b)=>rmEndedOn(a)<rmEndedOn(b)?1:-1);
    const fimRow=r=>{ const e=rmEnd(r)||{}; return rmRow(r,{noCk:true,meta:(e.k==="count"?rmDoneCount(r)+" de "+(+e.n||1)+" feitas · ":"")+"terminou "+fmtDate(rmEndedOn(r),true),right:S.ro?"":`<button type="button" class="btn sm edit" data-act="rmrestartq" data-id="${esc(r.id)}">Repetir</button>`}); };
    body=(all.length?`<div class="card">${all.map(r=>rmRow(r,{noCk:true,meta:rmMeta(r)+(r.paused?" · pausado":""),chip:r.paused?"Pausado":(r.next?fmtDate(r.next,true):"—"),tools:true})).join("")}</div>`:"")
      +`<div class="toolbar"><button class="btn edit" data-act="rmprontos">Adicionar lembretes prontos</button></div>`
      +(fim.length?`<section class="rm-sec"><h3 class="rm-lb">Encerrados</h3><div class="card rm-fim">${fim.map(fimRow).join("")}</div><p class="small muted rm-note">Não tocam mais. Toque em Repetir para começar de novo do zero.</p></section>`:""); }
  else { const ev=[]; mine.forEach(r=>(r.log||[]).forEach(e=>ev.push({r,e}))); ev.sort((a,b)=>(a.e.d+(a.e.t||""))<(b.e.d+(b.e.t||""))?1:-1);
    const byD=new Map(); ev.slice(0,120).forEach(x=>{ if(!byD.has(x.e.d)) byD.set(x.e.d,[]); byD.get(x.e.d).push(x); });
    const lab=d=>{ const n=rmDiff(d,today()); return n===0?"Hoje":n===1?"Ontem":RM_WD[rmWd(d)].replace(/^./,c=>c.toUpperCase())+" "+fmtDate(d,true); };
    const kTxt=e=>e.k==="done"?"Feito"+(e.t?" às "+e.t:""):e.k==="skip"?"Pulado":"Adiado para o dia seguinte";
    const kTone=e=>e.k==="done"?"ok":e.k==="skip"?"neutral":"warn";
    body=byD.size?[...byD].map(([d,xs])=>`<section class="rm-sec"><h3 class="rm-lb">${lab(d)}</h3><div class="card">${xs.map(({r,e})=>`<div class="rm-row">${rmBadge(r,e.k!=="done")}<button type="button" class="rm-tx" data-act="rmedit" data-id="${esc(r.id)}"><span class="rm-n">${esc(r.name)}</span><span class="rm-m">${kTxt(e)}</span></button><span class="chip ${kTone(e)}">${e.k==="done"?"feito":e.k==="skip"?"pulado":"adiado"}</span></div>`).join("")}</div></section>`).join("")
      :`<div class="card empty-state">Quando você marcar um lembrete como feito, ele aparece aqui.</div>`; }
  return `<section class="sec rm-v">
    <a class="rm-back" href="#painel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Painel</a>
    <div class="sechead"><h2>Lembretes</h2>${(mine.length||S.remsErr)?`<div class="toolbar"><button class="btn primary edit" data-act="rmnew">+ Novo</button></div>`:""}</div>
    ${mine.length?`<div class="seg rm-seg" role="group" aria-label="Ver">${segB("pend","Pendentes")}${segB("todos","Todos ("+mine.filter(r=>!rmEnded(r)).length+")")}${segB("hist","Histórico")}</div>`:""}
    ${body}
    ${mine.length&&tab==="pend"?`<p class="small muted rm-note">Se você fizer com atraso, o próximo conta a partir do dia em que fez. Lembretes por dias da semana seguem fixos.</p>`:""}
    ${mine.length?pushCard():""}
  </section>`; }
/* gravar */
async function rmSave(r){ if(!S.db) throw new Error("Banco indisponível nesta visualização."); const id=r.id||rid("r"); const d=clone(r); delete d.id; d.updatedAt=new Date().toISOString();
  if(d.log&&d.log.length>200) d.log=d.log.slice(-200); await S.db.doc("reminders/"+id).set(d); return id; }
function rmGet(id){ return (S.allRems||[]).find(r=>r.id===id)||null; }
async function rmMark(id,k,extra,quiet){ const r0=rmGet(id); if(!r0) return; const r=clone(r0); const e=Object.assign({d:today(),t:rmNow(),s:rmStamp(),k,prev:r.next||""},extra||{});
  r.log=(r.log||[]).concat([e]); r.next=k==="snooze"?rmAdd(today(),1):rmNextAfter(r,today());
  const en=rmEnd(r), fin=!!en&&k!=="snooze"&&(en.k==="count"?rmLeft(r)<=0:r.next>en.date); if(fin){ r.ended={d:today(),why:en.k}; r.next=""; }
  try{ await rmSave(r); if(k==="done"&&window.tyUso) tyUso.ev("concluiu_lembrete"); if(fin&&window.tyUso) tyUso.ev("encerrou_lembrete",en.k); const n=rmDiff(today(),r.next); if(quiet) return;
    if(fin){ toast(k==="done"?(en.k==="count"?`Feito. Era a última (${+en.n} de ${+en.n}). Lembrete encerrado.`:"Feito. Era o último dia. Lembrete encerrado."):"Pulado. Lembrete encerrado."); return; }
    toast(k==="done"?`Feito. Próximo: ${n===1?"amanhã":fmtDate(r.next,true)}`:k==="skip"?`Pulado. Próximo: ${fmtDate(r.next,true)}`:"Adiado para amanhã"); }
  catch(err){ toast(errMsg(err),true); } }
async function rmUndo(id){ const r0=rmGet(id); const e=r0&&rmLast(r0); if(!e) return; const r=clone(r0); r.log=r.log.slice(0,-1); if(e.prev) r.next=e.prev; delete r.ended;
  try{ await rmSave(r); toast("Desfeito"); }catch(err){ toast(errMsg(err),true); } }
/* marcar como feito: se o lembrete registra TPA ou teste, abre o formulário já preenchido; salvar o registro conclui o lembrete */
function rmDone(id){ const r=rmGet(id); if(!r) return; if(r.act==="tpa"||r.act==="test"){ S.editTest=null; S.testDirty=false; S.rmLink=id; S.testPre={tpa:r.act==="tpa",tpaL:r.act==="tpa"?(+r.liters||null):null,params:r.act==="test"?(r.params||[]):[]}; S.modalKind="test"; renderModal(); return; }
  rmMark(id,"done"); }
/* depois de salvar um teste novo: conclui o lembrete que abriu o formulário e os outros vencidos do mesmo tipo */
async function rmAfterTest(out,tid){ const link=S.rmLink; S.rmLink=null; S.testPre=null; if(!S.allRems) return [];
  const hasP=k=>out[k]!=null, done=[];
  for(const r of rmMine()){ if(r.paused) continue; const st=rmState(r); const due=st.k==="late"||st.k==="today";
    const fits=r.act==="tpa"?!!out.tpa:r.act==="test"?((r.params||[]).length?(r.params||[]).some(hasP):allP().some(p=>hasP(p.k))):false;
    if(r.id===link||(due&&fits&&out.date===today())){ await rmMark(r.id,"done",{tid},true); done.push(r.name); } }
  return done; }
/* formulário de criar e editar */
function rmBlank(){ return {name:"",icon:"drop",mode:"int",every:7,days:[rmWd(today())],next:today(),time:"",act:"none",liters:"",params:[],panel:true,paused:false,obs:"",log:[]}; }
function rmOpenNew(pre){ const r=rmBlank(); if(pre) rmApplyPre(r,pre); S.rm=r; S.rmOrig=JSON.stringify(r); S.confirm.rm=false; S.modalKind="rem"; renderModal(); }
function rmOpenEdit(id){ const r=rmGet(id); if(!r) return; S.rm=clone(r); S.rmOrig=JSON.stringify(S.rm); S.confirm.rm=false; S.modalKind="rem"; renderModal(); }
function rmApplyPre(r,p){ r.name=p.n; r.icon=p.ic; r.mode=p.mode||"int"; r.every=p.e||7; r.days=p.days||[rmWd(today())]; r.act=p.act||"none"; r.liters=p.l||""; r.params=p.p||[]; r.next=rmFirstNext(r); }
/* primeira data: conta do último registro quando existe (TPA ou o parâmetro do teste); senão, hoje mais o intervalo */
function rmFirstNext(r){ if(r.mode==="dias") return r.days.includes(rmWd(today()))?today():rmNextAfter(r,today());
  let last=null; if(r.act==="tpa"){ const a=lastTpaRec(); last=a&&a.date; } else if(r.act==="test"){ const ts=sortedTests().filter(t=>(r.params||[]).some(k=>t[k]!=null)); last=ts.length?ts[ts.length-1].date:null; }
  if(last){ const n=rmNextAfter(r,last); return n<today()?today():n; } return rmNextAfter(r,today()); }
/* campo "Terminar" do formulário */
const RM_ENDN=[3,5,7,10];
function rmEndField(r){ const e=r.end||{}, k=rmEnd(r)?e.k:"never", on=v=>k===v;
  const seg=`<div class="seg rm-seg3" role="group" aria-label="Terminar"><button type="button" data-act="rmend" data-v="never" aria-pressed="${on("never")}">Nunca</button><button type="button" data-act="rmend" data-v="count" aria-pressed="${on("count")}">Após X vezes</button><button type="button" data-act="rmend" data-v="date" aria-pressed="${on("date")}">Até uma data</button></div>`;
  if(k==="never") return `<div class="field wide"><span class="rm-flb">Terminar</span>${seg}<span class="hint">Repete até você pausar ou excluir.</span></div>`;
  let ctl="", hint="";
  if(k==="count"){ ctl=`<div class="rm-chips">${RM_ENDN.map(n=>`<button type="button" class="pill" data-act="rmendn" data-v="${n}" aria-pressed="${+e.n===n}">${n} vezes</button>`).join("")}<label class="rm-num"><input type="number" min="1" max="365" inputmode="numeric" data-rm-end="n" value="${esc(e.n)}" aria-label="Quantas vezes"> vezes</label></div>`;
    hint="Só conta quando você marca como feito. Pular ou adiar não gasta uma vez."; }
  else { ctl=`<label class="rm-num rm-endd">Último dia <input type="date" data-rm-end="date" min="${esc(r.next||today())}" value="${esc(e.date||"")}"></label>`;
    hint="Depois desse dia ele para sozinho, mesmo que fique algum por fazer."; }
  return `<div class="field wide"><span class="rm-flb">Terminar</span>${seg}${ctl}${rmPlanBox(r)}<span class="hint">${hint}</span></div>`; }
function rmPlanBox(r){ const e=rmEnd(r); if(!e||!r.next||(e.k==="date"&&!e.date)) return ""; const MAX=6, all=rmPlan(r,60), more=all.length>MAX;
  if(!all.length) return `<div class="rm-plan bad small">O último dia vem antes da próxima vez. Mude uma das duas datas.</div>`;
  const show=more?all.slice(0,MAX-1).concat([all[all.length-1]]):all;
  const pill=(d,i)=>`<span class="rm-pd"><i class="num">${more&&i===MAX-1?all.length:i+1}</i><span>${RM_WD[rmWd(d)].replace(".","")}</span><b class="num">${fmtDate(d,true)}</b></span>`;
  const head=e.k==="count"?`Vai tocar ${all.length===1?"mais 1 vez":"mais "+all.length+" vezes"}`:`Vai tocar ${all.length===1?"1 vez":all.length+(all.length>60?"+":"")+" vezes"}`;
  return `<div class="rm-plan"><span class="small"><b>${head}</b>, se você fizer no dia certo:</span><div class="rm-pds">${show.map((d,i)=>(more&&i===MAX-1?'<span class="rm-pdots" aria-hidden="true">…</span>':"")+pill(d,i)).join("")}<span class="rm-pend">${rsI("ok")}Para</span></div></div>`; }
function rmEndedBox(r){ const e=rmEnd(r)||{}, d=rmEndedOn(r);
  return `<div class="card rm-endbox"><b>Este lembrete terminou${d?" em "+fmtDate(d,true):""}</b><span class="small muted">${e.k==="count"?rmDoneCount(r)+" de "+(+e.n||1)+" feitas. ":""}Ele não toca mais nem avisa no celular. O histórico continua aqui.</span>${S.ro?"":`<div class="toolbar"><button type="button" class="btn sm primary" data-act="rmrestart">Repetir de novo</button></div>`}</div>`; }
/* recomeçar um lembrete encerrado: conta do zero e a próxima vez é hoje */
function rmRestart(r){ const e=rmEnd(r); delete r.ended; r.paused=false; r.next=r.mode==="dias"?(r.days.includes(rmWd(today()))?today():rmNextAfter(r,today())):today();
  if(e){ const span=e.k==="date"&&e.since&&e.date?Math.max(0,rmDiff(e.since.slice(0,10),e.date)):0; r.end=Object.assign({},e,{since:rmStamp()}); if(e.k==="date") r.end.date=rmAdd(r.next,span); } }
function rmDirty(){ return S.modalKind==="rem"&&S.rm&&JSON.stringify(S.rm)!==S.rmOrig; }
function modalRem(){ const r=S.rm, isNew=!r.id, segOn=k=>r.mode===k;
  const pre=isNew?`<div class="field wide"><span class="rm-flb">Prontos</span><div class="rm-chips">${RM_PRONTOS.flatMap(g=>g.items).filter(p=>p.on).map(p=>`<button type="button" class="pill" data-act="rmpre" data-n="${esc(p.n)}">${esc(p.n)}</button>`).join("")}<button type="button" class="pill acc" data-act="rmprontos">Ver todos</button></div></div>`:"";
  const icons=RM_IC.map(k=>`<button type="button" class="rm-icb" data-act="rmicon" data-v="${k}" aria-pressed="${r.icon===k}" aria-label="${RM_ICL[k]}" title="${RM_ICL[k]}">${rmIco(k)}</button>`).join("");
  const intP=RM_INT.map(n=>`<button type="button" class="pill" data-act="rmevery" data-v="${n}" aria-pressed="${+r.every===n}">${n===1?"Todo dia":n+" dias"}</button>`).join("");
  const wd=RM_WD1.map((l,i)=>`<button type="button" class="pill rm-wd" data-act="rmday" data-v="${i}" aria-pressed="${(r.days||[]).includes(i)}" aria-label="${RM_WD[i]}">${l}</button>`).join("");
  const radio=(v,t,s)=>`<label class="rm-opt"><input type="radio" name="rmact" data-rm="act" value="${v}" ${r.act===v?"checked":""}><span><b>${t}</b><span class="small muted">${s}</span></span></label>`;
  const stats=!isNew?(()=>{ const l=r.log||[], dn=l.filter(e=>e.k==="done"); const en=rmEnd(r); return `<div class="rm-stats"><div>${en&&en.k==="count"?`<b class="num">${rmDoneCount(r)} de ${+en.n||1}</b><span>feitas</span>`:`<b class="num">${dn.length}</b><span>${dn.length===1?"vez feita":"vezes feitas"}</span>`}</div><div><b class="num">${dn.length?fmtDate(dn[dn.length-1].d,true):"—"}</b><span>última vez</span></div><div><b class="num">${r.next?fmtDate(r.next,true):"—"}</b><span>próxima</span></div></div>`; })():"";
  const hist=!isNew&&(r.log||[]).length?`<div class="field wide"><span class="rm-flb">Histórico deste lembrete</span><div class="card">${r.log.slice(-6).reverse().map(e=>`<div class="rm-hr"><i class="rm-dot ${e.k}"></i><span><b>${e.k==="done"?"Feito":e.k==="skip"?"Pulado":"Adiado"}</b><span class="small muted"> ${RM_WD[rmWd(e.d)]} ${fmtDate(e.d,true)}${e.t?" às "+e.t:""}</span></span></div>`).join("")}</div></div>`:"";
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow rm-mod" role="dialog" aria-modal="true" aria-label="${isNew?"Novo lembrete":"Editar lembrete"}">
    <div class="mhead"><h2>${isNew?"Novo lembrete":"Editar lembrete"}</h2><button class="btn" data-act="close">Fechar</button></div>
    <form class="mbody" id="remform">${rmEnded(r)&&!isNew?rmEndedBox(r):""}${stats}
      <div class="form">
        ${pre}
        <div class="field wide"><label for="rm-name">Nome</label><input id="rm-name" data-rm="name" required maxlength="60" value="${esc(r.name)}" placeholder="Ex.: Limpar o sump"></div>
        <div class="field wide"><span class="rm-flb">Ícone</span><div class="rm-icons" role="group" aria-label="Ícone">${icons}</div></div>
        <div class="field wide"><span class="rm-flb">Repetir</span>
          <div class="seg rm-seg2" role="group" aria-label="Repetir"><button type="button" data-act="rmmode" data-v="int" aria-pressed="${segOn("int")}">A cada N dias</button><button type="button" data-act="rmmode" data-v="dias" aria-pressed="${segOn("dias")}">Dias da semana</button></div>
          ${r.mode==="dias"?`<div class="rm-wds">${wd}</div><span class="hint">Segue fixo nesses dias, mesmo se você fizer com atraso.</span>`
            :`<div class="rm-chips">${intP}<label class="rm-num"><input type="number" min="1" max="365" inputmode="numeric" data-rm="every" value="${esc(r.every)}" aria-label="Outro intervalo em dias"> dias</label></div><span class="hint">${+r.every===1?"Todo dia.":"A cada "+(+r.every||1)+" dias, contando do dia em que você fizer."}</span>`}</div>
        <div class="field"><label for="rm-next">Próxima vez</label><input id="rm-next" type="date" data-rm="next" value="${esc(r.next)}"></div>
        <div class="field"><label for="rm-time">Horário (opcional)</label><input id="rm-time" type="time" data-rm="time" value="${esc(r.time)}"></div>
        ${rmEndField(r)}
        <div class="field wide"><span class="rm-flb">Ao marcar como feito</span><div class="card rm-opts">
          ${radio("none","Só marcar como feito","Fica no histórico do lembrete.")}
          ${radio("tpa","Registrar uma TPA","Abre “Registrar teste ou TPA” com Fiz TPA marcado.")}
          ${radio("test","Registrar um teste","Abre o formulário do teste. Salvar o teste conclui o lembrete.")}</div>
          ${r.act==="tpa"?`<label class="rm-num rm-sub">Litros de cada TPA <input inputmode="decimal" data-rm="liters" value="${esc(r.liters)}" placeholder="20"></label>`:""}
          ${r.act==="test"?`<div class="rm-chips rm-sub">${PE().map(p=>`<button type="button" class="pill" data-act="rmparam" data-v="${p.k}" aria-pressed="${(r.params||[]).includes(p.k)}">${esc(p.l)}</button>`).join("")}</div><span class="hint">Marque os parâmetros deste teste. Salvar um teste com algum deles também conclui o lembrete.</span>`:""}</div>
        <div class="field wide"><label class="rm-sw"><input type="checkbox" data-rm="panel" ${r.panel!==false?"checked":""}> <span>Mostrar no Painel</span></label></div>
        <div class="field wide"><label for="rm-obs">Observações</label><textarea id="rm-obs" data-rm="obs" placeholder="Ex.: desligar o retorno antes">${esc(r.obs)}</textarea></div>
        ${hist}
      </div>
      <div class="toolbar" style="justify-content:space-between">
        ${isNew?"<span></span>":`<span class="toolbar"><button type="button" class="btn ghost" data-act="rmpause">${r.paused?"Retomar":"Pausar"}</button><button type="button" class="btn ghost danger" data-act="rmdel">${S.confirm.rm?"Toque de novo para excluir":"Excluir"}</button></span>`}
        <button type="submit" class="btn primary" ${S.saving?"disabled":""}>${isNew?"Criar":"Salvar"}</button></div>
    </form></div></div>`; }
function modalRmProntos(){ const P=S.rmp||{}; const have=new Set(rmMine().map(r=>normTxt(r.name)));
  const n=Object.values(P).filter(Boolean).length;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow rm-mod" role="dialog" aria-modal="true" aria-label="Lembretes prontos">
    <div class="mhead"><h2>Lembretes prontos</h2><button class="btn" data-act="close">Fechar</button></div>
    <div class="mbody"><p class="small muted">Marque os que fazem sentido para este aquário. Dá para mudar o intervalo e o ícone de cada um depois.</p>
      ${RM_PRONTOS.map(g=>`<section class="rm-sec"><h3 class="rm-lb">${g.g}</h3><div class="card">${g.items.map(p=>{ const had=have.has(normTxt(p.n)); const r={icon:p.ic,mode:p.mode,every:p.e,days:p.days,act:p.act};
        return `<label class="rm-row rm-pk${had?" had":""}"><input type="checkbox" data-rmp="${esc(p.n)}" ${P[p.n]?"checked":""} ${had?"disabled":""}>${rmBadge(r)}<span class="rm-tx0"><span class="rm-n">${esc(p.n)}</span><span class="rm-m">${had?"Já está nos meus lembretes":rmEveryTxt(r)+(rmActTxt(r)?" · "+rmActTxt(r):"")}</span></span></label>`; }).join("")}</div></section>`).join("")}
      <div class="toolbar rm-stick" style="justify-content:space-between"><span class="small muted">${n} ${n===1?"selecionado":"selecionados"}</span><button type="button" class="btn primary" data-act="rmpadd" ${n&&!S.saving?"":"disabled"}>Adicionar ${n||""}</button></div>
    </div></div></div>`; }
async function rmProntosAdd(){ const P=S.rmp||{}; const names=Object.keys(P).filter(k=>P[k]); if(!names.length||S.saving) return; S.saving=true; renderModal();
  try{ for(const nm of names){ const p=RM_PRONTOS.flatMap(g=>g.items).find(x=>x.n===nm); if(!p) continue; const r=rmBlank(); rmApplyPre(r,p); await rmSave(r); }
    S.saving=false; S.rmp=null; closeModalNow(); toast(names.length===1?"Lembrete adicionado":names.length+" lembretes adicionados"); S.rmTab="pend"; if(location.hash!=="#lembretes") location.hash="#lembretes"; else render(); }
  catch(err){ S.saving=false; renderModal(); toast(errMsg(err),true); } }
async function rmSubmit(){ const r=S.rm; if(!r||S.saving) return; r.name=String(r.name||"").trim(); if(!r.name){ toast("Dê um nome ao lembrete.",true); return; }
  if(r.mode==="dias"&&!(r.days||[]).length){ toast("Marque pelo menos um dia da semana.",true); return; }
  if(r.mode!=="dias"){ const n=parseInt(r.every,10); if(!(n>=1&&n<=365)){ toast("O intervalo vai de 1 a 365 dias.",true); return; } r.every=n; }
  if(!r.next){ toast("Escolha a data da próxima vez.",true); return; }
  if(r.act==="tpa"&&r.liters!==""&&r.liters!=null){ const v=parseNum(r.liters); if(v.bad||!(v.v>0)){ toast("Litros inválidos.",true); return; } r.liters=v.v; }
  if(r.act==="test"&&!(r.params||[]).length){ toast("Marque ao menos um parâmetro do teste.",true); return; }
  const en=rmEnd(r); if(!en) delete r.end;
  else if(en.k==="count"){ const n=parseInt(en.n,10); if(!(n>=1&&n<=365)){ toast("Escolha de 1 a 365 vezes.",true); return; } en.n=n; }
  else { if(!en.date){ toast("Escolha o último dia.",true); return; } if(!rmEnded(r)&&en.date<r.next){ toast("O último dia vem antes da próxima vez.",true); return; } }
  if(en&&!en.since) en.since=rmStamp();
  if(r.ended&&en&&(en.k==="count"?rmLeft(r)>0:en.date>=today())&&r.next){ delete r.ended; }
  const o0=(()=>{ try{ return JSON.parse(S.rmOrig||"{}"); }catch(_){ return {}; } })(), chEnd=JSON.stringify(rmEnd(o0)||null)!==JSON.stringify(en||null);
  S.saving=true; renderModal(); const isNew=!r.id;
  try{ await rmSave(r); if(en&&chEnd&&window.tyUso) tyUso.ev("lembrete_com_fim",en.k); S.saving=false; closeModalNow(); toast(isNew?"Lembrete criado":"Lembrete salvo"); }catch(err){ S.saving=false; renderModal(); toast(errMsg(err),true); } }

/* v-núcleo: convite quando uma aba está vazia (rastreado como convite_vazio) */
function cvCard(o){ return `<div class="card cv-card">${o.t?`<b>${o.t}</b>`:""}<p>${o.p}</p>${S.ro||!o.b?"":`<button type="button" class="btn${o.pri?" primary":""}" data-act="convite" data-v="${o.v}">${o.ic||""}${o.b}</button>`}</div>`; }
function vPainel(){
  if(S.onb&&S.onb.tid) return vOnb(); if(S.onbDone) return vOnbDone();
  const ts = sortedTests(); const last = lastTestRec();
  /* Só o que pede atenção: parâmetros fora do alvo na última leitura (v1.110) */
  const alerts = PE().map(p=>{ const t=latestFor(p); const st=t?status(p,t[p.k],(t.qual||{})[p.k]):"none"; return {p,t,st}; }).filter(x=>x.st==="warn"||x.st==="bad");
  const dir=(p,v)=> v>p.ok[1]?"acima do alvo":v<p.ok[0]?"abaixo do alvo":"";
  const alertHTML = alerts.length ? `<div class="pn-list">${alerts.map(({p,t,st})=>`<a class="card pn-al s-${st}"${S.ro&&!roView("parametros")?"":' href="#parametros"'}><span class="pn-n">${esc(p.l)}${p.u?` <span class="muted small">(${esc(p.u)})</span>`:""}</span><span class="pn-v num">${esc(fmtV(p,t))}</span><span class="pn-m"><span class="chip ${st}">${SLAB[st]}</span> ${dir(p,t[p.k])} · alvo ${esc(p.alvo)}</span>${agoLine(t.date)}</a>`).join("")}</div>`
    : (last ? `<div class="card pn-ok"><span class="pn-tick" aria-hidden="true">✓</span><div><b>Tudo no alvo</b><div class="small muted">Último teste ${fmtDate(last.date)}${agoTxt(last.date)?" · "+agoTxt(last.date):""}</div></div></div>`
             : cvCard({p:"Registre seu primeiro teste e acompanhe a evolução do seu aquário.",b:"Registrar primeiro teste",v:"painel_parametros"}));
  const cnt=list=>{ const o={}; CATS.forEach(k=>o[k.k]=0); list.forEach(c=>{ const k=catOf(c); o[k.k]+=k.qty?qtyOf(c):1; }); return o; };
  const ch=cnt(S.corals), cw=cnt(S.wish||[]);
  const tot=Object.values(ch).reduce((a,b)=>a+b,0), totw=Object.values(cw).reduce((a,b)=>a+b,0);
  const ico=k=>`<span class="wthumb k-${k.k}">${catIcon(k.k)}</span>`;
  const S_=S.ro, cH=!S_||roView("habitantes"), cW=!S_||roView("wishlist");
  const cats = CATS.filter(k=>ch[k.k]>0).map(k=>{ const inner=`${ico(k)}<span class="pn-c"><span class="pn-cn num">${ch[k.k]}</span><span class="pn-cl">${k.l}</span></span>`; return cH?`<button type="button" class="card pn-cat" data-act="gocat" data-v="${k.k}">${inner}</button>`:`<div class="card pn-cat">${inner}</div>`; }).join("");
  const wmini = CATS.filter(k=>cw[k.k]>0).map(k=>cW?`<button type="button" class="pn-mini" data-act="gocat" data-w="1" data-v="${k.k}" aria-label="${k.l} na Wishlist: ${cw[k.k]}">${ico(k)}<span class="num">${cw[k.k]}</span></button>`:`<span class="pn-mini" aria-label="${k.l} na Wishlist: ${cw[k.k]}">${ico(k)}<span class="num">${cw[k.k]}</span></span>`).join("");
  const notes = ts.slice(-3).reverse().filter(t=>t.obs).map(t=>`<div class="card note"><span class="small muted">${fmtDate(t.date)}${t.time?" · "+esc(t.time):""}${dayN(t.date)!=null?" · dia "+dayN(t.date):""}</span><span>${esc(t.obs)}</span></div>`).join("");
  /* v1.176: no link compartilhado o Painel mostra o resumo inteiro; só leva às páginas que o link também mostra */
  const goP=!S.ro||roView("parametros"), goH=!S.ro||roView("habitantes"), goW=!S.ro||roView("wishlist");
  return `
  <section class="sec">
    <div class="sechead"><h2>Painel</h2><div class="toolbar"><button class="btn primary edit" data-act="newtest">Registrar teste ou TPA</button></div></div>
    ${dayN(today())!=null?`<p class="small muted" style="margin:-4px 0 0">Dia ${dayN(today())} desde a ciclagem</p>`:""}
  </section>
  ${onbCard()}${rmCard()}
  <section class="sec pn-two">${lastCards()}</section>
  <section class="sec"><h2>${alerts.length?"Precisa de atenção":"Parâmetros"}</h2>${alertHTML}</section>
  <section class="sec">
    <div class="sechead"><h2>Habitantes</h2><span class="pn-tot num">${tot}</span></div>
    ${tot?`<div class="pn-cats">${cats}</div>`:cvCard({p:S.ro?"Nenhum habitante cadastrado ainda.":"Cadastre os animais que já estão no seu aquário.",b:"Adicionar habitante",v:"painel_habitantes"})}
  </section>
  <section class="sec">
    <div class="sechead"><h2>Wishlist</h2><span class="pn-tot num">${totw}</span></div>
    ${totw?`<div class="card pn-wish"><div class="pn-minis">${wmini}</div>${goW?`<button type="button" class="pn-go" data-act="gowish">Ver Wishlist ›</button>`:""}</div>`:cvCard({p:S.ro?"A Wishlist está vazia.":"Favorite animais na Biblioteca para planejar as próximas compras.",b:"Abrir Biblioteca",ic:IC_BOOK,v:"painel_wishlist"})}
  </section>
  ${notes?`<section class="sec"><h2>Notas recentes</h2><div class="notes">${notes}</div></section>`:""}`;
}

function chartSVG(p, pts){
  if(!pts.length) return `<div class="nodata">Sem medições</div>`;
  const W=320,H=132,L=40,R=12,T=10,B=22;
  const xs=pts.map(a=>a.x); let x0=Math.min(...xs), x1=Math.max(...xs); if(x1-x0<864e5){x0-=864e5*2;x1+=864e5*2;}
  const vs=pts.map(a=>a.v); const dmin=Math.min(...vs), dmax=Math.max(...vs);
  const ok=p.ok; let y0=ok?Math.min(dmin,ok[0]):dmin, y1=ok?Math.max(dmax,ok[1]):dmax; let pad=(y1-y0)*0.18; if(!pad) pad=Math.abs(y1)*0.05||1; y0-=pad; y1+=pad;
  if(dmin>=0 && (!ok||ok[0]>=0) && y0<0) y0 = -(y1)*0.04;
  const sx=x=>L+(x-x0)/(x1-x0)*(W-L-R), sy=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
  const bt=ok?sy(ok[1]):0, bb=ok?sy(ok[0]):0;
  let g=ok?`<rect x="${L}" y="${bt.toFixed(1)}" width="${W-L-R}" height="${Math.max(1.5,bb-bt).toFixed(1)}" fill="var(--band)"/>`:"";
  g+=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--line)"/>`;
  const lab=(v,y)=>`<text x="${L-6}" y="${(y+3).toFixed(1)}" text-anchor="end">${esc(fmt(v,p.d))}</text><line x1="${L}" x2="${W-R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--accent)" stroke-opacity=".35" stroke-dasharray="3 3"/>`;
  if(!ok){ const lab2=(v,y)=>`<text x="${L-6}" y="${(y+3).toFixed(1)}" text-anchor="end">${esc(fmt(v,p.d))}</text>`; g+=lab2(dmax,sy(dmax))+(sy(dmin)-sy(dmax)>=12?lab2(dmin,sy(dmin)):""); }
  else if(bb-bt>=12){ g+=lab(ok[1],bt)+lab(ok[0],bb); } else { g+=lab(ok[1],bt); }
  const path=pts.map((a,i)=>(i?"L":"M")+sx(a.x).toFixed(1)+" "+sy(a.v).toFixed(1)).join(" ");
  g+=`<path d="${path}" fill="none" stroke="var(--ink)" stroke-opacity=".75" stroke-width="1.6"/>`;
  pts.forEach((a,i)=>{ const st=status(p,a.v,a.q); const last=i===pts.length-1; const col=st==="ok"?"var(--ok)":st==="warn"?"var(--warn-fill)":st==="none"?"var(--accent)":"var(--bad)";
    g+=`<circle cx="${sx(a.x).toFixed(1)}" cy="${sy(a.v).toFixed(1)}" r="${last?4.5:2.8}" fill="${last?col:"var(--surface)"}" stroke="${col}" stroke-width="1.6"><title>${fmtDate(a.date)}: ${esc((a.q||"")+fmt(a.v,p.d))}</title></circle>`; });
  const d0=new Date(pts[0].x), d1=new Date(pts[pts.length-1].x); const ds=d=>String(d.getUTCDate()).padStart(2,"0")+"/"+String(d.getUTCMonth()+1).padStart(2,"0");
  g+=`<text x="${sx(pts[0].x).toFixed(1)}" y="${H-6}" text-anchor="${pts.length>1?"start":"middle"}">${ds(d0)}</text>`;
  if(pts.length>1) g+=`<text x="${sx(pts[pts.length-1].x).toFixed(1)}" y="${H-6}" text-anchor="end">${ds(d1)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.l)} ao longo do tempo">${g}</svg>`;
}

function vParametros(){
  const ts=sortedTests();
  if(!ts.length) return `
  <section class="sec">
    <div class="sechead"><h2>Parâmetros</h2></div>
    ${cvCard({t:"Nenhum teste ainda",p:S.ro?"Nenhum teste registrado ainda.":"Registre seu primeiro teste e acompanhe a evolução do seu aquário.",b:"Registrar primeiro teste",pri:1,v:"parametros"})}
  </section>`;
  /* v-núcleo: gráficos só dos parâmetros já medidos (e dos criados por você); o resto fica em "Mostrar mais" */
  const ptsOf=p=>ts.filter(t=>t[p.k]!=null).map(t=>({x:Date.parse(t.date)+minutes(t.time)*6e4, v:+t[p.k], q:(t.qual||{})[p.k], date:t.date}));
  const nunca=PE().filter(p=>!p.mine&&!ptsOf(p).length);
  const charts = PE().filter(p=>S.pMore||!nunca.includes(p)).map(p=>{
    const pts = ptsOf(p);
    const lt=pts[pts.length-1]; const st=lt?status(p,lt.v,lt.q):"none";
    return `<div class="card chart"><button type="button" class="pdots" data-act="ptg" data-k="${p.k}" aria-label="${p.mine?"Editar":"Editar alvo de"} ${esc(p.l)}" title="${p.mine?"Editar parâmetro":"Editar alvo"}">${IC_DOTS}</button><div class="top"><h3>${esc(p.l)}${p.u?` <span class="muted small">(${esc(p.u)})</span>`:""}</h3>
      <span class="v num">${lt?esc((lt.q||"")+fmt(lt.v,p.d)):"—"}</span></div>
      <div class="small muted">${p.ok?`alvo <span class="${p.custom?"tgc":""}">${esc(p.alvo)}</span>`:"sem alvo"} · <span class="chip ${st==="none"?"neutral":st}">${st==="none"&&lt?"Sem alvo":SLAB[st]}</span> · ${pts.length} medições</div>
      ${lt?`<div class="small">${agoLine(lt.date)}</div>`:""}
      ${chartSVG(p,pts)}</div>`; }).join("");
  const vis=PE(), order=pCfg(tankNow()).order.length?vis:["temp","ph","nh3","no2","no3","sg","kh","po4","ca","mg"].map(k=>vis.find(p=>p.k===k)).filter(Boolean).concat(vis.filter(p=>p.mine));
  const rows = ts.slice().reverse().map(t=>`<tr>
     <td class="n">${fmtDate(t.date)}${dayN(t.date)!=null?`<div class="muted small">dia ${dayN(t.date)}</div>`:""}</td><td class="n">${esc(t.time||"")}</td>
     ${order.map(p=>{const st=status(p,t[p.k],(t.qual||{})[p.k]); return `<td class="n ${st!=="none"?"c-"+st:""}">${t[p.k]!=null?esc(fmtV(p,t)):""}</td>`;}).join("")}
     <td class="obs">${t._pend?`<span class="chip pendchip">${t._err?"Não subiu":"Esperando internet"}</span> `:""}${t.tpa?`<span class="chip neutral">TPA · ${esc(String(t.tpaL).replace(".",","))} L</span> `:""}${esc(t.obs||"")}</td>
     <td class="edit${t._pend?" pend":""}"><button class="btn sm ghost" data-act="edittest" data-id="${esc(t.id)}">Editar</button></td></tr>`).join("");
  return `
  <section class="sec">
    <div class="sechead"><h2>Parâmetros</h2><div class="toolbar">${laySeg("parametros")}<button class="btn primary edit" data-act="newtest">Registrar teste ou TPA</button></div></div>
    <div class="tgbar"><p class="small muted" style="margin:0">Faixa azul = alvo. Ponto cheio = última medição, colorido pelo status.</p>
      <span class="toolbar"><button class="btn sm edit" data-act="plist">Editar parâmetros</button><button class="btn sm" data-act="tgpresets" aria-label="Alvos do aquário: ${esc(tgName(curTank()))}">Alvos: ${esc(tgName(curTank()))} ›</button></span></div>
    <div class="charts ${lay("parametros")}">${charts}</div>
    ${nunca.length?`<button type="button" class="pmore" data-act="pmore" aria-expanded="${!!S.pMore}">${S.pMore?"Mostrar menos":`Mostrar mais ${nunca.length} ${nunca.length===1?"parâmetro":"parâmetros"} <span class="small muted">· ainda sem medição</span>`}</button>`:""}
  </section>
  <section class="sec">
    <h2>Histórico de testes</h2>
    <div class="card tablewrap"><table><thead><tr><th>Data</th><th>Hora</th>${order.map(p=>`<th${p.mine?` title="${esc(p.l)}${p.u?" ("+esc(p.u)+")":""}"`:""}>${p.k==="nh3"?"NH₃":p.k==="no2"?"NO₂":p.k==="no3"?"NO₃":p.k==="po4"?"PO₄":esc(p.mine?(p.s||p.l):p.l)}</th>`).join("")}<th>Obs</th><th class="edit"></th></tr></thead>
    <tbody>${rows||`<tr><td colspan="${order.length+4}" class="muted">Nenhum teste registrado.</td></tr>`}</tbody></table></div>
  </section>`;
}

S.layout=(()=>{ try{ return JSON.parse(localStorage.getItem("ty-layout")||"{}"); }catch(e){ return {}; } })();
const lay=v=>S.layout[v]==="list"?"list":"grid";
const IC_GRID='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.2" fill="currentColor"/></svg>';
const IC_LIST='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1.5" y="2" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="2.75" width="8" height="2" rx="1" fill="currentColor"/><rect x="1.5" y="6.25" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="7" width="8" height="2" rx="1" fill="currentColor"/><rect x="1.5" y="10.5" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="11.25" width="8" height="2" rx="1" fill="currentColor"/></svg>';
function laySeg(v){ const m=lay(v); return `<div class="seg lay" role="group" aria-label="Modo de exibição"><button data-act="layout" data-m="grid" aria-pressed="${m==="grid"}" aria-label="Galeria" title="Galeria">${IC_GRID}</button><button data-act="layout" data-m="list" aria-pressed="${m==="list"}" aria-label="Lista" title="Lista">${IC_LIST}</button></div>`; }
const SORTS=[["name","Nome (A–Z)"],["polyps","Pólipos/bocas (mais → menos)"],["added_asc","Entrada no tanque (mais antigo primeiro)"],["added_desc","Entrada no tanque (mais recente primeiro)"],["price_asc","Preço (menor → maior)"],["price_desc","Preço (maior → menor)"]];
const SORTS_W=[["name","Nome (A–Z)"],["prio_desc","Prioridade (alta → baixa)"],["prio_asc","Prioridade (baixa → alta)"],["price_asc","Preço (menor → maior)"],["price_desc","Preço (maior → menor)"]];
const PRIO_N={alta:3,media:2,baixa:1};
const PHOTO_F=[["","Todas"],["blue","Com foto azul"],["white","Com foto branca"],["none","Sem foto"]];
const F_DEFAULT={q:"",sort:"name",group:"",photo:"",cat:"",pmin:"",pmax:"",noprice:false};
S.F=(()=>{ let saved={}; if(!S.ro) try{ saved=JSON.parse(localStorage.getItem("ty-filters")||"{}"); }catch(e){}
  if(!saved.habitantes&&saved.corais) saved.habitantes=saved.corais;
  const mk=k=>{ const o=Object.assign({},F_DEFAULT,saved[k]||{},{q:""}); o.sp=Object.assign({},(saved[k]||{}).sp); return o; }; return {habitantes:mk("habitantes"),wishlist:mk("wishlist")}; })();
if(S.layout&&!S.layout.habitantes&&S.layout.corais) S.layout.habitantes=S.layout.corais;
function saveF(){ if(S.ro) return; try{ const o={}; for(const k of ["habitantes","wishlist"]){ const {q,...rest}=S.F[k]; o[k]=rest; } localStorage.setItem("ty-filters",JSON.stringify(o)); }catch(e){} }
function paidOf(c){ if(c.wish) return null; if(catOf(c).frags){ const t=(c.frags||[]).reduce((a,f)=>a+(+f.price>0?+f.price:0),0); if(t>0) return Math.round(t*100)/100; } const p=parseNum(String(c.paid||"")).v; if(!(p>0)) return null; return catOf(c).qty?Math.round(p*qtyOf(c)*100)/100:p; }
function paidUnit(c){ const p=parseNum(String(c.paid||"")).v; return p>0?p:null; }
function coralPrices(c){ const p=paidOf(c); return p!=null?[p]:[]; }
function priceRng(F){ const a=parseNum(String(F.pmin||"")).v, b=parseNum(String(F.pmax||"")).v; return {a:a>0?a:null,b:b>0?b:null}; }
const brl=n=>"R$ "+(+n).toLocaleString("pt-BR",{minimumFractionDigits:Number.isInteger(+n)?0:2,maximumFractionDigits:2});
function coralPrice(c){ return paidOf(c); }
function hasPhoto(c,f,l){ const ok=id=>!!id&&!isRefPh(c,id); if(f) return ok((f.photos||{})[l])||ok((c.cover||{})[l]); return ok((c.cover||{})[l])||(c.frags||[]).some(x=>ok((x.photos||{})[l])); }
function isLoja(c){ return String(c.origin||"").trim().toLowerCase()==="loja"; }
function oKey(c){ return String(c.origin||"").trim().toLowerCase(); }
function originOpts(list){ const m=new Map(); list.forEach(c=>{ const k=oKey(c); if(!m.has(k)){ const raw=String(c.origin||"").trim(); m.set(k,{k,l:k?(ORIGINS.find(x=>x.toLowerCase()===k)||raw):"Sem origem",names:new Map(),noName:false}); }
  const e=m.get(k), v=String(c.source||"").trim(); if(v){ const nk=normTxt(v); if(!e.names.has(nk)) e.names.set(nk,v); } else e.noName=true; });
  return [...m.values()].sort((a,b)=>(!a.k)-(!b.k)||abc(a.l,b.l)).map(e=>Object.assign(e,{names:[...e.names.entries()].sort((a,b)=>abc(a[1],b[1]))})); }
function fa(F,k){ const v=F[k]; return Array.isArray(v)?v:v?[v]:[]; }
function fixOrigF(F){ const a=fa(F,"store").map(v=>/^(o|s|n):|^__noorig$/.test(v)?v:v==="__none"?"n:loja":"s:loja|"+v); F.store=a; return a; }
function matchOrig1(c,v){ const k=oKey(c), src=normTxt(String(c.source||"").trim()); if(v==="__noorig") return !k;
  const t=v[0], r=v.slice(2); if(t==="o") return k===r; if(t==="n") return k===r&&!src; if(t==="s"){ const i=r.indexOf("|"); return k===r.slice(0,i)&&src===r.slice(i+1); } return true; }
function matchOrig(c,vs){ return !vs.length||vs.some(v=>matchOrig1(c,v)); }
/* ---------- alvos de parâmetros (v1.95) ---------- */
/* v1.101: tela "Alvos do aquário" (tipo no topo + lista dos 10 parâmetros) e editor de um parâmetro (chips, barra, − e +).
   S.tg = {mode:"all", vals:{k:[mín,máx]}, orig} ou {mode:"one", k, lo, hi, ax, hint, from:"all"|null, orig}. O tipo (ttype) é deduzido dos valores. */
const TG_AX={temp:[22,30],sg:[1.02,1.03],ph:[7.6,8.6],kh:[5,14],ca:[320,500],mg:[1150,1500],no3:[0,30],po4:[0,0.4],nh3:[0,0.2],no2:[0,0.2]};
const TG_STEP={temp:.1,sg:.001,ph:.05,kh:.1,ca:5,mg:10,no3:.5,po4:.01,nh3:.01,no2:.01};
const tgP=k=>PARAMS.find(x=>x.k===k);
const tgFmt=(p,v)=>fmt(v,p.d);
function tgSame(a,b){ return Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9; }
function tgVals(t){ const o={}; PARAMS.forEach(p=>{ o[p.k]=effParam(p,t&&t.targets).ok.slice(); }); return o; }
function tgDef(){ const o={}; PARAMS.forEach(p=>o[p.k]=p.ok.slice()); return o; }
function tgType(v){ const pr=TG_PRESETS.find(x=>{ const r=tgResolve(x); return PARAMS.every(p=>tgSame(r[p.k],v[p.k])); }); if(pr) return pr.k; return PARAMS.every(p=>tgSame(PD[p.k],v[p.k]))?"default":"custom"; }
function tgStore(v){ const type=tgType(v), targets={}; PARAMS.forEach(p=>{ if(!tgSame(PD[p.k],v[p.k])) targets[p.k]=v[p.k].slice(); }); return {targets,ttype:type==="default"?"":type}; }
function tgLast(p){ const t=latestFor(p); return t?{v:+t[p.k],q:(t.qual||{})[p.k]||""}:null; }
function tgAxis(k,lo,hi,last){ let [a,b]=TG_AX[k]; [lo,hi].concat(last?[last.v]:[]).forEach(x=>{ if(x<a) a=x; if(x>b) b=x; }); return [a,b]; }
function tgOne(k,rng,from){ const p=tgP(k), last=tgLast(p); const g={mode:"one",k,from,lo:tgFmt(p,rng[0]),hi:tgFmt(p,rng[1]),ax:tgAxis(k,rng[0],rng[1],last),hint:""}; g.orig=g.lo+"|"+g.hi; return g; }
function tgRange(g){ return [numOrNull(g.lo),numOrNull(g.hi)]; }
function tgShowSel(){ [".tg-chips button[aria-pressed=true]",".tg-cards .tg-card[aria-checked=true]"].forEach(q=>{ const c=$(q); if(c&&c.parentNode) c.parentNode.scrollLeft=Math.max(0,c.offsetLeft-c.parentNode.offsetLeft-16); }); }
function openTargets(mode,k){ const t=curTank(); if(!t){ toast("Escolha um aquário primeiro.",true); return; }
  if(mode==="one") S.tg=tgOne(k,tgVals(t)[k],null);
  else { const v=tgVals(t); S.tg={mode:"all",vals:v,orig:JSON.stringify(v)}; }
  S.tgAll=null; S.modalKind="targets"; S.confirm={}; renderModal(); tgShowSel(); }
function tgDirty(){ const g=S.tg; if(!g) return false; return g.mode==="one"?(g.lo+"|"+g.hi)!==g.orig:JSON.stringify(g.vals)!==g.orig; }
function tgPct(ax,v){ return Math.max(0,Math.min(100,(v-ax[0])/(ax[1]-ax[0])*100)); }
function tgStat(p,rng,last){ if(!last) return "none"; return status(effParam(p,{[p.k]:rng}),last.v,last.q); }
function tgVisHTML(g){ const p=tgP(g.k), [lo,hi]=tgRange(g), ok=lo!=null&&hi!=null&&lo<hi, last=tgLast(p), ax=g.ax;
  const L=ok?tgPct(ax,lo):30, H=ok?tgPct(ax,hi):60, st=ok?tgStat(p,[lo,hi],last):"none", u=p.u?" "+p.u:"";
  const ticks=[0,1,2,3,4].map(i=>fmtT(ax[0]+(ax[1]-ax[0])*i/4,p.d)).map(t=>`<span>${t}</span>`).join("");
  return `<div class="tg-bar"><div class="tg-tr" data-k="${p.k}"><div class="tg-band" style="left:${L}%;width:${Math.max(0,H-L)}%"></div>${last?`<i class="tg-pt s-${st}" style="left:${tgPct(ax,last.v)}%"></i>`:""}
    <button type="button" class="tg-h" data-w="lo" style="left:${L}%" aria-label="Mínimo"></button><button type="button" class="tg-h" data-w="hi" style="left:${H}%" aria-label="Máximo"></button></div></div>
    <div class="tg-ticks" aria-hidden="true">${ticks}</div>
    <div class="small muted tg-stat">${last?`Minha última leitura: <b style="color:var(--ink)">${esc((last.q||"")+fmt(last.v,p.d))}${esc(u)}</b> · <span class="chip ${st==="none"?"neutral":st}">${SLAB[st]}</span>`:"Ainda sem leituras deste parâmetro."}</div>`; }
function tgInfoHTML(g){ const p=tgP(g.k), [lo,hi]=tgRange(g); if(lo==null||hi==null||!(lo<hi)) return "Informe um mínimo menor que o máximo."; const e=effParam(p,{[p.k]:[lo,hi]}); const u=p.k==="temp"?" °C":"";
  return `Atenção a partir de ${fmtT(e.w[0],p.d)} e até ${fmtT(e.w[1],p.d)}${u} · Padrão do app: ${esc(p.alvo)}`; }
/* atualiza barra, status e campos sem redesenhar o modal (usado ao digitar, arrastar e nos botões − e +) */
function tgSync(){ const g=S.tg; if(!g||g.mode!=="one") return; const v=$("#tg-vis"); if(v) v.innerHTML=tgVisHTML(g); const i=$("#tg-info"); if(i) i.innerHTML=tgInfoHTML(g);
  [["lo","#tg-lo"],["hi","#tg-hi"]].forEach(([k,id])=>{ const e=$(id); if(e&&(S.tgDrag||document.activeElement!==e)) e.value=g[k]; }); }
function modalTargets(){ const g=S.tg, t=curTank()||{};
  if(g.mode==="one"){ const p=tgP(g.k), u=p.u?` (${esc(p.u)})`:"", [lo,hi]=tgRange(g), okr=lo!=null&&hi!=null&&lo<hi;
    const chips=[{k:"default",l:"Padrão",v:PD[p.k]}].concat(TG_PRESETS.map(x=>({k:x.k,l:x.l,v:tgResolve(x)[p.k]})));
    return `<div class="overlay" data-act="bgclose"><div class="modal narrow tgm" role="dialog" aria-modal="true" aria-label="Alvo de ${esc(p.l)}">
      <div class="mhead"><h2>Alvo de ${esc(p.l)}</h2><button class="btn" data-act="close">${g.from?"Voltar":"Fechar"}</button></div>
      <form class="mbody" id="tgform">
        <div class="tg-sec"><span class="flabel">Predefinições</span>
          <div class="filters tg-chips" role="group" aria-label="Predefinições">${chips.map(c=>`<button type="button" data-act="tgchip" data-v="${c.k}" aria-pressed="${okr&&tgSame([lo,hi],c.v)}">${esc(c.l)}</button>`).join("")}</div>
          <span class="small muted">${g.hint?esc(g.hint):"Toque para preencher só este parâmetro com o valor da predefinição."}</span></div>
        <div class="card tg-vis" id="tg-vis">${tgVisHTML(g)}</div>
        <div class="tg-fields">
          <div class="field"><label for="tg-lo">Mínimo${esc(u)}</label><div class="tg-step"><button type="button" data-act="tgstep" data-w="lo" data-d="-1" aria-label="Diminuir mínimo">−</button><input id="tg-lo" data-tg="lo" inputmode="decimal" autocomplete="off" value="${esc(g.lo)}"><button type="button" data-act="tgstep" data-w="lo" data-d="1" aria-label="Aumentar mínimo">+</button></div></div>
          <div class="field"><label for="tg-hi">Máximo${esc(u)}</label><div class="tg-step"><button type="button" data-act="tgstep" data-w="hi" data-d="-1" aria-label="Diminuir máximo">−</button><input id="tg-hi" data-tg="hi" inputmode="decimal" autocomplete="off" value="${esc(g.hi)}"><button type="button" data-act="tgstep" data-w="hi" data-d="1" aria-label="Aumentar máximo">+</button></div></div>
        </div>
        <span class="small muted" id="tg-info">${tgInfoHTML(g)}</span>
        ${g.from?"":`<div><button type="button" class="btn ghost" data-act="tgpresets">Alvos do aquário inteiro ›</button></div>`}
        <div class="tg-foot"><button type="button" class="btn ghost" data-act="tgreset">Restaurar padrão</button><button type="submit" class="btn primary" ${S.saving?"disabled":""}>${g.from?"Aplicar":"Salvar alvo"}</button></div>
      </form></div></div>`; }
  const type=tgType(g.vals), dirty=tgDirty();
  const cards=[{k:"default",l:"Padrão do app",v:PD}].concat(TG_PRESETS.map(x=>({k:x.k,l:x.l,v:tgResolve(x)})));
  if(type==="custom") cards.push({k:"custom",l:"Pessoal",v:g.vals});
  const rows=PARAMS.map(p=>{ const r=g.vals[p.k], last=tgLast(p), ax=tgAxis(p.k,r[0],r[1],last), st=tgStat(p,r,last), custom=!tgSame(r,PD[p.k]);
    return `<button type="button" class="tg-row" data-act="tgrow" data-k="${p.k}" aria-label="Editar alvo de ${esc(p.l)}"><span class="tg-n">${esc(p.l)}</span>
      <span class="tg-mini"><i class="tg-mb" style="left:${tgPct(ax,r[0])}%;width:${Math.max(2,tgPct(ax,r[1])-tgPct(ax,r[0]))}%"></i>${last?`<u class="tg-pt s-${st}" style="left:${tgPct(ax,last.v)}%"></u>`:""}</span>
      <span class="tg-v num${custom?" tgc":""}">${esc(alvoTxt(p,r[0],r[1]))}</span></button>`; }).join("");
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow tgm" role="dialog" aria-modal="true" aria-label="Alvos do aquário">
    <div class="mhead"><h2>Alvos do aquário</h2><button class="btn" data-act="close">Fechar</button></div>
    <form class="mbody" id="tgform">
      <p class="small muted" style="margin:0">${esc(t.name||"Este aquário")} · escolha um tipo e ajuste o que quiser. Seus testes não mudam.</p>
      <div class="tg-sec"><span class="flabel">Tipo de aquário</span>
        <div class="tg-cards" role="radiogroup" aria-label="Tipo de aquário">${cards.map(c=>`<button type="button" class="tg-card" role="radio" aria-checked="${type===c.k}" data-act="tgtype" data-v="${c.k}"><b>${esc(c.l)}</b><span class="small num">KH ${esc(alvoTxt(tgP("kh"),c.v.kh[0],c.v.kh[1]))}</span><span class="small num">NO₃ ${esc(alvoTxt(tgP("no3"),c.v.no3[0],c.v.no3[1]))}</span></button>`).join("")}</div>
        ${type==="custom"?`<span class="small tgc">Pessoal: meus valores não batem com nenhum tipo.</span>`:`<span class="small muted">Os valores são referências comuns do hobby, não uma regra.</span>`}</div>
      <div class="tg-sec"><span class="flabel">Faixas deste aquário</span><div class="tg-rows">${rows}</div>
        <span class="small muted">Toque numa linha para ajustar. O traço colorido é a sua última leitura.</span></div>
      <div class="tg-foot"><button type="button" class="btn ghost" data-act="tgresetall">Restaurar tudo</button><button type="submit" class="btn primary" ${dirty&&!S.saving?"":"disabled"}>Salvar alvos</button></div>
    </form></div></div>`; }
async function saveTargets(){ const g=S.tg, t=curTank(); if(!g||!t||S.saving) return; let vals;
  if(g.mode==="one"){ const [lo,hi]=tgRange(g);
    if(lo==null||hi==null){ toast("Informe o mínimo e o máximo.",true); return; }
    if(lo<0||hi<0){ toast("Os valores não podem ser negativos.",true); return; }
    if(!(lo<hi)){ toast("O mínimo precisa ser menor que o máximo.",true); return; }
    if(g.from==="all"){ const a=S.tgAll; a.vals[g.k]=[lo,hi]; S.tg=a; S.tgAll=null; renderModal(); return; }
    vals=tgVals(t); vals[g.k]=[lo,hi]; }
  else vals=g.vals;
  const st=tgStore(vals); const d=Object.assign({},t); delete d.id; delete d.position;
  if(Object.keys(st.targets).length||st.ttype){ d.targets=st.targets; d.ttype=st.ttype||"custom"; } else { delete d.targets; delete d.ttype; }
  d.updatedAt=new Date().toISOString(); S.saving=true; renderModal();
  try{ const {error}=await S.sb.from("tanks").upsert({id:t.id,data:d,position:t.position||0,updated_at:d.updatedAt}); if(error) throw error;
    await loadTanks(); toast("Alvos salvos"); S.saving=false; closeModalNow(); }
  catch(e){ toast(errMsg(e),true); S.saving=false; renderModal(); } }
/* arrastar as alças da barra (ponteiro no documento: continua mesmo se a barra for redesenhada) */
document.addEventListener("pointerdown",e=>{ const h=e.target.closest&&e.target.closest(".tg-h"); if(!h||!S.tg||S.tg.mode!=="one") return; const tr=h.parentElement.getBoundingClientRect(); S.tgDrag={w:h.dataset.w,l:tr.left,wd:tr.width}; if(document.activeElement&&document.activeElement.blur) document.activeElement.blur(); e.preventDefault(); });
document.addEventListener("pointermove",e=>{ const d=S.tgDrag, g=S.tg; if(!d||!g||g.mode!=="one") return; const p=tgP(g.k), step=TG_STEP[g.k], [lo,hi]=tgRange(g); if(lo==null||hi==null) return;
  let v=g.ax[0]+Math.max(0,Math.min(1,(e.clientX-d.l)/d.wd))*(g.ax[1]-g.ax[0]); v=+(Math.round(v/step)*step).toFixed(p.d);
  if(d.w==="lo") v=Math.min(v,+(hi-step).toFixed(p.d)); else v=Math.max(v,+(lo+step).toFixed(p.d));
  g[d.w]=tgFmt(p,v); tgSync(); });
const tgEnd=()=>{ S.tgDrag=null; }; document.addEventListener("pointerup",tgEnd); document.addEventListener("pointercancel",tgEnd);
/* ---------- arrastar para reordenar os parâmetros (v1.215, pedido do Álvaro em 15/12) ----------
   Toque: arrastar pela alça ⋮⋮ começa na hora; na linha, segurar 0,35 s e arrastar (mexer o dedo antes disso rola a lista normalmente).
   Mouse: clicar na linha ou na alça e arrastar. Teclado: foco na alça, setas para cima e para baixo.
   A ordem salva continua a mesma lista de chaves (S.pl.order); nada muda no banco. Cada reordenação conta como "reordenou_parametros". */
let plD=null, plPend=null, plNoClick=false;
function plKey(k,to,how){ const g=S.pl; if(!g) return false; const vis=g.order.filter(x=>plDef(x)), i=vis.indexOf(k); if(i<0||to<0||to>=vis.length||to===i) return false;
  const tk=vis[to]; g.order.splice(g.order.indexOf(k),1); const j=g.order.indexOf(tk); g.order.splice(to>i?j+1:j,0,k);
  if(window.tyUso) tyUso.ev("reordenou_parametros",how); return true; }
function plSay(k){ const g=S.pl, vis=g?g.order.filter(x=>plDef(x)):[], p=plDef(k), el=document.getElementById("pl-live"); if(el&&p) el.textContent=`${p.l} agora na posição ${vis.indexOf(k)+1} de ${vis.length}`; }
function plRefocus(k){ const b=document.querySelector(`.pl-grip[data-k="${CSS.escape(k)}"]`); if(b) b.focus({preventScroll:false}); }
function plStart(row,y,how){ const list=row.parentElement, ov=row.closest(".overlay"); if(!list||!ov) return;
  const rows=[...list.children].filter(r=>r.classList.contains("pl-row")), from=rows.indexOf(row); if(from<0) return;
  const sc=ov.scrollTop, rc=rows.map(r=>r.getBoundingClientRect());
  plD={row,list,rows,ov,from,to:from,y0:y,y,sc0:sc,h:rc[from].height,mids:rc.map(r=>r.top+r.height/2+sc),top:rc[0].top+sc,bot:rc[rc.length-1].bottom+sc,how,raf:0};
  row.classList.add("pl-drag"); list.classList.add("pl-dragging"); document.documentElement.classList.add("pl-grabbing");
  if(document.activeElement&&document.activeElement.blur&&!row.contains(document.activeElement)) document.activeElement.blur();
  if(navigator.vibrate){ try{ navigator.vibrate(12); }catch(e){} }
  plMove(); plD.raf=requestAnimationFrame(plAuto); }
function plMove(){ const d=plD; if(!d) return; const sc=d.ov.scrollTop;
  let dy=(d.y-d.y0)+(sc-d.sc0); const mid=d.mids[d.from]; dy=Math.max(d.top-(mid-d.h/2),Math.min(d.bot-(mid+d.h/2),dy));
  const c=mid+dy; let to=d.from;
  for(let i=d.from+1;i<d.rows.length;i++) if(c>=d.mids[i]) to=i;
  for(let i=d.from-1;i>=0;i--) if(c<=d.mids[i]) to=i;
  d.to=to; d.row.style.transform=`translateY(${dy}px) scale(1.02)`;
  d.rows.forEach((r,i)=>{ if(i===d.from) return; const s=(i>d.from&&i<=to)?-d.h:(i<d.from&&i>=to)?d.h:0; r.style.transform=s?`translateY(${s}px)`:""; }); }
/* rolar sozinho quando o dedo chega perto do topo ou do fim da tela */
function plAuto(){ const d=plD; if(!d) return; const r=d.ov.getBoundingClientRect(), hd=d.ov.querySelector(".mhead"), t0=hd?Math.max(r.top,hd.getBoundingClientRect().bottom):r.top, z=56;
  let v=0; if(d.y<t0+z) v=-Math.ceil((t0+z-d.y)/4); else if(d.y>r.bottom-z) v=Math.ceil((d.y-(r.bottom-z))/4);
  if(v){ const b=d.ov.scrollTop; d.ov.scrollTop=b+Math.max(-18,Math.min(18,v)); if(d.ov.scrollTop!==b) plMove(); }
  d.raf=requestAnimationFrame(plAuto); }
function plEnd(drop){ const d=plD; if(!d) return; plD=null; cancelAnimationFrame(d.raf); document.documentElement.classList.remove("pl-grabbing");
  d.rows.forEach(r=>r.style.transform=""); d.row.classList.remove("pl-drag"); d.list.classList.remove("pl-dragging");
  const k=d.row.dataset.k; if(drop&&plKey(k,d.to,d.how)){ renderModal(); plSay(k); } }
document.addEventListener("pointerdown",e=>{ if(S.modalKind!=="plist"||plD||e.button>0) return; const t=e.target, row=t.closest&&t.closest(".pl-row"); if(!row) return;
  const grip=t.closest(".pl-grip"); if(!grip&&t.closest("button,a,input,select,label")) return;
  if(grip){ e.preventDefault(); plStart(row,e.clientY,"arrastar"); plD&&(plD.pid=e.pointerId); return; }
  plPend={row,x:e.clientX,y:e.clientY,pid:e.pointerId,mouse:e.pointerType==="mouse"};
  if(!plPend.mouse) plPend.tm=setTimeout(()=>{ const p=plPend; plPend=null; if(p&&p.row.isConnected){ plStart(p.row,p.y,"arrastar"); if(plD) plD.pid=p.pid; } },350); });
document.addEventListener("pointermove",e=>{ const p=plPend;
  if(p&&e.pointerId===p.pid){ const m=Math.hypot(e.clientX-p.x,e.clientY-p.y);
    if(p.mouse&&m>4){ plPend=null; plStart(p.row,p.y,"arrastar"); if(plD){ plD.pid=e.pointerId; plD.y=e.clientY; plMove(); } }
    else if(!p.mouse){ p.y=e.clientY; if(m>8){ clearTimeout(p.tm); plPend=null; } } return; }
  if(plD&&(plD.pid==null||e.pointerId===plD.pid)){ plD.y=e.clientY; plMove(); e.preventDefault(); } },{passive:false});
const plUp=e=>{ if(plPend&&e.pointerId===plPend.pid){ clearTimeout(plPend.tm); plPend=null; }
  if(plD&&(plD.pid==null||e.pointerId===plD.pid)){ const moved=plD.to!==plD.from||Math.abs(plD.y-plD.y0)>4; plEnd(e.type==="pointerup"); if(moved){ plNoClick=true; setTimeout(()=>plNoClick=false,0); } } };
document.addEventListener("pointerup",plUp); document.addEventListener("pointercancel",plUp);
document.addEventListener("scroll",()=>{ if(plPend){ clearTimeout(plPend.tm); plPend=null; } },true); /* a lista rolou antes do toque longo: era rolagem, não arrastar */
/* enquanto arrasta, a tela não rola nem abre o menu do toque longo */
document.addEventListener("touchmove",e=>{ if(plD&&e.cancelable) e.preventDefault(); },{passive:false});
document.addEventListener("contextmenu",e=>{ if(plD||plPend||(S.modalKind==="plist"&&e.target.closest&&e.target.closest(".pl-row"))) e.preventDefault(); });
document.addEventListener("click",e=>{ if(plNoClick){ plNoClick=false; e.stopPropagation(); e.preventDefault(); } },true);
document.addEventListener("keydown",e=>{ const b=e.target.closest&&e.target.closest(".pl-grip"); if(!b||S.modalKind!=="plist") return;
  if(plD&&e.key==="Escape"){ plEnd(false); e.preventDefault(); return; }
  const g=S.pl, k=b.dataset.k, vis=g?g.order.filter(x=>plDef(x)):[], i=vis.indexOf(k);
  const to=e.key==="ArrowUp"?i-1:e.key==="ArrowDown"?i+1:e.key==="Home"?0:e.key==="End"?vis.length-1:null; if(to==null) return; e.preventDefault();
  if(plKey(k,to,"teclado")){ renderModal(); plRefocus(k); plSay(k); } });
/* campos do teste: os visíveis na ordem do aquário; ocultos só aparecem se este registro já tem valor neles ou ao tocar em "Mostrar ocultos" */
function tFields(t){ const AP=allP(), shown=AP.filter(p=>!p.hid||t[p.k]!=null), rest=AP.filter(p=>p.hid&&t[p.k]==null);
  const fld=(p,hide)=>`<div class="field${hide?" t-hidf":""}"${hide?" hidden":""}><label for="t-${p.k}">${esc(p.l)}${p.u?` (${esc(p.u)})`:""}</label><input id="t-${p.k}" name="${p.k}" inputmode="decimal" autocomplete="off" value="${t[p.k]!=null?esc(((t.qual||{})[p.k]||"")+String(t[p.k]).replace(".",",")):""}"><span class="hint">${p.ok?"alvo "+esc(p.alvo):"sem alvo"}</span></div>`;
  const fi=shown.findIndex(p=>p.mine), head=fi>0&&shown.slice(fi).every(p=>p.mine);
  return shown.map((p,i)=>(head&&i===fi?`<div class="field wide t-subh">Meus parâmetros</div>`:"")+fld(p)).join("")+rest.map(p=>fld(p,true)).join("")
    +(rest.length?`<div class="field wide"><button type="button" class="btn sm ghost" onclick="document.querySelectorAll('.t-hidf').forEach(e=>e.hidden=false);this.parentNode.remove()">Mostrar ocultos (${rest.length})</button></div>`:""); }
/* ---------- editar a lista de parâmetros do aquário (v1.182) ---------- */
function plOpen(){ const t=curTank(); if(!t||S.ro) return; const c=pCfg(t);
  S.pl={order:allP(t).map(p=>p.k), hidden:c.hidden.filter(k=>allP(t).some(p=>p.k===k)), custom:clone(c.custom), addOthers:[], copyAll:false};
  S.pl.orig=JSON.stringify([S.pl.order,S.pl.hidden,S.pl.custom]); S.confirm={}; S.modalKind="plist"; renderModal(); }
const plDirty=()=>!!S.pl&&(JSON.stringify([S.pl.order,S.pl.hidden,S.pl.custom])!==S.pl.orig||S.pl.copyAll||S.pl.addOthers.length>0);
function plDef(k){ return PARAMS.find(p=>p.k===k)||(S.pl&&S.pl.custom.find(c=>c.k===k))||null; }
function modalPList(){ const g=S.pl, t=curTank(); if(!g||!t) return "";
  const vis=g.order.filter(k=>plDef(k)), tot=vis.length;
  const rows=vis.map((k,n)=>{ const p=plDef(k); const mine=/^x_/.test(k), hid=g.hidden.includes(k), u=p.u==="ppm"||p.u==="dKH"||p.u==="°C"||mine?p.u:"";
    return `<li class="pl-row${hid?" off":""}" data-k="${esc(k)}"><button type="button" class="pl-grip" data-k="${esc(k)}" aria-label="Mover ${esc(p.l)}, posição ${n+1} de ${tot}" aria-describedby="pl-help">${IC_GRIP}</button><span class="pl-n">${esc(p.l)}${u?` <span class="muted small">· ${esc(u)}</span>`:""}${mine?` <span class="chip neutral">meu</span>`:""}${hid?` <span class="small muted">oculto</span>`:""}</span>
      <span class="pl-b"><button type="button" class="btn sm ghost" data-act="plhide" data-k="${esc(k)}" aria-pressed="${hid}">${hid?"Mostrar":"Ocultar"}</button>${mine?`<button type="button" class="btn sm" data-act="pledit" data-k="${esc(k)}">Editar</button>`:""}</span></li>`; }).join("");
  const others=(S.tanks||[]).filter(x=>x.id!==t.id).length;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="Parâmetros do aquário">
    <div class="mhead"><h2>Parâmetros do aquário</h2><button class="btn" data-act="close">Fechar</button></div>
    <div class="mbody">
      <p class="small muted" style="margin-top:0">Vale só para <b>${esc(t.name||"este aquário")}</b>. Para mudar a ordem, segure a linha (ou o ⋮⋮) e arraste. Ocultar tira do teste, dos gráficos e do Painel sem apagar o que já foi registrado.</p>
      <span id="pl-help" class="pl-sr">Com o teclado, use as setas para cima e para baixo para mover.</span><span id="pl-live" class="pl-sr" aria-live="polite"></span>
      <ul class="pl-list">${rows}</ul>
      <div class="toolbar" style="margin-top:10px"><button type="button" class="btn" data-act="pladd">+ Adicionar parâmetro</button>
        ${others?`<button type="button" class="btn ghost" data-act="plcopy" aria-pressed="${g.copyAll}">${g.copyAll?"Vai copiar ao salvar ✓":S.confirm.plcopy?"Toque de novo para confirmar":"Copiar esta lista para os outros aquários"}</button>`:""}</div>
      ${g.copyAll?`<p class="small muted">Ao salvar, os outros ${others===1?"aquário recebe":others+" aquários recebem"} esta ordem, os ocultos e os seus parâmetros. Os parâmetros que só existem lá continuam lá.</p>`:""}
      <p class="small muted">Os 10 parâmetros de sempre podem ser ocultados, mas não apagados nem renomeados. Os seus podem ser editados ou apagados no Editar.</p>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="plsave" ${S.saving?"disabled":""}>${S.saving?"Salvando…":"Salvar"}</button></div>
    </div></div></div>`; }
async function tankPut(t,params){ const d=Object.assign({},t); delete d.id; delete d.position; d.params=params; d.updatedAt=new Date().toISOString();
  const {error}=await S.sb.from("tanks").upsert({id:t.id,data:d,position:t.position||0,updated_at:d.updatedAt}); if(error) throw error; }
function plClean(g){ const keys=new Set(PARAMS.map(p=>p.k).concat(g.custom.map(c=>c.k))); const order=g.order.filter(k=>keys.has(k)); keys.forEach(k=>{ if(!order.includes(k)) order.push(k); });
  const isDef=order.join()===PARAMS.map(p=>p.k).concat(g.custom.map(c=>c.k)).join();
  return {custom:g.custom, order:isDef?[]:order, hidden:g.hidden.filter(k=>keys.has(k))}; }
async function plSave(back){ const g=S.pl, t=curTank(); if(!g||!t||S.saving) return; S.saving=true; renderModal();
  try{ const mine=plClean(g); await tankPut(t,mine);
    const others=(S.tanks||[]).filter(x=>x.id!==t.id);
    for(const o of others){ if(!g.copyAll&&!g.addOthers.length) break; const oc=pCfg(o); let custom=oc.custom.slice();
      const put=def=>{ const i=custom.findIndex(c=>c.k===def.k); if(i<0) custom.push(clone(def)); else if(g.copyAll) custom[i]=clone(def); };
      if(g.copyAll){ mine.custom.forEach(put); await tankPut(o,{custom,order:mine.order.length?mine.order.concat(custom.map(c=>c.k).filter(k=>!mine.order.includes(k))):[],hidden:mine.hidden.slice()}); }
      else { g.addOthers.forEach(k=>{ const def=mine.custom.find(c=>c.k===k); if(def) put(def); }); await tankPut(o,Object.assign({},oc,{custom})); } }
    await loadTanks(); S.saving=false; toast(g.copyAll?"Lista salva e copiada":"Parâmetros salvos"); if(back==="test"){ S.pl=null; S.modalKind="test"; renderModal(); } else closeModalNow(); }
  catch(e){ S.saving=false; toast(errMsg(e),true); renderModal(); } }
/* formulário de um parâmetro próprio (novo ou editar) */
function pfOpen(k,from){ if(from==="chart"||!S.pl) plOpen(); const c=k&&S.pl.custom.find(x=>x.k===k);
  S.pf=c?{k:c.k,el:"",l:c.l,s:c.s||"",u:c.u||"",d:Number.isInteger(+c.d)?+c.d:2,lo:c.ok?String(c.ok[0]).replace(".",","):"",hi:c.ok?String(c.ok[1]).replace(".",","):"",others:false,from}
    :{k:null,el:"",l:"",s:"",u:"mg/L",d:2,lo:"",hi:"",others:false,from:from||"plist"};
  S.confirm={}; S.modalKind="pform"; renderModal(); }
function pfRead(){ const f=$("#pform"); if(!f||!S.pf) return; const fd=new FormData(f); ["l","s","u","lo","hi"].forEach(k=>{ if(fd.has(k)) S.pf[k]=String(fd.get(k)||""); }); if(fd.has("d")) S.pf.d=+fd.get("d"); S.pf.others=!!fd.get("others"); }
function modalPForm(){ const f=S.pf, g=S.pl; if(!f||!g) return ""; const isNew=!f.k, have=new Set(g.custom.map(c=>c.k));
  const opts=ELEM.slice().sort((a,b)=>a.l.localeCompare(b.l,"pt")).map(e=>{ const k="x_"+e.s.toLowerCase(); return `<option value="${e.s}" ${f.el===e.s?"selected":""} ${have.has(k)?"disabled":""}>${esc(e.l)} (${e.s})${have.has(k)?" · já na lista":""}</option>`; }).join("");
  const others=(S.tanks||[]).filter(x=>x.id!==S.tank).length;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${isNew?"Adicionar parâmetro":"Editar parâmetro"}">
    <div class="mhead"><h2>${isNew?"Adicionar parâmetro":"Editar parâmetro"}</h2><button class="btn" data-act="pfback">Voltar</button></div>
    <form class="mbody" id="pform"><div class="form">
      ${isNew?`<div class="field wide"><label for="pf-el">Elemento</label><select id="pf-el" data-pf="el"><option value="">Escolha um elemento…</option>${opts}<option value="__o" ${f.el==="__o"?"selected":""}>Outro: digitar nome e unidade</option></select></div>`:""}
      ${!isNew||f.el?`<div class="field"><label for="pf-l">Nome</label><input id="pf-l" name="l" required maxlength="40" value="${esc(f.l)}"></div>
      <div class="field"><label for="pf-s">Sigla (opcional)</label><input id="pf-s" name="s" maxlength="6" value="${esc(f.s)}" placeholder="Sr"></div>
      <div class="field"><label for="pf-u">Unidade</label><input id="pf-u" name="u" maxlength="12" list="pf-ul" value="${esc(f.u)}"><datalist id="pf-ul"><option value="mg/L"><option value="µg/L"><option value="ppm"><option value="ppb"><option value="dKH"></datalist></div>
      <div class="field"><label for="pf-d">Casas decimais</label><select id="pf-d" name="d">${[0,1,2,3].map(n=>`<option value="${n}" ${+f.d===n?"selected":""}>${n}</option>`).join("")}</select></div>
      <div class="field wide"><span class="lbl">Faixa ideal (opcional)</span></div>
      <div class="field"><label for="pf-lo">Mínimo</label><input id="pf-lo" name="lo" inputmode="decimal" autocomplete="off" value="${esc(f.lo)}"></div>
      <div class="field"><label for="pf-hi">Máximo</label><input id="pf-hi" name="hi" inputmode="decimal" autocomplete="off" value="${esc(f.hi)}"></div>`:""}
    </div>
    ${!isNew||f.el?`<p class="small muted">Em branco, o app só registra e desenha o gráfico, sem cor de alerta. O app não sugere faixa sozinho; ao importar um laudo ICP você pode usar a faixa de referência do laboratório.${isNew?"":" Mudar a unidade não converte os valores já registrados."}</p>
    ${isNew&&others?`<label class="tpa-ck"><input type="checkbox" name="others" ${f.others?"checked":""}> Adicionar também nos outros aquários</label>`:""}`:""}
    <div class="toolbar" style="justify-content:space-between;margin-top:10px">
      ${isNew?"<span></span>":`<button type="button" class="btn ghost danger" data-act="pfdel">${S.confirm.pfdel?"Toque de novo para apagar":"Apagar parâmetro"}</button>`}
      <button type="submit" class="btn primary" ${!isNew||f.el?"":"disabled"}>${isNew?"Adicionar":"Pronto"}</button></div>
    ${!isNew&&S.confirm.pfdel?`<p class="small muted">Apagar tira o parâmetro da lista. Os valores já registrados ficam guardados nos testes e voltam se você adicionar o mesmo elemento de novo. Ocultar é o caminho mais seguro.</p>`:""}
    </form></div></div>`; }
function pfSubmit(){ const f=S.pf, g=S.pl; if(!f||!g) return; pfRead();
  const l=f.l.trim(); if(!l){ toast("Informe o nome.",true); return; }
  const a=parseNum(f.lo), b=parseNum(f.hi); if(a.bad||b.bad){ toast("Faixa inválida.",true); return; }
  if((a.v==null)!==(b.v==null)){ toast("Informe o mínimo e o máximo, ou deixe os dois em branco.",true); return; }
  if(a.v!=null&&a.v>b.v){ toast("O mínimo precisa ser menor que o máximo.",true); return; }
  let k=f.k; if(!k){ k=f.el&&f.el!=="__o"?"x_"+f.el.toLowerCase():"x_o"+Date.now().toString(36); if(g.custom.some(c=>c.k===k)){ toast(l+" já está na lista.",true); return; } }
  const def={k,l,s:f.s.trim(),u:f.u.trim(),d:Math.max(0,Math.min(3,+f.d||0)),ok:a.v!=null?[a.v,b.v]:null};
  const i=g.custom.findIndex(c=>c.k===k); if(i>=0) g.custom[i]=def; else { g.custom.push(def); if(!g.order.includes(k)) g.order.push(k); g.hidden=g.hidden.filter(x=>x!==k); if(f.others) g.addOthers.push(k); }
  const from=f.from; S.pf=null; S.confirm={};
  if(from==="chart"){ S.modalKind="plist"; plSave(); return; } S.modalKind="plist"; renderModal(); }
/* v1.213: primeiro uso guiado. Aparece numa conta sem aquário e no aquário "Em planejamento".
   Três passos (tipo, nome e volume, foto), um botão por tela. Nada novo no banco: tudo vai no próprio aquário (tanks.data).
   O tipo escolhido define as faixas ideais sozinho (tgStore). plan:true marca o aquário criado só para guardar a Wishlist de quem ainda planeja;
   onb:true nesse aquário mostra no Painel o card "Criar meu aquário". No fim, "Por onde você quer começar?" e o tour "Conhecer o app". */
const ONB_PLAN="plan", GAL=3.785411784, POL=2.54;
/* medição de uso (uso.js): cada passo conta como "abriu_tela" com o nome do passo; os botões contam sozinhos como "toque" */
function onbEv(d,ev){ try{ if(window.tyUso) tyUso.ev(ev||"abriu_tela",d); }catch(e){} }
const ONB_STEP=["onb_convite","onb_tipo","onb_nome","","onb_foto"];
function onbTypes(){ return TG_PRESETS.map(p=>({k:p.k,l:p.l,d:p.d})).concat([{k:ONB_PLAN,l:"Ainda estou planejando",d:"Você favorita animais e corais agora e cria o aquário quando quiser."}]); }
function onbNew(tid){ const t=tid?S.tanks.find(x=>x.id===tid):null;
  S.onb={step:t?1:0, tid:t?t.id:null, type:"reef", name:t&&!t.plan?t.name||"":"", liters:t&&t.liters!=null?String(t.liters).replace(".",","):"", vu:"l", du:"cm", calc:false, dl:"", dw:"", dh:"", photo:"", light:"", uploads:[]}; }
const ONB_STEPS=[1,2,4];
const onbNum=x=>{ const r=parseNum(x); return r.bad||r.v==null||r.v<=0?null:r.v; };
const onbFmtV=v=>v==null?"":Number(v).toLocaleString("pt-BR",{maximumFractionDigits:v<10?1:0,useGrouping:false});
/* volume bruto do vidro, na unidade escolhida (litros ou galões americanos) */
function onbCalcV(o){ const a=onbNum(o.dl), b=onbNum(o.dw), c=onbNum(o.dh); if(a==null||b==null||c==null) return null;
  const k=o.du==="in"?POL:1, L=a*k*b*k*c*k/1000; return o.vu==="gal"?L/GAL:L; }
function onbHead(){ const o=S.onb, i=ONB_STEPS.indexOf(o.step)+1, n=ONB_STEPS.length;
  return `<div class="onb-top"><button type="button" class="btn onb-back" data-act="onbback" aria-label="Voltar">‹</button><span class="small muted">Passo ${i} de ${n}</span><span class="onb-sp"></span></div>
  <div class="onb-bar" aria-hidden="true">${ONB_STEPS.map((_,j)=>`<span class="${j<i?"on":""}"></span>`).join("")}</div>`; }
function onbCta(act,label,sec){ return `<div class="onb-cta"><button type="button" class="btn primary onb-go" data-act="${act}" ${S.saving?"disabled":""}>${label}</button>${sec||""}</div>`; }
function onbSeg(act,cur,opts,lab){ return `<div class="onb-seg onb-seg-sm" role="radiogroup" aria-label="${lab}">${opts.map(([k,l])=>`<button type="button" role="radio" aria-checked="${cur===k}" data-act="${act}" data-v="${k}">${l}</button>`).join("")}</div>`; }
function vOnb(){ if(!S.onb) onbNew(); const o=S.onb; let body="";
  if(o.seen!==o.step){ o.seen=o.step; onbEv(ONB_STEP[o.step]+(o.tid?"_plan":"")); }
  if(o.step===0) return `<section class="sec onb onb-c">
    <div class="onb-mid"><span class="onb-ic" aria-hidden="true">🐠</span><h1>Vamos criar o seu reef</h1></div>
    ${onbCta("onbnext","Começar")}</section>`;
  const ty=onbTypes().find(x=>x.k===o.type)||onbTypes()[0];
  if(o.step===1){ body=`<h1>Que tipo de aquário é?</h1>
    <div class="field"><label for="onb-type">Tipo</label><select id="onb-type" data-onb="type">${onbTypes().filter(x=>!(o.tid&&x.k===ONB_PLAN)).map(x=>`<option value="${x.k}" ${x.k===o.type?"selected":""}>${esc(x.l)}</option>`).join("")}</select>
    <span class="hint">${esc(ty.d)}</span></div>
    ${o.type===ONB_PLAN?"":`<p class="small muted onb-tip">O tipo define os parâmetros ideais do aquário. Dá para mudar depois em Parâmetros.</p>`}`;
    return `<section class="sec onb">${onbHead()}<div class="onb-body">${body}</div>${o.type===ONB_PLAN?onbCta("onbplan","Explorar a biblioteca"):onbCta("onbnext","Continuar")}</section>`; }
  if(o.step===2){ const U=o.du==="in"?"pol":"cm";
    const dim=(k,l)=>`<div class="field"><label for="onb-${k}">${l}</label><div class="onb-suf"><input id="onb-${k}" data-onb="${k}" inputmode="decimal" autocomplete="off" value="${esc(o[k])}"><span class="onb-du">${U}</span></div></div>`;
    body=`<h1>Como ele se chama e qual o volume?</h1>
    <div class="field"><label for="onb-name">Nome</label><input id="onb-name" data-onb="name" maxlength="60" autocomplete="off" value="${esc(o.name)}" placeholder="Display, Nano, Mudário…"></div>
    <div class="field"><div class="onb-lrow"><label for="onb-l">Volume</label>${onbSeg("onbvu",o.vu,[["l","Litros"],["gal","Galões"]],"Unidade do volume")}</div>
      <div class="onb-suf"><input id="onb-l" data-onb="liters" inputmode="decimal" autocomplete="off" value="${esc(o.liters)}"><span>${o.vu==="gal"?"galões":"litros"}</span></div></div>
    ${o.calc?`<div class="card onb-calc"><div class="onb-lrow"><span class="onb-lb">Medidas do vidro</span>${onbSeg("onbdu",o.du,[["cm","cm"],["in","pol"]],"Unidade das medidas")}</div>
      <div class="onb-dims">${dim("dl","Comprimento")}${dim("dw","Largura")}${dim("dh","Altura")}</div>
      <p class="small muted">O volume acima é calculado sozinho. Rocha e areia ocupam uns 15% a 20% dele, então você pode diminuir o número.</p></div>`
    :`<button type="button" class="btn ghost onb-link" data-act="onbcalc">Calcular pelas medidas</button>`}`;
    return `<section class="sec onb">${onbHead()}<div class="onb-body">${body}</div>${onbCta("onbnext","Continuar")}</section>`; }
  const L=[["blue","Azul"],["white","Branca"],["ref","Da internet"]];
  body=`<h1>Que tal adicionar uma foto do seu reef agora?</h1>
    ${o.photo?`<div class="onb-ph"><img data-pid="${esc(o.photo)}" src="${esc(imgURL(o.photo))}" alt="Foto escolhida do aquário"><button type="button" class="btn sm" data-act="onbphoto">Trocar foto</button></div>
    <div class="field"><span class="onb-lb" id="onb-luz">Como está a luz nesta foto?</span><div class="onb-seg" role="radiogroup" aria-labelledby="onb-luz">${L.map(([k,l])=>`<button type="button" role="radio" aria-checked="${o.light===k}" data-act="onblight" data-v="${k}"><span class="dot ${k}"></span>${l}</button>`).join("")}</div></div>`
    :`<button type="button" class="onb-pick" data-act="onbphoto"><span aria-hidden="true">📷</span>Escolher foto</button>`}`;
  return `<section class="sec onb">${onbHead()}<div class="onb-body">${body}</div>${onbCta("onbcreate",o.tid?"Salvar meu aquário":"Criar meu aquário",`<button type="button" class="btn ghost onb-skip" data-act="onbskip">Pular</button>`)}</section>`; }
/* fim: "Por onde você quer começar?" */
function vOnbDone(){ const d=S.onbDone||{}; if(!d.seen){ d.seen=1; onbEv("onb_pronto"); }
  const op=(a,ic,t,s)=>`<button type="button" class="card onb-opt" data-act="${a}"><span class="onb-oi" aria-hidden="true">${ic}</span><span class="onb-ot"><b>${t}</b><span class="small muted">${s}</span></span><span class="onb-ar" aria-hidden="true">›</span></button>`;
  return `<section class="sec onb">
    <div class="onb-done"><span class="onb-ic ok sm" aria-hidden="true">✓</span><p class="muted">${esc(d.name||"Seu aquário")} está pronto.</p><h1>Por onde você quer começar?</h1></div>
    <div class="onb-opts">
      ${op("onbtest","🧪","Registrar meu primeiro teste","Anote os parâmetros da água de hoje.")}
      ${op("onbhab","🪸","Cadastrar meu primeiro habitante","Um coral, peixe ou invertebrado que já está no aquário.")}
      ${op("onblib","📖","Conhecer novos animais","Veja a biblioteca e guarde os favoritos na Wishlist.")}
      ${op("onbtour","🧭","Conhecer o app","Um passeio rápido pelas telas principais.")}
    </div>
    <div class="onb-cta"><button type="button" class="btn ghost onb-skip" data-act="onbdone">Agora não</button></div></section>`; }
/* card do Painel só no aquário "Em planejamento": criar o aquário de verdade quando ele existir (as abas vazias já convidam para o resto) */
function onbCard(){ const t=curTank(); if(!t||!t.plan||!t.onb||S.ro) return "";
  return `<section class="sec"><div class="card onb-next"><button type="button" class="onb-nx" data-act="onbstart"><span><span class="small onb-k">Próximo passo</span><b>Criar meu aquário</b><span class="small muted">Quando o aquário existir, preencha os dados dele.</span></span><span class="onb-ar" aria-hidden="true">›</span></button>
    <button type="button" class="btn ghost onb-x" data-act="onbhide" aria-label="Esconder próximo passo">✕</button></div></section>`; }
function onbTankData(t){ const d=Object.assign({},t||{}); delete d.id; delete d.position; return d; }
async function onbPatch(id,patch){ const t=S.tanks.find(x=>x.id===id); if(!t) return; const d=Object.assign(onbTankData(t),patch,{updatedAt:new Date().toISOString()});
  Object.keys(d).forEach(k=>{ if(d[k]===undefined) delete d[k]; });
  const {error}=await S.sb.from("tanks").update({data:d,updated_at:d.updatedAt}).eq("id",id); if(error) throw error; }
function onbDrop(keep){ const o=S.onb; if(!o) return; const up=(o.uploads||[]).filter(x=>x&&x!==keep); if(up.length&&S.sb) S.sb.storage.from("photos").remove(up).catch(()=>{}); o.uploads=[]; }
function onbGoPainel(){ if(S.view!=="painel"){ history.replaceState(null,"",location.pathname+location.search+"#painel"); S.view="painel"; } }
/* volume digitado, sempre guardado em litros */
function onbLiters(o){ const v=onbNum(o.liters); if(v==null) return null; return +(o.vu==="gal"?v*GAL:v).toFixed(1); }
async function onbSave(withPhoto){ const o=S.onb; if(!o||S.saving) return;
  if(withPhoto&&o.photo&&!o.light){ toast("Escolha a luz da foto: azul, branca ou da internet.",true); return; }
  const name=String(o.name||"").trim()||"Meu reef";
  const cur=o.tid?S.tanks.find(x=>x.id===o.tid):null;
  const d=Object.assign(cur?onbTankData(cur):{dims:{l:null,w:null,h:null},startedAt:""},{name,liters:onbLiters(o),updatedAt:new Date().toISOString()});
  delete d.plan; delete d.onb; delete d.targets; delete d.ttype;
  if(o.calc){ const k=o.du==="in"?POL:1, cm=x=>{ const v=onbNum(x); return v==null?null:+(v*k).toFixed(1); }; const dm={l:cm(o.dl),w:cm(o.dw),h:cm(o.dh)}; if(dm.l&&dm.w&&dm.h) d.dims=dm; }
  const pr=TG_PRESETS.find(p=>p.k===o.type); if(pr){ const st=tgStore(tgResolve(pr)); d.targets=st.targets; d.ttype=st.ttype; }
  if(withPhoto&&o.photo){ d.photo=o.photo; d.photoLight=o.light; }
  const id=o.tid||rid("k"); const pos=cur?cur.position||0:(S.tanks.reduce((m,t)=>Math.max(m,t.position||0),-1)+1);
  S.saving=true; render();
  try{ const {error}=await S.sb.from("tanks").upsert({id,data:d,position:pos,updated_at:d.updatedAt}); if(error) throw error;
    if(cur&&cur.photo&&d.photo&&cur.photo!==d.photo) trashPhotos([{path:cur.photo,kind:"tank",ref_id:id,ref_name:name}]);
    onbDrop(d.photo); S.onb=null; S.onbDone={name}; S.saving=false;
    onbEv(withPhoto&&d.photo?"onb_foto_enviada":"onb_foto_pulada");
    onbEv("onb_criou_"+o.type); if(o.calc) onbEv("onb_volume_medidas"); if(o.vu==="gal") onbEv("onb_volume_galoes");
    onbGoPainel(); await loadTanks(); setTank(id);
  }catch(e){ S.saving=false; toast(errMsg(e),true); render(); } }
function onbLib(ini){ S.lib=Object.assign(S.lib||{cat:"",q:"",reef:false,mine:false},{ini:!!ini,fit:false,n:LIB_PAGE}); location.hash="#biblioteca"; }
Object.assign(A,{
  onbnext(){ const o=S.onb; if(!o) return;
    if(o.step===2){ const r=parseNum(o.liters); if(r.bad||(r.v!=null&&r.v<=0)){ toast("Volume inválido. Deixe em branco se ainda não souber.",true); return; } }
    if(o.step===0) o.step=1; else o.step=ONB_STEPS[ONB_STEPS.indexOf(o.step)+1]||4;
    if(o.step===2&&!o.name) o.name="Meu reef";
    render(); window.scrollTo(0,0); },
  onbback(){ const o=S.onb; if(!o) return; const i=ONB_STEPS.indexOf(o.step);
    if(i<=0){ if(o.tid){ onbDrop(); S.onb=null; } else o.step=0; } else o.step=ONB_STEPS[i-1]; render(); },
  onbcalc(){ const o=S.onb; if(!o) return; o.calc=true; render(); const f=document.getElementById("onb-dl"); if(f) f.focus(); },
  onbvu(el){ const o=S.onb; if(!o||o.vu===el.dataset.v) return; const v=onbNum(o.liters);
    o.vu=el.dataset.v; if(v!=null) o.liters=onbFmtV(o.vu==="gal"?v/GAL:v*GAL); render(); },
  onbdu(el){ const o=S.onb; if(!o||o.du===el.dataset.v) return; const k=el.dataset.v==="in"?1/POL:POL;
    ["dl","dw","dh"].forEach(f=>{ const v=onbNum(o[f]); if(v!=null) o[f]=Number(v*k).toLocaleString("pt-BR",{maximumFractionDigits:el.dataset.v==="in"?2:1,useGrouping:false}); });
    o.du=el.dataset.v; render(); },
  async onbphoto(){ const o=S.onb; if(!o) return; const id=await uploadPhoto(4/3); if(!id||!S.onb) return; o.uploads.push(id); o.photo=id; o.light=""; render();
    const l=await askLight(); if(l&&S.onb){ S.onb.light=l; render(); } },
  onblight(el){ if(!S.onb) return; S.onb.light=el.dataset.v; render(); },
  onbcreate(){ onbSave(true); },
  onbskip(){ onbSave(false); },
  async onbplan(){ if(S.saving) return; const id=rid("k"); const now=new Date().toISOString();
    const d={name:"Em planejamento",dims:{l:null,w:null,h:null},liters:null,startedAt:"",photo:"",plan:true,onb:true,updatedAt:now};
    S.saving=true; render();
    try{ const {error}=await S.sb.from("tanks").upsert({id,data:d,position:S.tanks.reduce((m,t)=>Math.max(m,t.position||0),-1)+1,updated_at:now}); if(error) throw error;
      onbEv("onb_planejando"); onbDrop(); S.onb=null; S.saving=false; await loadTanks(); setTank(id,true); applyTank();
      onbLib(false); toast("Toque no coração para guardar na Wishlist.");
    }catch(e){ S.saving=false; toast(errMsg(e),true); render(); } },
  onbstart(){ const t=curTank(); if(!t) return; onbNew(t.id); render(); window.scrollTo(0,0); },
  onbtest(){ S.onbDone=null; render(); A.newtest(); },
  onbhab(){ S.onbDone=null; render(); A.newcoral(); },
  onblib(){ S.onbDone=null; onbLib(false); },
  onbtour(){ S.onbDone=null; render(); window.scrollTo(0,0); odNeed("tour").then(()=>requestAnimationFrame(()=>tourStart()),odFail); },
  onbdone(){ S.onbDone=null; render(); },
  async onbhide(){ const t=curTank(); if(!t) return; try{ await onbPatch(t.id,{onb:false}); await loadTanks(); }catch(e){ toast(errMsg(e),true); } },
});
document.addEventListener("input",e=>{ const k=e.target.dataset&&e.target.dataset.onb; if(!k||!S.onb) return; const o=S.onb; o[k]=e.target.value;
  if(k==="type") render();
  else if(k==="dl"||k==="dw"||k==="dh"){ const v=onbCalcV(o); if(v!=null){ o.liters=onbFmtV(v); const f=document.getElementById("onb-l"); if(f) f.value=o.liters; } } });
document.addEventListener("change",e=>{ const k=e.target.dataset&&e.target.dataset.onb; if(k!=="type"||!S.onb) return; S.onb.type=e.target.value; render(); });
["tournext","tourskip","onbtour","onbdone","onbcalc","onbvu","onbdu"].forEach(k=>OFF_OK.add(k));
