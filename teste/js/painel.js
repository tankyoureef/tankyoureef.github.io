"use strict";
/* ---------- lembretes (v1.179, etapa 1: só dentro do app) ----------
   Tabela reminders (mesmo formato de tests): data = {name, icon, mode:"int"|"dias", every, days:[0-6], next:"AAAA-MM-DD", time, act:"none"|"tpa"|"test", liters, params:[], panel, paused, obs, log:[{d,t,k,prev,tid}]}
   Feito ou pulado: o próximo conta a partir do dia em que foi feito (atrasos não se acumulam). Por dias da semana: o próximo dia marcado. */
const RM_IC=["drop","chem","tank","flow","temp","sun","care","corais","peixes","invert","alga","wild"];
const RM_ICL={drop:tt("Gota"),chem:tt("Frasco de teste"),tank:tt("Aquário"),flow:tt("Fluxo de água"),temp:tt("Raio"),sun:tt("Sol"),care:tt("Coração"),corais:tt("Corais"),peixes:tt("Peixes"),invert:tt("Invertebrados"),alga:tt("Alga"),wild:tt("Globo")};
const RM_INT=[1,2,3,7,14,30,60];
const RM_PRONTOS=[
  {g:tt("Água"),items:[{n:tt("TPA"),ic:"drop",e:14,act:"tpa",l:20,on:1},{n:tt("Repor o reservatório do topoff"),ic:"drop",e:7,on:1},{n:tt("Conferir a salinidade"),ic:"chem",e:7,act:"test",p:["sg"]}]},
  {g:tt("Testes"),items:[{n:tt("Testar KH"),ic:"chem",e:3,act:"test",p:["kh"],on:1},{n:tt("Testar Ca e Mg"),ic:"chem",e:7,act:"test",p:["ca","mg"]},{n:tt("Testar NO3 e PO4"),ic:"chem",e:7,act:"test",p:["no3","po4"]}]},
  {g:tt("Limpeza"),items:[{n:tt("Limpar o vidro"),ic:"tank",e:3,on:1},{n:tt("Limpar o sump"),ic:"flow",e:30},{n:tt("Limpar tampa e luminária (sal)"),ic:"sun",e:14}]},
  {g:tt("Filtragem"),items:[{n:tt("Trocar os filter socks"),ic:"flow",e:3,on:1},{n:tt("Limpar o copo do skimmer"),ic:"flow",e:7,on:1},{n:tt("Trocar o carvão ativado"),ic:"flow",e:30},{n:tt("Trocar o GFO"),ic:"flow",e:30},{n:tt("Podar a chaeto do refúgio"),ic:"alga",e:14}]},
  {g:tt("Equipamentos"),items:[{n:tt("Limpar bombas de circulação e retorno"),ic:"temp",e:90},{n:tt("Calibrar a sonda de pH"),ic:"chem",e:30},{n:tt("Calibrar o refratômetro"),ic:"chem",e:30},{n:tt("Trocar pré-filtros do RO/DI"),ic:"drop",e:90}]},
  {g:tt("Corais e dosagem"),items:[{n:tt("Alimentar os corais"),ic:"corais",mode:"dias",days:[1,5]},{n:tt("Repor os recipientes da dosadora"),ic:"drop",e:30},{n:tt("Dosagem manual"),ic:"drop",e:1}]}];
function rmIco(k){ return CAT_ICON[k]?catIcon(k):rsI(RS_IC[k]?k:"drop"); }
function rmBadge(r,muted){ return `<span class="rm-bd${muted?" mu":""}" aria-hidden="true">${rmIco(r.icon||"drop")}</span>`; }
function rmAdd(iso,n){ const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function rmDiff(a,b){ return Math.round((Date.parse(b+"T12:00:00")-Date.parse(a+"T12:00:00"))/864e5); } /* dias de a até b */
function rmWd(iso){ return new Date(iso+"T12:00:00").getDay(); }
function rmNow(){ const d=new Date(); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
/* próximo dia depois de "from" (o dia em que foi feito) */
function rmNextAfter(r,from){ if(r.mode==="dias"){ const ds=(r.days||[]).length?r.days:[rmWd(from)]; for(let i=1;i<=7;i++){ const d=rmAdd(from,i); if(ds.includes(rmWd(d))) return d; } return rmAdd(from,7); }
  return rmAdd(from,Math.max(1,+r.every||1)); }
function rmEveryTxt(r){ if(r.mode==="dias"){ const ds=(r.days||[]).slice().sort(); return ds.length===7?tt("Todo dia"):ds.length?ds.map(i=>tWd(i,"short")).join(", ").replace(/^./,c=>c.toUpperCase()):tt("Sem dia marcado"); }
  const n=Math.max(1,+r.every||1); return n===1?tt("Todo dia"):tt("A cada {n} dias",{n:tNum(n)}); }
function rmActTxt(r){ return r.act==="tpa"?tt("registra a TPA"):r.act==="test"?tt("registra o teste"):""; }
/* v1.222: lembrete com fim. r.end={k:"count"|"date", n, date:"AAAA-MM-DD", since:"AAAA-MM-DDTHH:MM"} (sem end = repete sempre).
   Por vezes: só "feito" conta, a partir de since. Por data: depois do último dia ele para. Ao acabar, r.ended={d,why} e r.next fica vazio (o servidor para de avisar). */
function rmEnd(r){ const e=r&&r.end; return e&&(e.k==="count"||e.k==="date")?e:null; }
function rmStamp(){ const d=new Date(); return today()+"T"+rmNow()+":"+String(d.getSeconds()).padStart(2,"0"); }
function rmDoneCount(r){ const e=rmEnd(r), s=(e&&e.since)||""; return (r.log||[]).filter(x=>x.k==="done"&&(x.s||(x.d+"T"+(x.t||"00:00")))>=s).length; }
function rmLeft(r){ const e=rmEnd(r); return e&&e.k==="count"?Math.max(0,(+e.n||1)-rmDoneCount(r)):null; }
function rmEnded(r){ if(r.ended) return true; const e=rmEnd(r); return !!e&&e.k==="date"&&!!e.date&&e.date<today(); }
function rmEndedOn(r){ return r.ended?r.ended.d:(rmEnd(r)||{}).date||""; }
function rmIsLast(r){ const e=rmEnd(r); if(!e||rmEnded(r)||!r.next) return false; return e.k==="count"?rmLeft(r)===1:rmNextAfter(r,r.next)>e.date; }
function rmEndTxt(r){ const e=rmEnd(r); if(!e) return ""; if(e.k==="count") return tt("{a} de {b} feitas",{a:rmDoneCount(r),b:+e.n||1}); return tt("até {d}",{d:fmtDate(e.date,true)}); }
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
function rmWhen(r){ const s=rmState(r); if(s.k==="late") return {t:ttn(s.n,"Atrasado {n} dia","Atrasado {n} dias"),c:"bad"}; if(s.k==="today") return {t:r.time?tt("Hoje às {h}",{h:r.time}):tt("Hoje"),c:"warn"};
  if(s.k==="soon") return {t:s.n===1?tt("Amanhã"):tt("Em {n} dias",{n:tNum(s.n)}),c:"neutral"}; if(s.k==="paused") return {t:tt("Pausado"),c:"neutral"}; if(s.k==="ended") return {t:tt("Encerrado"),c:"neutral"}; return {t:r.next?fmtDate(r.next,true):tt("Sem data"),c:"neutral"}; }
function rmCk(r,done){ const lab=done?tt("Desfazer: {n}",{n:r.name}):tt("Marcar como feito: {n}",{n:r.name});
  return `<button type="button" class="rm-ck edit${done?" on":""}" data-act="${done?"rmundo":"rmdone"}" data-id="${esc(r.id)}" aria-label="${esc(lab)}"><span aria-hidden="true">${done?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>':""}</span></button>`; }
function rmRow(r,o){ o=o||{}; const done=!!o.done, w=rmWhen(r);
  const meta=done?(rmLast(r).t?tt("Feito hoje às {h}",{h:rmLast(r).t}):tt("Feito hoje"))+(r.ended&&r.ended.d===today()?" · "+tt("era a última"):rmEnd(r)&&rmEnd(r).k==="count"?" · "+rmEndTxt(r):""):o.meta!=null?o.meta:(o.showWhen&&w.c!=="neutral"?`<span class="rm-${w.c}">${w.t}</span>`:rmMeta(r));
  const right=o.right!=null?o.right:done?"":(o.chip?`${rmIsLast(r)?`<span class="chip rm-last">${tt("última vez")}</span>`:""}<span class="chip ${w.c}">${o.chip===true?w.t:o.chip}</span>`:"");
  return `<div class="rm-row${done?" done":""}">${o.noCk?"":rmCk(r,done)}${rmBadge(r,done||r.paused)}<button type="button" class="rm-tx" data-act="rmedit" data-id="${esc(r.id)}"><span class="rm-n">${esc(r.name)}</span><span class="rm-m">${meta}</span></button>${right}${o.tools&&!S.ro?rmTools(r):""}</div>`; }
function rmTools(r){ const del=S.rmqDel===r.id;
  const pz=r.paused?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
  return `<span class="rm-tools edit"><button type="button" class="rm-ib" data-act="rmqpause" data-id="${esc(r.id)}" aria-label="${r.paused?tt("Retomar {n}",{n:esc(r.name)}):tt("Pausar {n}",{n:esc(r.name)})}" title="${r.paused?tt("Retomar"):tt("Pausar")}">${pz}</button>`
    +`<button type="button" class="rm-ib del${del?" conf":""}" data-act="rmqdel" data-id="${esc(r.id)}" aria-label="${del?tt("Toque de novo para excluir {n}",{n:esc(r.name)}):tt("Excluir {n}",{n:esc(r.name)})}" title="${tt("Excluir")}">${del?tt("Excluir?"):aIco("trash")}</button></span>`; }
/* card do Painel: recolhido mostra só o atrasado há mais tempo; o toque no título abre e fecha (fica lembrado neste aparelho) */
function rmCard(){ if(S.ro||!S.remsReady) return ""; const mine=rmMine(); const act=mine.filter(r=>!r.paused&&r.panel!==false);
  if(!mine.length) return S.remsErr?"":`<section class="sec"><div class="card rm-empty"><span class="rm-bd" aria-hidden="true">${rmIco("drop")}</span><div><b>${tt("Lembretes")}</b><div class="small muted">${tt("TPA, testes e limpezas no dia certo.")}</div></div><a class="btn sm edit" href="#lembretes">${tt("Criar")}</a></div></section>`;
  const pend=rmPending(act), doneT=act.filter(r=>rmDoneToday(r)&&!pend.includes(r));
  if(!pend.length){ const nx=act.filter(r=>r.next).sort((a,b)=>a.next<b.next?-1:1)[0];
    return `<section class="sec"><a class="card rm-slim" href="#lembretes"><span class="rm-bd ok" aria-hidden="true">${rsI("ok")}</span><span class="rm-tx0"><b>${tt("Nada para hoje")}</b><span class="small muted">${nx?(rmDiff(today(),nx.next)===1?tt("{r} amanhã",{r:esc(nx.name)}):tt("{r} em {n} dias",{r:esc(nx.name),n:tNum(rmDiff(today(),nx.next))})):tt("Nenhum lembrete ativo")}</span></span><span class="rm-cv" aria-hidden="true">${aIco("chev")}</span></a></section>`; }
  const open=!!S.rmOpen, late=pend.filter(r=>rmState(r).k==="late").length, hoje=pend.length-late;
  const chips=(late?`<span class="chip bad">${ttn(late,"{n} atrasado","{n} atrasados")}</span>`:"")+(hoje?`<span class="chip warn">${tt("{n} hoje",{n:tNum(hoje)})}</span>`:"");
  const first=pend[0], rest=pend.slice(1), more=rest.length;
  const soon=act.filter(r=>rmState(r).k==="soon").sort((a,b)=>a.next<b.next?-1:1).slice(0,3);
  const soonTxt=soon.map(r=>{ const n=rmDiff(today(),r.next); return n===1?tt("{r} amanhã",{r:esc(r.name)}):esc(r.name)+" "+tWd(rmWd(r.next),"short"); }).join(" · ");
  return `<section class="sec"><div class="card rm-card">
    <button type="button" class="rm-hd" data-act="rmtoggle" aria-expanded="${open}"><b>${tt("Lembretes")}</b>${chips}<span class="rm-chev${open?" up":""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></span></button>
    ${rmRow(first,{showWhen:true})}
    ${open?rest.map(r=>rmRow(r,{showWhen:true})).join("")+doneT.map(r=>rmRow(r,{done:true,right:""})).join("")
      +(soonTxt?`<div class="rm-soon"><b>${tt("Próximos:")}</b> ${soonTxt}</div>`:"")
      +`<div class="rm-ft"><button type="button" class="rm-lk mu" data-act="rmtoggle">${tt("Recolher")}</button><a class="rm-lk" href="#lembretes">${tt("Ver todos")}</a></div>`
      :(more?`<button type="button" class="rm-lk rm-more" data-act="rmtoggle" aria-expanded="false">${tt("Mais {n} para hoje",{n:tNum(more)})} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`
        :`<a class="rm-lk" href="#lembretes">${tt("Ver todos os lembretes")}</a>`)}
  </div></section>`; }
/* tela Lembretes (#lembretes): pendentes, todos e histórico */
/* v1.188: avisos de lembrete no celular (Web Push). Quem envia é o servidor (função send-reminders, a cada 5 min); aqui o aparelho só se inscreve. */
function pushIOS(){ return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1); }
function pushStandalone(){ return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true; }
function pushOk(){ return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window; }
function pushDevice(){ const u=navigator.userAgent; const os=/Android/.test(u)?"Android":pushIOS()?(/iPad/.test(u)?"iPad":"iPhone"):/Mac/.test(u)?"Mac":/Windows/.test(u)?"Windows":"Computador";
  const br=/Edg\//.test(u)?"Edge":/SamsungBrowser/.test(u)?"Samsung":/Firefox\//.test(u)?"Firefox":/Chrome\//.test(u)?"Chrome":/Safari\//.test(u)?"Safari":"Navegador"; return os+" · "+br; }
function pushB64(t){ t=t.replace(/-/g,"+").replace(/_/g,"/"); while(t.length%4) t+="="; const b=atob(t), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; }
function pushReady(){ return Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,6000)).then(()=>{ throw new Error(tt("O app ainda está terminando de instalar. Feche, abra de novo e tente outra vez.")); })]); }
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
    if(!pub) throw new Error(tt("o servidor de avisos não respondeu"));
    const reg=await pushReady(); let sub=await reg.pushManager.getSubscription();
    if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64(pub)});
    const j=sub.toJSON(); let {error}=await S.sb.rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_device:pushDevice()});
    if(error&&(error.code==="PGRST202"||/push_subscribe/.test(error.message||""))) ({error}=await S.sb.from("push_subs").upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,device:pushDevice(),last_err:null},{onConflict:"endpoint"}));
    if(error) throw error;
    P.endpoint=j.endpoint; P.st="on"; P.busy=false; if(window.tyUso) tyUso.ev("ligou_avisos"); await pushCheck(); await pushTest(true); }
  catch(e){ toast(tt("Não deu para ligar os avisos: {e}",{e:e&&e.message||e})); }
  finally{ P.busy=false; render(); } }
async function pushTest(auto){ const P=S.push||{}; if(!P.endpoint) return;
  try{ const {data,error}=await S.sb.functions.invoke("send-reminders",{body:{mode:"test",endpoint:P.endpoint}}); if(error) throw error;
    toast(data&&data.ok?(auto?tt("Avisos ligados. Mandei um aviso de teste para este aparelho."):tt("Aviso de teste enviado.")):tt("O aviso de teste não saiu. Tente de novo em instantes.")); }
  catch(e){ toast(tt("O aviso de teste não saiu: {e}",{e:e&&e.message||e})); } }
async function pushOff(){ const P=S.push=S.push||{}; if(P.busy) return; P.busy=true; render();
  try{ const reg=await pushReady(); const sub=await reg.pushManager.getSubscription(); const ep=sub?sub.endpoint:P.endpoint;
    if(sub) await sub.unsubscribe().catch(()=>{}); if(ep){ const {error}=await S.sb.from("push_subs").delete().eq("endpoint",ep); if(error) throw error; }
    P.endpoint=""; P.st="off"; toast(tt("Avisos desligados neste aparelho.")); }
  catch(e){ toast(tt("Não deu para desligar: {e}",{e:e&&e.message||e})); }
  finally{ P.busy=false; render(); pushCheck(); } }
function pushCard(){ if(S.ro||S.off) return ""; const P=S.push||{}; if(!P.checked&&!P.checking&&pushOk()) setTimeout(pushCheck,0);
  let txt, btns="";
  if(!pushOk()) txt=pushIOS()&&!pushStandalone()?tt("No iPhone, os avisos só funcionam com o Tank You na tela de início. No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início, e abra o app por lá.")
    :pushIOS()?tt("Este iPhone precisa do iOS 16.4 ou mais novo para receber avisos."):tt("Este navegador não recebe avisos. No celular, use o Chrome no Android ou o app na tela de início do iPhone.");
  else if(P.perm==="denied") txt=tt("Os avisos estão bloqueados para o Tank You neste aparelho. Libere nas configurações de notificação do celular e volte aqui.");
  else if(!P.checked) txt=tt("Conferindo este aparelho…");
  else if(P.st==="on"){ txt=tt("Ligados neste aparelho. Com hora marcada, o aviso chega até 5 minutos depois dela; sem hora, chega às 9h."); btns=`<button class="btn sm" data-act="pushtest">${tt("Enviar teste")}</button><button class="btn sm" data-act="pushoff">${tt("Desligar")}</button>`; }
  else { txt=tt("Receba um aviso no celular quando um lembrete vencer, mesmo com o app fechado."); btns=`<button class="btn sm primary" data-act="pushon">${tt("Ligar avisos neste aparelho")}</button>`; }
  const others=(P.list||[]).filter(x=>x.endpoint!==P.endpoint).length;
  return `<section class="rm-sec"><h3 class="rm-lb">${tt("Avisos no celular")}</h3><div class="card rm-push"><div class="rm-push-t"><span class="rm-push-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AIC.bell}</svg></span><span class="small">${esc(txt)}</span></div>${others?`<div class="small muted">${ttn(others,"Também ligados em outro aparelho.","Também ligados em {n} outros aparelhos.")}</div>`:""}${btns?`<div class="rm-acts">${P.busy?`<span class="small muted">${tt("Um instante…")}</span>`:btns}</div>`:""}</div></section>`; }
function vLembretes(){ const tab=S.rmTab||"pend", mine=rmMine();
  const segB=(k,l)=>`<button type="button" data-act="rmtab" data-v="${k}" aria-pressed="${tab===k}">${l}</button>`;
  let body="";
  if(S.remsErr) body=`<div class="card empty-state">${esc(S.remsErr)}</div>`;
  else if(!mine.length) body=`<div class="card rm-start"><b>${tt("Nenhum lembrete neste aquário ainda")}</b><span class="small muted">${tt("Comece pelos prontos (TPA, testes, vidro, filtros) ou crie um do zero. O próximo de cada um conta a partir do dia em que você fizer.")}</span>
      <div class="toolbar"><button class="btn primary edit" data-act="rmprontos">${tt("Criar lembrete pronto")}</button><button class="btn edit" data-act="rmnew">${tt("Criar do zero")}</button></div></div>`;
  else if(tab==="pend"){ const act=mine.filter(r=>!r.paused);
    const late=act.filter(r=>rmState(r).k==="late").sort((a,b)=>a.next<b.next?-1:1), hoje=act.filter(r=>rmState(r).k==="today"||(rmDoneToday(r)&&rmState(r).k!=="late"&&rmState(r).k!=="today")), soon=act.filter(r=>rmState(r).k==="soon"&&!rmDoneToday(r)).sort((a,b)=>a.next<b.next?-1:1);
    const sec=(t,h)=>h?`<section class="rm-sec"><h3 class="rm-lb">${t}</h3>${h}</section>`:"";
    const lateH=late.map(r=>`<div class="card">${rmRow(r,{chip:ttn(rmState(r).n,"{n} dia","{n} dias"),tools:true})}<div class="rm-acts edit"><button class="btn sm primary" data-act="rmdone" data-id="${esc(r.id)}">${tt("Feito")}</button><button class="btn sm" data-act="rmsnooze" data-id="${esc(r.id)}">${tt("Adiar 1 dia")}</button><button class="btn sm" data-act="rmskip" data-id="${esc(r.id)}">${tt("Pular")}</button></div></div>`).join("");
    const hojeH=hoje.length?`<div class="card">${hoje.map(r=>rmDoneToday(r)&&rmState(r).k!=="today"?rmRow(r,{done:true,tools:true}):rmRow(r,{chip:tt("hoje"),tools:true})).join("")}</div>`:"";
    const days=Array.from({length:7},(_,i)=>rmAdd(today(),i+1));
    const strip=soon.length?`<div class="card rm-strip">${days.map(d=>{ const has=soon.some(r=>r.next===d); return `<div class="rm-day"><span>${tWd(rmWd(d),"short")}</span><b class="num">${+d.slice(8)}</b><i class="${has?"on":""}"></i></div>`; }).join("")}</div>`:"";
    const soonH=soon.length?`${strip}<div class="card">${soon.map(r=>rmRow(r,{noCk:true,chip:rmDiff(today(),r.next)===1?tt("amanhã"):tt("em {n} dias",{n:tNum(rmDiff(today(),r.next))}),tools:true})).join("")}</div>`:"";
    const paused=mine.filter(r=>r.paused&&!rmEnded(r));
    body=(late.length||hoje.length||soon.length)?sec(tt("Atrasados"),lateH)+sec(tt("Hoje, {d}",{d:tWd(rmWd(today()),"short")+" "+(+today().slice(8))}),hojeH)+sec(tt("Próximos 7 dias"),soonH)
      :`<div class="card pn-ok"><span class="pn-tick" aria-hidden="true">✓</span><div><b>${tt("Nada para os próximos 7 dias")}</b><div class="small muted">${tt("Veja todos os lembretes na aba Todos.")}</div></div></div>`;
    body+=sec(tt("Pausados"),paused.length?`<div class="card">${paused.map(r=>rmRow(r,{noCk:true,meta:rmEveryTxt(r)+" · "+tt("pausado"),chip:false,right:"",tools:true})).join("")}</div>`:""); }
  else if(tab==="todos"){ const all=mine.filter(r=>!rmEnded(r)).sort((a,b)=>abc(a.name,b.name)), fim=mine.filter(rmEnded).sort((a,b)=>rmEndedOn(a)<rmEndedOn(b)?1:-1);
    const fimRow=r=>{ const e=rmEnd(r)||{}; return rmRow(r,{noCk:true,meta:(e.k==="count"?tt("{a} de {b} feitas",{a:rmDoneCount(r),b:+e.n||1})+" · ":"")+tt("terminou {d}",{d:fmtDate(rmEndedOn(r),true)}),right:S.ro?"":`<button type="button" class="btn sm edit" data-act="rmrestartq" data-id="${esc(r.id)}">${tt("Repetir")}</button>`}); };
    body=(all.length?`<div class="card">${all.map(r=>rmRow(r,{noCk:true,meta:rmMeta(r)+(r.paused?" · "+tt("pausado"):""),chip:r.paused?tt("Pausado"):(r.next?fmtDate(r.next,true):"—"),tools:true})).join("")}</div>`:"")
      +`<div class="toolbar"><button class="btn edit" data-act="rmprontos">${tt("Adicionar lembretes prontos")}</button></div>`
      +(fim.length?`<section class="rm-sec"><h3 class="rm-lb">${tt("Encerrados")}</h3><div class="card rm-fim">${fim.map(fimRow).join("")}</div><p class="small muted rm-note">${tt("Não tocam mais. Toque em Repetir para começar de novo do zero.")}</p></section>`:""); }
  else { const ev=[]; mine.forEach(r=>(r.log||[]).forEach(e=>ev.push({r,e}))); ev.sort((a,b)=>(a.e.d+(a.e.t||""))<(b.e.d+(b.e.t||""))?1:-1);
    const byD=new Map(); ev.slice(0,120).forEach(x=>{ if(!byD.has(x.e.d)) byD.set(x.e.d,[]); byD.get(x.e.d).push(x); });
    const lab=d=>{ const n=rmDiff(d,today()); return n===0?tt("Hoje"):n===1?tt("Ontem"):tWd(rmWd(d),"short").replace(/^./,c=>c.toUpperCase())+" "+fmtDate(d,true); };
    const kTxt=e=>e.k==="done"?(e.t?tt("Feito às {h}",{h:e.t}):tt("Feito")):e.k==="skip"?tt("Pulado"):tt("Adiado para o dia seguinte");
    const kTone=e=>e.k==="done"?"ok":e.k==="skip"?"neutral":"warn";
    body=byD.size?[...byD].map(([d,xs])=>`<section class="rm-sec"><h3 class="rm-lb">${lab(d)}</h3><div class="card">${xs.map(({r,e})=>`<div class="rm-row">${rmBadge(r,e.k!=="done")}<button type="button" class="rm-tx" data-act="rmedit" data-id="${esc(r.id)}"><span class="rm-n">${esc(r.name)}</span><span class="rm-m">${kTxt(e)}</span></button><span class="chip ${kTone(e)}">${e.k==="done"?tt("feito"):e.k==="skip"?tt("pulado"):tt("adiado")}</span></div>`).join("")}</div></section>`).join("")
      :`<div class="card empty-state">${tt("Quando você marcar um lembrete como feito, ele aparece aqui.")}</div>`; }
  return `<section class="sec rm-v">
    <a class="rm-back" href="#painel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${tt("Painel")}</a>
    <div class="sechead"><h2>${tt("Lembretes")}</h2>${(mine.length||S.remsErr)?`<div class="toolbar"><button class="btn primary edit" data-act="rmnew">${tt("+ Novo")}</button></div>`:""}</div>
    ${mine.length?`<div class="seg rm-seg" role="group" aria-label="${tt("Ver")}">${segB("pend",tt("Pendentes"))}${segB("todos",tt("Todos ({n})",{n:tNum(mine.filter(r=>!rmEnded(r)).length)}))}${segB("hist",tt("Histórico"))}</div>`:""}
    ${body}
    ${mine.length&&tab==="pend"?`<p class="small muted rm-note">${tt("Se você fizer com atraso, o próximo conta a partir do dia em que fez. Lembretes por dias da semana seguem fixos.")}</p>`:""}
    ${mine.length?pushCard():""}
  </section>`; }
/* gravar */
async function rmSave(r){ if(!S.db) throw new Error(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui.")); const id=r.id||rid("r"); const d=clone(r); delete d.id; d.updatedAt=new Date().toISOString();
  if(d.log&&d.log.length>200) d.log=d.log.slice(-200); await S.db.doc("reminders/"+id).set(d); return id; }
function rmGet(id){ return (S.allRems||[]).find(r=>r.id===id)||null; }
async function rmMark(id,k,extra,quiet){ const r0=rmGet(id); if(!r0) return; const r=clone(r0); const e=Object.assign({d:today(),t:rmNow(),s:rmStamp(),k,prev:r.next||""},extra||{});
  r.log=(r.log||[]).concat([e]); r.next=k==="snooze"?rmAdd(today(),1):rmNextAfter(r,today());
  const en=rmEnd(r), fin=!!en&&k!=="snooze"&&(en.k==="count"?rmLeft(r)<=0:r.next>en.date); if(fin){ r.ended={d:today(),why:en.k}; r.next=""; }
  try{ await rmSave(r); if(k==="done"&&window.tyUso) tyUso.ev("concluiu_lembrete"); if(fin&&window.tyUso) tyUso.ev("encerrou_lembrete",en.k); const n=rmDiff(today(),r.next); if(quiet) return;
    if(fin){ toast(k==="done"?(en.k==="count"?tt("Feito. Era a última ({n} de {n}). Lembrete encerrado.",{n:+en.n}):tt("Feito. Era o último dia. Lembrete encerrado.")):tt("Pulado. Lembrete encerrado.")); return; }
    toast(k==="done"?tt("Feito. Próximo: {d}",{d:n===1?tt("amanhã"):fmtDate(r.next,true)}):k==="skip"?tt("Pulado. Próximo: {d}",{d:fmtDate(r.next,true)}):tt("Adiado para amanhã")); }
  catch(err){ toast(errMsg(err),true); } }
async function rmUndo(id){ const r0=rmGet(id); const e=r0&&rmLast(r0); if(!e) return; const r=clone(r0); r.log=r.log.slice(0,-1); if(e.prev) r.next=e.prev; delete r.ended;
  try{ await rmSave(r); toast(tt("Desfeito")); }catch(err){ toast(errMsg(err),true); } }
/* marcar como feito: se o lembrete registra TPA ou teste, abre o formulário já preenchido; salvar o registro conclui o lembrete */
function rmDone(id){ const r=rmGet(id); if(!r) return; if(r.act==="tpa"||r.act==="test"){ S.editTest=null; S.testDirty=false; S.tNow=null; S.rmLink=id; S.testPre={tpa:r.act==="tpa",tpaL:r.act==="tpa"?(+r.liters||null):null,params:r.act==="test"?(r.params||[]):[]}; S.modalKind="test"; renderModal(); return; }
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
  const seg=`<div class="seg rm-seg3" role="group" aria-label="${tt("Terminar")}"><button type="button" data-act="rmend" data-v="never" aria-pressed="${on("never")}">${tt("Nunca")}</button><button type="button" data-act="rmend" data-v="count" aria-pressed="${on("count")}">${tt("Após X vezes")}</button><button type="button" data-act="rmend" data-v="date" aria-pressed="${on("date")}">${tt("Até uma data")}</button></div>`;
  if(k==="never") return `<div class="field wide"><span class="rm-flb">${tt("Terminar")}</span>${seg}<span class="hint">${tt("Repete até você pausar ou excluir.")}</span></div>`;
  let ctl="", hint="";
  if(k==="count"){ ctl=`<div class="rm-chips">${RM_ENDN.map(n=>`<button type="button" class="pill" data-act="rmendn" data-v="${n}" aria-pressed="${+e.n===n}">${ttn(n,"{n} vez","{n} vezes")}</button>`).join("")}<label class="rm-num"><input type="number" min="1" max="365" inputmode="numeric" data-rm-end="n" value="${esc(e.n)}" aria-label="${tt("Quantas vezes")}"> ${tt("vezes")}</label></div>`;
    hint=tt("Só conta quando você marca como feito. Pular ou adiar não gasta uma vez."); }
  else { ctl=`<label class="rm-num rm-endd">${tt("Último dia")} <input type="date" data-rm-end="date" min="${esc(r.next||today())}" value="${esc(e.date||"")}"></label>`;
    hint=tt("Depois desse dia ele para sozinho, mesmo que fique algum por fazer."); }
  return `<div class="field wide"><span class="rm-flb">${tt("Terminar")}</span>${seg}${ctl}${rmPlanBox(r)}<span class="hint">${hint}</span></div>`; }
function rmPlanBox(r){ const e=rmEnd(r); if(!e||!r.next||(e.k==="date"&&!e.date)) return ""; const MAX=6, all=rmPlan(r,60), more=all.length>MAX;
  if(!all.length) return `<div class="rm-plan bad small">${tt("O último dia vem antes da próxima vez. Mude uma das duas datas.")}</div>`;
  const show=more?all.slice(0,MAX-1).concat([all[all.length-1]]):all;
  const pill=(d,i)=>`<span class="rm-pd"><i class="num">${more&&i===MAX-1?all.length:i+1}</i><span>${tWd(rmWd(d),"short")}</span><b class="num">${fmtDate(d,true)}</b></span>`;
  const head=e.k==="count"?ttn(all.length,"Vai tocar mais {n} vez","Vai tocar mais {n} vezes"):ttn(all.length,"Vai tocar {n} vez","Vai tocar {n} vezes",{n:tNum(all.length)+(all.length>60?"+":"")});
  return `<div class="rm-plan"><span class="small">${tt("<b>{h}</b>, se você fizer no dia certo:",{h:head})}</span><div class="rm-pds">${show.map((d,i)=>(more&&i===MAX-1?'<span class="rm-pdots" aria-hidden="true">…</span>':"")+pill(d,i)).join("")}<span class="rm-pend">${rsI("ok")}${tt("Para")}</span></div></div>`; }
function rmEndedBox(r){ const e=rmEnd(r)||{}, d=rmEndedOn(r);
  return `<div class="card rm-endbox"><b>${d?tt("Este lembrete terminou em {d}",{d:fmtDate(d,true)}):tt("Este lembrete terminou")}</b><span class="small muted">${e.k==="count"?tt("{a} de {b} feitas",{a:rmDoneCount(r),b:+e.n||1})+". ":""}${tt("Ele não toca mais nem avisa no celular. O histórico continua aqui.")}</span>${S.ro?"":`<div class="toolbar"><button type="button" class="btn sm primary" data-act="rmrestart">${tt("Repetir de novo")}</button></div>`}</div>`; }
/* recomeçar um lembrete encerrado: conta do zero e a próxima vez é hoje */
function rmRestart(r){ const e=rmEnd(r); delete r.ended; r.paused=false; r.next=r.mode==="dias"?(r.days.includes(rmWd(today()))?today():rmNextAfter(r,today())):today();
  if(e){ const span=e.k==="date"&&e.since&&e.date?Math.max(0,rmDiff(e.since.slice(0,10),e.date)):0; r.end=Object.assign({},e,{since:rmStamp()}); if(e.k==="date") r.end.date=rmAdd(r.next,span); } }
function rmDirty(){ return S.modalKind==="rem"&&S.rm&&JSON.stringify(S.rm)!==S.rmOrig; }
function modalRem(){ const r=S.rm, isNew=!r.id, segOn=k=>r.mode===k;
  const pre=isNew?`<div class="field wide"><span class="rm-flb">${tt("Prontos")}</span><div class="rm-chips">${RM_PRONTOS.flatMap(g=>g.items).filter(p=>p.on).map(p=>`<button type="button" class="pill" data-act="rmpre" data-n="${esc(p.n)}">${esc(p.n)}</button>`).join("")}<button type="button" class="pill acc" data-act="rmprontos">${tt("Ver todos")}</button></div></div>`:"";
  const icons=RM_IC.map(k=>`<button type="button" class="rm-icb" data-act="rmicon" data-v="${k}" aria-pressed="${r.icon===k}" aria-label="${RM_ICL[k]}" title="${RM_ICL[k]}">${rmIco(k)}</button>`).join("");
  const intP=RM_INT.map(n=>`<button type="button" class="pill" data-act="rmevery" data-v="${n}" aria-pressed="${+r.every===n}">${n===1?tt("Todo dia"):ttn(n,"{n} dia","{n} dias")}</button>`).join("");
  const wd=[0,1,2,3,4,5,6].map(i=>`<button type="button" class="pill rm-wd" data-act="rmday" data-v="${i}" aria-pressed="${(r.days||[]).includes(i)}" aria-label="${tWd(i,"long")}">${tWd(i,"narrow")}</button>`).join("");
  const radio=(v,t,s)=>`<label class="rm-opt"><input type="radio" name="rmact" data-rm="act" value="${v}" ${r.act===v?"checked":""}><span><b>${t}</b><span class="small muted">${s}</span></span></label>`;
  const stats=!isNew?(()=>{ const l=r.log||[], dn=l.filter(e=>e.k==="done"); const en=rmEnd(r); return `<div class="rm-stats"><div>${en&&en.k==="count"?`<b class="num">${tt("{a} de {b}",{a:rmDoneCount(r),b:+en.n||1})}</b><span>${tt("feitas")}</span>`:`<b class="num">${dn.length}</b><span>${dn.length===1?tt("vez feita"):tt("vezes feitas")}</span>`}</div><div><b class="num">${dn.length?fmtDate(dn[dn.length-1].d,true):"—"}</b><span>${tt("última vez")}</span></div><div><b class="num">${r.next?fmtDate(r.next,true):"—"}</b><span>${tt("próxima")}</span></div></div>`; })():"";
  const hist=!isNew&&(r.log||[]).length?`<div class="field wide"><span class="rm-flb">${tt("Histórico deste lembrete")}</span><div class="card">${r.log.slice(-6).reverse().map(e=>`<div class="rm-hr"><i class="rm-dot ${e.k}"></i><span><b>${e.k==="done"?tt("Feito"):e.k==="skip"?tt("Pulado"):tt("Adiado")}</b><span class="small muted"> ${tWd(rmWd(e.d),"short")} ${fmtDate(e.d,true)}${e.t?" "+tt("às {h}",{h:e.t}):""}</span></span></div>`).join("")}</div></div>`:"";
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow rm-mod" role="dialog" aria-modal="true" aria-label="${isNew?tt("Novo lembrete"):tt("Editar lembrete")}">
    <div class="mhead"><h2>${isNew?tt("Novo lembrete"):tt("Editar lembrete")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <form class="mbody" id="remform">${rmEnded(r)&&!isNew?rmEndedBox(r):""}${stats}
      <div class="form">
        ${pre}
        <div class="field wide"><label for="rm-name">${tt("Nome")}</label><input id="rm-name" data-rm="name" required maxlength="60" value="${esc(r.name)}" placeholder="${tt("Ex.: Limpar o sump")}"></div>
        <div class="field wide"><span class="rm-flb">${tt("Ícone")}</span><div class="rm-icons" role="group" aria-label="${tt("Ícone")}">${icons}</div></div>
        <div class="field wide"><span class="rm-flb">${tt("Repetir")}</span>
          <div class="seg rm-seg2" role="group" aria-label="${tt("Repetir")}"><button type="button" data-act="rmmode" data-v="int" aria-pressed="${segOn("int")}">${tt("A cada N dias")}</button><button type="button" data-act="rmmode" data-v="dias" aria-pressed="${segOn("dias")}">${tt("Dias da semana")}</button></div>
          ${r.mode==="dias"?`<div class="rm-wds">${wd}</div><span class="hint">${tt("Segue fixo nesses dias, mesmo se você fizer com atraso.")}</span>`
            :`<div class="rm-chips">${intP}<label class="rm-num"><input type="number" min="1" max="365" inputmode="numeric" data-rm="every" value="${esc(r.every)}" aria-label="${tt("Outro intervalo em dias")}"> ${tt("dias")}</label></div><span class="hint">${+r.every===1?tt("Todo dia."):tt("A cada {n} dias, contando do dia em que você fizer.",{n:tNum(+r.every||1)})}</span>`}</div>
        <div class="field"><label for="rm-next">${tt("Próxima vez")}</label><input id="rm-next" type="date" data-rm="next" value="${esc(r.next)}"></div>
        <div class="field"><label for="rm-time">${tt("Horário (opcional)")}</label><input id="rm-time" type="time" data-rm="time" value="${esc(r.time)}"></div>
        ${rmEndField(r)}
        <div class="field wide"><span class="rm-flb">${tt("Ao marcar como feito")}</span><div class="card rm-opts">
          ${radio("none",tt("Só marcar como feito"),tt("Fica no histórico do lembrete."))}
          ${radio("tpa",tt("Registrar uma TPA"),tt("Abre “Registrar teste ou TPA” com Fiz TPA marcado."))}
          ${radio("test",tt("Registrar um teste"),tt("Abre o formulário do teste. Salvar o teste conclui o lembrete."))}</div>
          ${r.act==="tpa"?`<label class="rm-num rm-sub">${vU()==="gal"?tt("Galões de cada TPA"):tt("Litros de cada TPA")} <input inputmode="decimal" data-rm="liters" oninput="const v=this.value.replace(/[^0-9.,]/g,'');if(v!==this.value)this.value=v" value="${esc(typeof r.liters==="number"?volIn(r.liters):r.liters)}" placeholder="${vU()==="gal"?"5":"20"}"></label>`:""}
          ${r.act==="test"?`<div class="rm-chips rm-sub">${PE().map(p=>`<button type="button" class="pill" data-act="rmparam" data-v="${p.k}" aria-pressed="${(r.params||[]).includes(p.k)}">${esc(p.l)}</button>`).join("")}</div><span class="hint">${tt("Marque os parâmetros deste teste. Salvar um teste com algum deles também conclui o lembrete.")}</span>`:""}</div>
        <div class="field wide"><label class="rm-sw"><input type="checkbox" data-rm="panel" ${r.panel!==false?"checked":""}> <span>${tt("Mostrar no Painel")}</span></label></div>
        <div class="field wide"><label for="rm-obs">${tt("Observações")}</label><textarea id="rm-obs" data-rm="obs" placeholder="${tt("Ex.: desligar o retorno antes")}">${esc(r.obs)}</textarea></div>
        ${hist}
      </div>
      <div class="toolbar" style="justify-content:space-between">
        ${isNew?"<span></span>":`<span class="toolbar"><button type="button" class="btn ghost" data-act="rmpause">${r.paused?tt("Retomar"):tt("Pausar")}</button><button type="button" class="btn ghost danger" data-act="rmdel">${S.confirm.rm?tt("Toque de novo para excluir"):tt("Excluir")}</button></span>`}
        <button type="submit" class="btn primary" ${S.saving?"disabled":""}>${isNew?tt("Criar"):tt("Salvar")}</button></div>
    </form></div></div>`; }
function modalRmProntos(){ const P=S.rmp||{}; const have=new Set(rmMine().map(r=>normTxt(r.name)));
  const n=Object.values(P).filter(Boolean).length;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow rm-mod" role="dialog" aria-modal="true" aria-label="${tt("Lembretes prontos")}">
    <div class="mhead"><h2>${tt("Lembretes prontos")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody"><p class="small muted">${tt("Marque os que fazem sentido para este aquário. Dá para mudar o intervalo e o ícone de cada um depois.")}</p>
      ${RM_PRONTOS.map(g=>`<section class="rm-sec"><h3 class="rm-lb">${g.g}</h3><div class="card">${g.items.map(p=>{ const had=have.has(normTxt(p.n)); const r={icon:p.ic,mode:p.mode,every:p.e,days:p.days,act:p.act};
        return `<label class="rm-row rm-pk${had?" had":""}"><input type="checkbox" data-rmp="${esc(p.n)}" ${P[p.n]?"checked":""} ${had?"disabled":""}>${rmBadge(r)}<span class="rm-tx0"><span class="rm-n">${esc(p.n)}</span><span class="rm-m">${had?tt("Já está nos meus lembretes"):rmEveryTxt(r)+(rmActTxt(r)?" · "+rmActTxt(r):"")}</span></span></label>`; }).join("")}</div></section>`).join("")}
      <div class="toolbar rm-stick" style="justify-content:space-between"><span class="small muted">${ttn(n,"{n} selecionado","{n} selecionados")}</span><button type="button" class="btn primary" data-act="rmpadd" ${n&&!S.saving?"":"disabled"}>${n?tt("Adicionar {n}",{n:tNum(n)}):tt("Adicionar")}</button></div>
    </div></div></div>`; }
async function rmProntosAdd(){ const P=S.rmp||{}; const names=Object.keys(P).filter(k=>P[k]); if(!names.length||S.saving) return; S.saving=true; renderModal();
  try{ for(const nm of names){ const p=RM_PRONTOS.flatMap(g=>g.items).find(x=>x.n===nm); if(!p) continue; const r=rmBlank(); rmApplyPre(r,p); await rmSave(r); }
    S.saving=false; S.rmp=null; closeModalNow(); toast(names.length===1?tt("Lembrete adicionado"):tt("{n} lembretes adicionados",{n:tNum(names.length)})); S.rmTab="pend"; if(location.hash!=="#lembretes") location.hash="#lembretes"; else render(); }
  catch(err){ S.saving=false; renderModal(); toast(errMsg(err),true); } }
async function rmSubmit(){ const r=S.rm; if(!r||S.saving) return; r.name=String(r.name||"").trim(); if(!r.name){ toast(tt("Dê um nome ao lembrete."),true); return; }
  if(r.mode==="dias"&&!(r.days||[]).length){ toast(tt("Marque pelo menos um dia da semana."),true); return; }
  if(r.mode!=="dias"){ const n=parseInt(r.every,10); if(!(n>=1&&n<=365)){ toast(tt("O intervalo vai de 1 a 365 dias."),true); return; } r.every=n; }
  if(!r.next){ toast(tt("Escolha a data da próxima vez."),true); return; }
  if(r.act==="tpa"&&r.liters!==""&&r.liters!=null&&typeof r.liters!=="number"){ const v=parseNum(r.liters); if(v.bad||!(v.v>0)){ toast(tt("Confira os litros. Use só números."),true); return; } r.liters=volFrom(v.v); }
  if(r.act==="test"&&!(r.params||[]).length){ toast(tt("Marque ao menos um parâmetro do teste."),true); return; }
  const en=rmEnd(r); if(!en) delete r.end;
  else if(en.k==="count"){ const n=parseInt(en.n,10); if(!(n>=1&&n<=365)){ toast(tt("Escolha de 1 a 365 vezes."),true); return; } en.n=n; }
  else { if(!en.date){ toast(tt("Escolha o último dia."),true); return; } if(!rmEnded(r)&&en.date<r.next){ toast(tt("O último dia vem antes da próxima vez."),true); return; } }
  if(en&&!en.since) en.since=rmStamp();
  if(r.ended&&en&&(en.k==="count"?rmLeft(r)>0:en.date>=today())&&r.next){ delete r.ended; }
  const o0=(()=>{ try{ return JSON.parse(S.rmOrig||"{}"); }catch(_){ return {}; } })(), chEnd=JSON.stringify(rmEnd(o0)||null)!==JSON.stringify(en||null);
  S.saving=true; renderModal(); const isNew=!r.id;
  try{ await rmSave(r); if(en&&chEnd&&window.tyUso) tyUso.ev("lembrete_com_fim",en.k); S.saving=false; closeModalNow(); toast(isNew?tt("Lembrete criado"):tt("Lembrete salvo")); }catch(err){ S.saving=false; renderModal(); toast(errMsg(err),true); } }

/* v-núcleo: convite quando uma aba está vazia (rastreado como convite_vazio) */
function cvCard(o){ return `<div class="card cv-card">${o.t?`<b>${o.t}</b>`:""}<p>${o.p}</p>${S.ro||!o.b?"":`<button type="button" class="btn${o.pri?" primary":""}" data-act="convite" data-v="${o.v}">${o.ic||""}${o.b}</button>`}</div>`; }
function vPainel(){
  if(S.onb&&S.onb.tid) return vOnb(); if(S.onbDone) return vOnbDone();
  const ts = sortedTests(); const last = lastTestRec();
  /* v1.249: "Precisa de atenção" saiu do Painel; o que está fora do alvo aparece em "Vale acompanhar" (cartão Estabilidade). Sem teste: convite. */
  const alertHTML = cvCard({p:tt("Registre seu primeiro teste e acompanhe a evolução do seu aquário."),b:tt("Registrar primeiro teste"),v:"painel_parametros"});
  const cnt=list=>{ const o={}; CATS.forEach(k=>o[k.k]=0); list.forEach(c=>{ const k=catOf(c); o[k.k]+=k.qty?qtyOf(c):1; }); return o; };
  const ch=cnt(S.corals), cw=cnt(S.wish||[]);
  const tot=Object.values(ch).reduce((a,b)=>a+b,0), totw=Object.values(cw).reduce((a,b)=>a+b,0);
  const ico=k=>`<span class="wthumb k-${k.k}">${catIcon(k.k)}</span>`;
  const S_=S.ro, cH=!S_||roView("habitantes"), cW=!S_||roView("wishlist");
  const cats = CATS.filter(k=>ch[k.k]>0).map(k=>{ const inner=`${ico(k)}<span class="pn-c"><span class="pn-cn num">${ch[k.k]}</span><span class="pn-cl">${k.l}</span></span>`; return cH?`<button type="button" class="card pn-cat" data-act="gocat" data-v="${k.k}">${inner}</button>`:`<div class="card pn-cat">${inner}</div>`; }).join("");
  const wmini = CATS.filter(k=>cw[k.k]>0).map(k=>cW?`<button type="button" class="pn-mini" data-act="gocat" data-w="1" data-v="${k.k}" aria-label="${tt("{c} na Wishlist: {n}",{c:k.l,n:cw[k.k]})}">${ico(k)}<span class="num">${cw[k.k]}</span></button>`:`<span class="pn-mini" aria-label="${tt("{c} na Wishlist: {n}",{c:k.l,n:cw[k.k]})}">${ico(k)}<span class="num">${cw[k.k]}</span></span>`).join("");
  const notes = ts.slice(-3).reverse().filter(t=>t.obs).map(t=>`<div class="card note"><span class="small muted">${fmtDate(t.date)}${t.time?" · "+esc(t.time):""}${dayN(t.date)!=null?" · "+tt("dia {n}",{n:dayN(t.date)}):""}</span><span>${esc(t.obs)}</span></div>`).join("");
  /* v1.176: no link compartilhado o Painel mostra o resumo inteiro; só leva às páginas que o link também mostra */
  const goP=!S.ro||roView("parametros"), goH=!S.ro||roView("habitantes"), goW=!S.ro||roView("wishlist");
  return `
  <section class="sec">
    <div class="sechead"><h2>${tt("Painel")}</h2><div class="toolbar"><button class="btn primary edit" data-act="newtest">${tt("Registrar teste ou TPA")}</button></div></div>
    ${faseLine()}
  </section>
  ${onbCard2()}${betaCardHTML()}${tipCard()}${rmCard()}
  <section class="sec pn-two">${lastCards()}</section>
  ${stabHTML()}
  ${last?"":`<section class="sec"><h2>${tt("Parâmetros")}</h2>${alertHTML}</section>`}
  <section class="sec">
    <div class="sechead"><h2>${tt("Habitantes")}</h2><span class="pn-tot num">${tot}</span></div>
    ${tot?`<div class="pn-cats">${cats}</div>`:cvCard({p:S.ro?tt("Nenhum habitante cadastrado ainda."):tt("Cadastre os animais que já estão no seu aquário."),b:tt("Adicionar habitante"),v:"painel_habitantes"})}
  </section>
  <section class="sec">
    <div class="sechead"><h2>${tt("Wishlist")}</h2><span class="pn-tot num">${totw}</span></div>
    ${totw?`<div class="card pn-wish"><div class="pn-minis">${wmini}</div>${goW?`<button type="button" class="pn-go" data-act="gowish">${tt("Ver Wishlist ›")}</button>`:""}</div>`:cvCard({p:S.ro?tt("A Wishlist está vazia."):tt("Favorite animais na Biblioteca para planejar as próximas compras."),b:tt("Abrir Biblioteca"),ic:IC_BOOK,v:"painel_wishlist"})}
  </section>
  ${notes?`<section class="sec"><h2>${tt("Notas recentes")}</h2><div class="notes">${notes}</div></section>`:""}`;
}

/* v1.246 · TY-013 v2: tendências que interpretam. Período global (7, 30, 90 dias ou personalizado) vale para o gráfico e o texto.
   tAnalyze() separa seis dimensões: direção, adequação ao alvo, aproximação/afastamento, estabilidade, recência e confiabilidade.
   O resultado (h = frase principal, s = linha secundária, d = dimensões) também serve de base para o TY-017 (estabilidade). */
const T_PREC={temp:0.2,sg:0.001,ph:0.1,kh:0.2,ca:10,mg:20,no3:1,po4:0.02,nh3:0.05,no2:0.05};
function isoAdd(iso,n){ const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function tPer(){
  if(!S.tPer){ try{ const o=JSON.parse(localStorage.getItem("ty-tper")||"null"); if(o&&[7,30,90,"c"].includes(o.p)){ S.tPer=o.p; S.tFrom=o.f||""; S.tTo=o.t||""; } }catch(_){} if(!S.tPer) S.tPer=30; }
  const t=today();
  if(S.tPer==="c"){ let f=S.tFrom||isoAdd(t,-29), to=S.tTo||t; if(f>to){ const x=f; f=to; to=x; } return {k:"c",from:f,to}; }
  return {k:S.tPer,from:isoAdd(t,-(S.tPer-1)),to:t};
}
function tPerTxt(per){ return per.k==="c"?tt("de {a} a {b}",{a:fmtDate(per.from,true),b:fmtDate(per.to,true)}):tt("nos últimos {n} dias",{n:tNum(per.k)}); }
function tPerSave(){ try{ localStorage.setItem("ty-tper",JSON.stringify({p:S.tPer,f:S.tFrom||"",t:S.tTo||""})); }catch(_){} }
function perBar(){
  const per=tPer(), b=(k,l)=>`<button type="button" data-act="tper" data-v="${k}" aria-pressed="${String(S.tPer)===String(k)}">${l}</button>`;
  return `<div class="perbar"><span class="perlbl">${tt("Analisar tendências")}</span>
    <div class="seg per" role="group" aria-label="${tt("Período das tendências")}">${b(7,tt("7 dias"))}${b(30,tt("30 dias"))}${b(90,tt("90 dias"))}${b("c",tt("Personalizado"))}</div>
    ${per.k==="c"?`<div class="perc"><label>${tt("De")} <input type="date" data-per="f" value="${per.from}" max="${today()}"></label><label>${tt("Até")} <input type="date" data-per="t" value="${per.to}" max="${today()}"></label></div>`:""}
    <span class="small muted">${per.k==="c"?tt("Período: {p}.",{p:tPerTxt(per)}):tt("Período: últimos {n} dias.",{n:tNum(per.k)})}</span></div>`;
}
document.addEventListener("change",e=>{ const i=e.target; if(!i||!i.dataset||!i.dataset.per) return;
  if(i.dataset.per==="f") S.tFrom=i.value; else S.tTo=i.value; tPerSave(); if(window.tyUso) tyUso.ev("periodo_tendencia","c"); render(); });

function tAnalyze(p,all,per){
  const lt=all[all.length-1], w=all.filter(a=>a.date>=per.from&&a.date<=per.to), n=w.length;
  const ok=p.ok, band=ok?ok[1]-ok[0]:0, tol=Math.max(T_PREC[p.k]!=null?T_PREC[p.k]:Math.pow(10,-(p.d||0)), band*0.15);
  const u=p.u?" "+p.u:"", nu=v=>fmtP(p,v)+u, nq=a=>(a.q||"")+nu(a.v), ps=tPerTxt(per);
  const val=a=>a.q==="<"?a.v*0.98:a.q===">"?a.v*1.02:a.v;
  const F=v=>!ok?"none":v>ok[1]?"high":v<ok[0]?"low":"in";
  const dist=v=>!ok?0:v>ok[1]?v-ok[1]:v<ok[0]?ok[0]-v:0;
  const R={h:"",s:"",tone:"",ic:"",d:{dir:null,fit:null,evo:null,cons:null,rec:daysSince(lt.date),conf:null,n,period:per}};
  const tone=f=>f==="in"?"ok":f==="none"?"":"warn";
  /* 1) sem teste no período: diz que é o período, não o histórico */
  if(!n){ const f=F(val(lt)); R.d.conf="none"; R.d.fit=f; R.tone=tone(f);
    R.h=f==="in"||f==="none"?tt("Nenhum teste {p}.",{p:ps}):tt("Nenhum teste {p}, e o último estava fora do alvo.",{p:ps});
    R.s=tt("Último: {v} em {d}",{v:nq(lt),d:fmtDate(lt.date,true)}); return R; }
  const b=w[n-1], fb=F(val(b)), prevAll=all[all.indexOf(b)-1]; R.d.fit=fb; R.tone=tone(fb);
  const sec2=(a)=>tt("{a} → {b} · {n}",{a:(a.q||"")+fmtP(p,a.v),b:nq(b),n:ttn(n,"{n} teste","{n} testes")});
  /* 2) detecção: amônia, nitrito e o que tiver limite do teste */
  const det=a=>!(a.q==="<"||a.v===0);
  if(ok&&ok[0]===0&&prevAll){
    if(det(b)&&!det(prevAll)&&fb!=="in"){ R.d.flag="det"; R.h=tt("Detectado no teste mais recente. Vale confirmar com um novo teste."); R.ic="up"; R.s=tt("Antes: {a} · agora: {b}",{a:nq(prevAll),b:nq(b)}); return R; }
    if(!det(b)&&det(prevAll)){ R.h=tt("Não detectado no último teste."); R.ic="down"; R.s=tt("Antes: {a} · agora: {b}",{a:nq(prevAll),b:nq(b)}); return R; }
  }
  if(b.q===">"){ R.d.flag="over"; R.h=tt("Acima do que o teste consegue medir. Confirme com um novo teste."); R.s=tt("Último: {v}",{v:nq(b)}); R.tone="warn"; return R; }
  /* 3) um teste só no período */
  if(n===1){ R.d.conf="low";
    if(all.length===1){ R.h=tt("Primeiro registro! O próximo teste já mostra o caminho."); R.s=tt("1 teste até agora"); return R; }
    R.h=fb==="in"?tt("No alvo no último teste."):fb==="high"?tt("Acima do alvo no último teste."):fb==="low"?tt("Abaixo do alvo no último teste."):tt("Um teste só neste período.");
    R.s=tt("1 teste {p} · ainda sem tendência",{p:ps}); return R; }
  const a=w[0], span=(b.x-a.x)/864e5;
  /* 4) dois testes, ou testes colados no tempo: é variação, não tendência */
  if(n===2||span<3){ const ch=val(b)-val(a), mv=Math.abs(ch)>tol, fa=F(val(a)); R.d.conf="low"; R.d.dir=mv?(ch>0?"up":"down"):"flat"; R.ic=R.d.dir;
    R.h= fa!=="in"&&fa!=="none"&&fb==="in"?tt("De volta ao alvo!")
       : fa==="in"&&fb==="high"?tt("Passou do alvo no último teste.")
       : fa==="in"&&fb==="low"?tt("Ficou abaixo do alvo no último teste.")
       : fb==="in"?(mv?(ch>0?tt("Subiu, mas segue no alvo."):tt("Caiu, mas segue no alvo.")):tt("Sem mudança e no alvo."))
       : fb==="high"?(mv?(ch>0?tt("Acima do alvo e subindo."):tt("Acima do alvo, mas caindo.")):tt("Acima do alvo nos últimos testes."))
       : fb==="low"?(mv?(ch>0?tt("Abaixo do alvo, mas subindo."):tt("Abaixo do alvo e caindo.")):tt("Abaixo do alvo nos últimos testes."))
       : mv?(ch>0?tt("Subiu entre os últimos testes."):tt("Caiu entre os últimos testes.")):tt("Sem mudança entre os últimos testes.");
    R.s=sec2(a)+", "+tt("cedo para falar em tendência"); return R; }
  /* 5) três ou mais testes: reta pelos pontos (não só primeiro e último), oscilação pelos resíduos */
  const X=w.map(q=>(q.x-a.x)/864e5), Y=w.map(val), mx=X.reduce((s,v)=>s+v,0)/n, my=Y.reduce((s,v)=>s+v,0)/n;
  let sxy=0,sxx=0; X.forEach((x,i)=>{ sxy+=(x-mx)*(Y[i]-my); sxx+=(x-mx)*(x-mx); });
  const sl=sxx?sxy/sxx:0, y0=my+sl*(X[0]-mx), y1=my+sl*(X[n-1]-mx), ch=y1-y0;
  const res=Y.map((y,i)=>Math.abs(y-(my+sl*(X[i]-mx)))), rmax=Math.max(...res);
  const dir=Math.abs(ch)<=tol?"flat":ch>0?"up":"down", osc=rmax>1.5*tol&&rmax>Math.abs(ch)*0.6;
  const fa=F(y0), evo=!ok?null:dist(y1)<dist(y0)-tol/2?"closer":dist(y1)>dist(y0)+tol/2?"farther":"same";
  Object.assign(R.d,{dir,evo,cons:osc?"osc":"stable",conf:n>=4&&span>=7?"ok":"fair"});
  const lo=Math.min(...w.map(q=>q.v)), hi=Math.max(...w.map(q=>q.v));
  R.s=osc?tt("entre {a} e {b} · {n}",{a:fmtP(p,lo),b:nu(hi),n:ttn(n,"{n} teste","{n} testes")})+" "+ps:sec2(a)+" "+ps;
  /* mudança brusca no último teste vem antes de tudo */
  const pv=w[n-2], jump=val(b)-val(pv), diffs=Y.slice(1,-1).map((y,i)=>Math.abs(y-Y[i])).sort((x,y)=>x-y), typ=diffs.length?diffs[diffs.length>>1]:0;
  if(Math.abs(jump)>3*tol&&Math.abs(jump)>2.5*Math.max(typ,tol/2)&&(fb!=="in"||F(val(pv))!==fb)){
    R.d.flag="jump"; R.ic=jump>0?"up":"down"; R.tone="warn"; R.h=tt("Mudança grande desde o teste anterior. Confirme com um novo teste."); return R; }
  R.ic=osc?"osc":dir;
  if(osc){ R.h=fb==="in"?tt("Oscilando, mas dentro do alvo."):fb==="high"?tt("Oscilando e acima do alvo."):fb==="low"?tt("Oscilando e abaixo do alvo."):tt("Oscilando no período."); return R; }
  if(dir==="flat"){ R.h=fb==="in"?tt("Estável e no alvo. Seu aquário te agradece."):fb==="high"?tt("Estável, porém acima do alvo."):fb==="low"?tt("Estável, porém abaixo do alvo."):tt("Estável no período."); return R; }
  const up=dir==="up";
  R.h= fb==="none"?(up?tt("Subindo no período."):tt("Caindo no período."))
     : fa!=="in"&&fb==="in"?tt("De volta ao alvo!")
     : fa==="in"&&fb==="high"?tt("Subiu e passou do alvo.")
     : fa==="in"&&fb==="low"?tt("Caiu e ficou abaixo do alvo.")
     : fb==="in"?(up?tt("Subindo, mas ainda dentro do alvo."):tt("Caindo, mas ainda dentro do alvo."))
     : fb==="high"?(up?tt("Acima do alvo e ainda subindo."):tt("Acima do alvo, mas caindo na direção certa."))
     : (up?tt("Abaixo do alvo, mas subindo na direção certa."):tt("Abaixo do alvo e ainda caindo."));
  return R;
}
window.tyTrend=tAnalyze;
const T_IC={up:'<path d="M3 11l4-4 3 3 5-5M11 5h4v4"/>',down:'<path d="M3 5l4 4 3-3 5 5M11 11h4V7"/>',flat:'<path d="M3 8h12M11 4l4 4-4 4"/>',osc:'<path d="M2 9c2-5 3-5 5 0s3 5 5 0 3-5 4-2"/>'};
function trendHTML(p,all,per){ const R=tAnalyze(p,all,per);
  return `<div class="trend"><p class="th">${esc(R.h)}</p><p class="ts small">${R.ic?`<svg class="ti ${R.tone}" viewBox="0 0 18 16" aria-hidden="true">${T_IC[R.ic]}</svg>`:""}<span>${esc(R.s)}</span></p></div>`; }

/* v1.249 · TY-017: indicador de estabilidade do aquário, feito em cima de tAnalyze (mesmo período global das tendências).
   Estável ≠ no alvo: o cartão mostra os dois separados. Só entra na conta o parâmetro com 3+ testes no período, em 3+ dias.
   Com menos de 3 parâmetros prontos mostra "Conhecendo seu aquário" (nunca nota baixa). Alertas (detectado, mudança grande,
   acima do kit) vêm primeiro e não são compensados por média. Fala dos parâmetros medidos, não da saúde dos animais.
   window.tyStab() devolve o cálculo para o futuro indicador de saúde. */
function tPts(p,ts){ return ts.filter(t=>t[p.k]!=null).map(t=>({x:Date.parse(t.date)+minutes(t.time)*6e4, v:+t[p.k], q:(t.qual||{})[p.k], date:t.date, id:t.id})); }
const STAB_MIN=3, STAB_PT={stable:1,back:.7,drift:.5,osc:.3,jump:0};
function stabCalc(per){
  per=per||tPer(); const ts=sortedTests(), rows=[];
  PE().forEach(p=>{ const all=tPts(p,ts); if(!all.length) return; const R=tAnalyze(p,all,per), d=R.d;
    const el=(d.conf==="ok"||d.conf==="fair")&&d.cons!=null;
    const st=d.flag==="jump"?"jump":!el?null:d.cons==="osc"?"osc":d.dir==="flat"?"stable":d.evo==="closer"?"back":"drift";
    const hist=all.length>=3&&(all[all.length-1].x-all[0].x)/864e5>=3;
    const lt=all[all.length-1], ls=status(p,lt.v,lt.q);
    rows.push({p,R,st,el,hist,n:d.n,fit:d.n?d.fit:null,flag:d.flag||null,lt,ls}); });
  const E=rows.filter(r=>r.el), T=rows.filter(r=>r.p.ok&&r.n), out=T.filter(r=>r.fit==="high"||r.fit==="low");
  const crit=rows.filter(r=>r.flag==="det"||r.flag==="jump"||r.flag==="over"), ready=E.length>=STAB_MIN;
  const score=E.length?E.reduce((s,r)=>s+STAB_PT[r.st],0)/E.length:null;
  /* nível pela parte dos parâmetros que mudaram (voltar ao alvo conta meia); alerta ou mudança para longe do alvo nunca deixa "Estável" */
  const chg=E.reduce((s,r)=>s+(r.st==="stable"?0:r.st==="back"?.5:1),0), ratio=E.length?chg/E.length:0;
  const away=E.some(r=>(r.st==="drift"||r.st==="osc")&&(r.fit==="high"||r.fit==="low"));
  let level="know"; if(ready){ level=ratio<=.2?"stable":ratio<=.5?"some":"many"; if((crit.length||away)&&level==="stable") level="some"; }
  const offT=r=>r.ls==="warn"||r.ls==="bad";
  const rank=r=>r.flag==="det"||r.flag==="jump"||r.flag==="over"?0:offT(r)&&(r.st==="osc"||r.st==="drift")?1:r.ls==="bad"?2:offT(r)?3:r.st==="osc"?4:r.st==="drift"?5:9;
  const watch=rows.filter(r=>rank(r)<9).sort((a,b)=>rank(a)-rank(b));
  const nT=ts.filter(t=>t.date>=per.from&&t.date<=per.to&&PE().some(p=>t[p.k]!=null)).length;
  return {per,rows,E,T,out,crit,ready,score,ratio,level,watch,nT,histReady:rows.filter(r=>r.hist).length>=STAB_MIN,
    conf:!ready?"low":E.every(r=>r.R.d.conf==="ok")?"good":"fair",last:rows.length?Math.min(...rows.map(r=>r.R.d.rec)):null};
}
window.tyStab=stabCalc;
const STAB_LV={stable:tt("Estável"),some:tt("Algumas variações"),many:tt("Muitas variações"),know:tt("Conhecendo seu aquário")};
function stabHTML(){
  if(!lastTestRec()) return "";
  const C=stabCalc(), per=C.per, ps=tPerTxt(per), N=C.out.length, nm=r=>esc(r.p.l);
  const chg=C.E.filter(r=>r.st!=="stable");
  let h;
  const c0=C.crit[0];
  if(c0) h=c0.flag==="jump"?tt("Mudança grande em {p}. Confirme com um novo teste.",{p:nm(c0)})
    :c0.flag==="det"?tt("{p} apareceu no último teste. Vale confirmar com um novo teste.",{p:nm(c0)})
    :tt("{p} passou do que o teste consegue medir. Confirme com um novo teste.",{p:nm(c0)});
  else if(C.level==="know"){ const need=tt("A estabilidade aparece quando 3 parâmetros tiverem pelo menos 3 testes, em dias diferentes, {p}.",{p:ps}); h=C.nT?need:tt("Nenhum teste {p}.",{p:ps})+" "+need; }
  else if(C.level==="stable") h=N?ttn(N,"Sem grandes mudanças, mas {n} parâmetro está fora do alvo.","Sem grandes mudanças, mas {n} parâmetros estão fora do alvo."):tt("Tudo no alvo. Seu aquário te agradece.");
  else if(C.level==="some") h=N?ttn(N,"Há mudanças no período, e {n} parâmetro está fora do alvo.","Há mudanças no período, e {n} parâmetros estão fora do alvo.")
    :chg.length===1?tt("{p} mudou no período, mas tudo segue no alvo.",{p:nm(chg[0])}):ttn(chg.length,"{n} parâmetro mudou no período, mas tudo segue no alvo.","{n} parâmetros mudaram no período, mas tudo segue no alvo.");
  else h=tt("Vários parâmetros mudaram. Antes de corrigir, confirme com novos testes.");
  /* v1.249c: por parâmetro, só o número leva a cor do status (como nos gráficos) e a seta mostra a direção; sem régua nem borda */
  const cell=(l,v)=>`<div><span class="small muted">${l}</span><b class="num">${v}</b></div>`;
  const comp=(C.ready?cell(tt("Estáveis"),tt("{a} de {b}",{a:tNum(C.E.filter(r=>r.st==="stable").length),b:tNum(C.E.length)})):"")
    +(C.T.length?cell(tt("No alvo"),tt("{a} de {b}",{a:tNum(C.T.length-N),b:tNum(C.T.length)})):"");
  const goP=!S.ro||roView("parametros");
  const watch=C.watch.slice(0,6).map(r=>{ const ic=r.R.ic&&T_IC[r.R.ic]?`<svg class="ti" viewBox="0 0 18 16" aria-hidden="true">${T_IC[r.R.ic]}</svg>`:"";
    const inner=`<span class="sw-n">${esc(r.p.l)}</span><span class="sw-v num">${ic}<b class="s-${r.ls}">${esc((r.lt.q||"")+fmtP(r.p,r.lt.v))}</b>${r.p.u?` <span class="small muted">${esc(r.p.u)}</span>`:""}</span><span class="sw-h">${esc(r.R.h)}${r.p.ok?` <span class="sw-a">· ${tt("alvo {a}",{a:esc(r.p.alvo)})}</span>`:""}</span>`;
    return goP?`<button type="button" class="sw-r" data-act="stabgo" data-k="${r.p.k}">${inner}</button>`:`<div class="sw-r">${inner}</div>`; }).join("");
  const wider=!C.ready&&C.histReady&&per.k!==90&&per.k!=="c";
  const pb=(k,l)=>`<button type="button" data-act="tper" data-v="${k}" aria-pressed="${String(S.tPer)===String(k)}">${l}</button>`;
  const cf=C.ready?(C.conf==="good"?tt("confiança boa"):tt("confiança média")):"";
  const sec=(C.nT?[ttn(C.nT,"{n} teste","{n} testes")+" "+ps]:[]).concat(cf?[cf]:[]); if(C.last!=null&&C.last>14) sec.push(ttn(C.last,"último há {n} dia","último há {n} dias"));
  return `<section class="sec">
    <div class="sechead"><h2>${tt("Estabilidade")}</h2><div class="seg per sm" role="group" aria-label="${tt("Período das tendências")}">${pb(7,tt("7 dias"))}${pb(30,tt("30 dias"))}${pb(90,tt("90 dias"))}</div></div>
    <div class="card stab lv-${C.level}${c0?" crit":""}">
      <b class="st-lv">${STAB_LV[C.level]}</b>
      <p class="st-h">${h}</p>
      ${comp?`<div class="st-comp">${comp}</div>`:""}
      ${watch?`<div class="st-w"><span class="small muted">${tt("Vale acompanhar")}</span>${watch}</div>`:""}
      ${wider?`<div class="st-more small"><span>${tt("Seu histórico tem mais testes do que este período.")}</span><button type="button" class="btn sm" data-act="tper" data-v="90">${tt("Analisar 90 dias")}</button></div>`:""}
      ${sec.length?`<p class="small muted st-s">${esc(sec.join(" · "))}</p>`:""}
      <button type="button" class="st-how small" data-act="stabhow" aria-expanded="${!!S.stabHow}">${tt("Como funciona")} ${S.stabHow?"▴":"▾"}</button>
      ${S.stabHow?`<div class="st-hx small"><p>${tt("Entram na conta os parâmetros com pelo menos 3 testes no período, em dias diferentes. Com menos de 3 parâmetros assim, ainda estou conhecendo seu aquário.")}</p><p>${tt("Estável é quando não há subida, queda ou oscilação maior que a precisão do teste. Estar estável não é o mesmo que estar no alvo, por isso os dois aparecem separados.")}</p><p>${tt("Mudanças grandes e amônia ou nitrito detectados aparecem primeiro e não são compensados pelos outros parâmetros.")}</p><p>${tt("Isso fala dos parâmetros medidos, não da saúde dos animais. Não precisa testar mais vezes só para melhorar o indicador.")}</p></div>`:""}
    </div></section>`;
}

function chartSVG(p, pts, rng){
  if(!pts.length) return `<div class="nodata">${rng?tt("Sem testes neste período"):tt("Sem medições")}</div>`;
  const W=320,H=132,L=40,R=12,T=10,B=22;
  const xs=pts.map(a=>a.x); let x0=Math.min(...xs), x1=Math.max(...xs); if(rng){ x0=Math.min(x0,rng[0]); x1=Math.max(x1,rng[1]); } if(x1-x0<864e5){x0-=864e5*2;x1+=864e5*2;}
  const vs=pts.map(a=>a.v); const dmin=Math.min(...vs), dmax=Math.max(...vs);
  const ok=p.ok; let y0=ok?Math.min(dmin,ok[0]):dmin, y1=ok?Math.max(dmax,ok[1]):dmax; let pad=(y1-y0)*0.18; if(!pad) pad=Math.abs(y1)*0.05||1; y0-=pad; y1+=pad;
  if(dmin>=0 && (!ok||ok[0]>=0) && y0<0) y0 = -(y1)*0.04;
  const sx=x=>L+(x-x0)/(x1-x0)*(W-L-R), sy=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
  const bt=ok?sy(ok[1]):0, bb=ok?sy(ok[0]):0;
  let g=ok?`<rect x="${L}" y="${bt.toFixed(1)}" width="${W-L-R}" height="${Math.max(1.5,bb-bt).toFixed(1)}" fill="var(--band)"/>`:"";
  g+=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--line)"/>`;
  const lab=(v,y)=>`<text x="${L-6}" y="${(y+3).toFixed(1)}" text-anchor="end">${esc(fmtP(p,v))}</text><line x1="${L}" x2="${W-R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--accent)" stroke-opacity=".35" stroke-dasharray="3 3"/>`;
  if(!ok){ const lab2=(v,y)=>`<text x="${L-6}" y="${(y+3).toFixed(1)}" text-anchor="end">${esc(fmtP(p,v))}</text>`; g+=lab2(dmax,sy(dmax))+(sy(dmin)-sy(dmax)>=12?lab2(dmin,sy(dmin)):""); }
  else if(bb-bt>=12){ g+=lab(ok[1],bt)+lab(ok[0],bb); } else { g+=lab(ok[1],bt); }
  const path=pts.map((a,i)=>(i?"L":"M")+sx(a.x).toFixed(1)+" "+sy(a.v).toFixed(1)).join(" ");
  g+=`<path d="${path}" fill="none" stroke="var(--ink)" stroke-opacity=".75" stroke-width="1.6"/>`;
  pts.forEach((a,i)=>{ const st=status(p,a.v,a.q); const last=i===pts.length-1; const col=st==="ok"?"var(--ok)":st==="warn"?"var(--warn-fill)":st==="none"?"var(--accent)":"var(--bad)";
    const dot=`<circle cx="${sx(a.x).toFixed(1)}" cy="${sy(a.v).toFixed(1)}" r="${last?4.5:2.8}" fill="${last?col:"var(--surface)"}" stroke="${col}" stroke-width="1.6"><title>${fmtDate(a.date)}: ${esc((a.q||"")+fmtP(p,a.v))}</title></circle>`;
    /* v1.246: sem a tabela de histórico, tocar num ponto abre o teste para editar */
    g+=a.id&&!S.ro?`<g class="tdot" data-act="edittest" data-id="${esc(a.id)}" role="button" aria-label="${tt("Editar teste de {d}",{d:fmtDate(a.date)})}"><circle cx="${sx(a.x).toFixed(1)}" cy="${sy(a.v).toFixed(1)}" r="11" fill="transparent"/>${dot}</g>`:dot; });
  const d0=new Date(pts[0].x), d1=new Date(pts[pts.length-1].x); const ds=d=>tDate(d.toISOString().slice(0,10),true);
  g+=`<text x="${sx(pts[0].x).toFixed(1)}" y="${H-6}" text-anchor="${pts.length>1?"start":"middle"}">${ds(d0)}</text>`;
  if(pts.length>1) g+=`<text x="${sx(pts[pts.length-1].x).toFixed(1)}" y="${H-6}" text-anchor="end">${ds(d1)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tt("{p} ao longo do tempo",{p:esc(p.l)})}">${g}</svg>`;
}

function vParametros(){
  const ts=sortedTests();
  if(!ts.length) return `
  <section class="sec">
    <div class="sechead"><h2>${tt("Parâmetros")}</h2></div>
    ${cvCard({t:tt("Nenhum teste ainda"),p:S.ro?tt("Nenhum teste registrado ainda."):tt("Registre seu primeiro teste e acompanhe a evolução do seu aquário."),b:tt("Registrar primeiro teste"),pri:1,v:"parametros"})}
  </section>`;
  /* v-núcleo: gráficos só dos parâmetros já medidos (e dos criados por você); o resto fica em "Mostrar mais" */
  const ptsOf=p=>tPts(p,ts);
  const nunca=PE().filter(p=>!p.mine&&!ptsOf(p).length);
  const per=tPer(), rng=[Date.parse(per.from+"T00:00:00"),Date.parse(per.to+"T23:59:59")];
  const charts = PE().filter(p=>S.pMore||!nunca.includes(p)).map(p=>{
    const pts = ptsOf(p), wp=pts.filter(a=>a.date>=per.from&&a.date<=per.to);
    const lt=pts[pts.length-1]; const st=lt?status(p,lt.v,lt.q):"none";
    return `<div class="card chart" id="pc-${p.k}"><button type="button" class="pdots" data-act="ptg" data-k="${p.k}" aria-label="${p.mine?tt("Editar {p}",{p:esc(p.l)}):tt("Editar alvo de {p}",{p:esc(p.l)})}" title="${p.mine?tt("Editar parâmetro"):tt("Editar alvo")}">${IC_DOTS}</button><div class="top"><h3>${esc(p.l)}${p.u?` <span class="muted small">(${esc(p.u)})</span>`:""}</h3>
      <span class="v num">${lt?esc((lt.q||"")+fmtP(p,lt.v)):"—"}</span></div>
      <div class="small muted">${p.ok?tt("alvo {a}",{a:`<span class="${p.custom?"tgc":""}">${esc(p.alvo)}</span>`}):tt("sem alvo")} · <span class="chip ${st==="none"?"neutral":st}">${st==="none"&&lt?tt("Sem alvo"):SLAB[st]}</span></div>
      ${lt?`<div class="small">${agoLine(lt.date)}</div>`:""}
      ${lt?trendHTML(p,pts,per):""}
      ${lt?chartSVG(p,wp,rng):chartSVG(p,pts)}</div>`; }).join("");
  return `
  <section class="sec">
    <div class="sechead"><h2>${tt("Parâmetros")}</h2><div class="toolbar">${laySeg("parametros")}<button class="btn primary edit" data-act="newtest">${tt("Registrar teste ou TPA")}</button></div></div>
    <div class="tgbar"><span class="toolbar"><button class="btn sm edit" data-act="plist">${tt("Editar parâmetros")}</button><button class="btn sm" data-act="tgpresets" aria-label="${tt("Alvos do aquário: {n}",{n:esc(tgName(curTank()))})}">${tt("Alvos: {n} ›",{n:esc(tgName(curTank()))})}</button></span></div>
    ${perBar()}
    <div class="charts ${lay("parametros")}">${charts}</div>
    ${nunca.length?`<button type="button" class="pmore" data-act="pmore" aria-expanded="${!!S.pMore}">${S.pMore?tt("Mostrar menos"):`${ttn(nunca.length,"Mostrar mais {n} parâmetro","Mostrar mais {n} parâmetros")} <span class="small muted">· ${tt("ainda sem medição")}</span>`}</button>`:""}
  </section>`;
}

S.layout=(()=>{ try{ return JSON.parse(localStorage.getItem("ty-layout")||"{}"); }catch(e){ return {}; } })();
const lay=v=>S.layout[v]==="list"?"list":"grid";
const IC_GRID='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.2" fill="currentColor"/></svg>';
const IC_LIST='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1.5" y="2" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="2.75" width="8" height="2" rx="1" fill="currentColor"/><rect x="1.5" y="6.25" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="7" width="8" height="2" rx="1" fill="currentColor"/><rect x="1.5" y="10.5" width="3.5" height="3.5" rx="1" fill="currentColor"/><rect x="6.5" y="11.25" width="8" height="2" rx="1" fill="currentColor"/></svg>';
function laySeg(v){ const m=lay(v); return `<div class="seg lay" role="group" aria-label="${tt("Modo de exibição")}"><button data-act="layout" data-m="grid" aria-pressed="${m==="grid"}" aria-label="${tt("Galeria")}" title="${tt("Galeria")}">${IC_GRID}</button><button data-act="layout" data-m="list" aria-pressed="${m==="list"}" aria-label="${tt("Lista")}" title="${tt("Lista")}">${IC_LIST}</button></div>`; }
const SORTS=[["name",tt("Nome (A–Z)")],["polyps",tt("Pólipos/bocas (mais → menos)")],["added_asc",tt("Entrada no tanque (mais antigo primeiro)")],["added_desc",tt("Entrada no tanque (mais recente primeiro)")],["price_asc",tt("Preço (menor → maior)")],["price_desc",tt("Preço (maior → menor)")]];
const SORTS_W=[["name",tt("Nome (A–Z)")],["prio_desc",tt("Prioridade (alta → baixa)")],["prio_asc",tt("Prioridade (baixa → alta)")],["price_asc",tt("Preço (menor → maior)")],["price_desc",tt("Preço (maior → menor)")]];
const PRIO_N={alta:3,media:2,baixa:1};
const PHOTO_F=[["",tt("Todas")],["blue",tt("Com foto azul")],["white",tt("Com foto branca")],["none",tt("Sem foto")]];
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
const brl=n=>(LANG==="en"?"$":"$ ")+(+n).toLocaleString(LOC,{minimumFractionDigits:Number.isInteger(+n)?0:2,maximumFractionDigits:2});
function coralPrice(c){ return paidOf(c); }
function hasPhoto(c,f,l){ const ok=id=>!!id&&!isRefPh(c,id); if(f) return ok((f.photos||{})[l])||ok((c.cover||{})[l]); return ok((c.cover||{})[l])||(c.frags||[]).some(x=>ok((x.photos||{})[l])); }
function isLoja(c){ return String(c.origin||"").trim().toLowerCase()==="loja"; }
function oKey(c){ return String(c.origin||"").trim().toLowerCase(); }
function originOpts(list){ const m=new Map(); list.forEach(c=>{ const k=oKey(c); if(!m.has(k)){ const raw=String(c.origin||"").trim(); m.set(k,{k,l:k?(ORIGINS.find(x=>x.toLowerCase()===k)||raw):tt("Sem origem"),names:new Map(),noName:false}); }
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
const tgFmt=(p,v)=>fmtP(p,v);
function tgSame(a,b){ return Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9; }
function tgVals(t){ const o={}; PARAMS.forEach(p=>{ o[p.k]=effParam(p,t&&t.targets).ok.slice(); }); return o; }
function tgDef(){ const o={}; PARAMS.forEach(p=>o[p.k]=p.ok.slice()); return o; }
function tgType(v){ const pr=TG_PRESETS.find(x=>{ const r=tgResolve(x); return PARAMS.every(p=>tgSame(r[p.k],v[p.k])); }); if(pr) return pr.k; return PARAMS.every(p=>tgSame(PD[p.k],v[p.k]))?"default":"custom"; }
function tgStore(v){ const type=tgType(v), targets={}; PARAMS.forEach(p=>{ if(!tgSame(PD[p.k],v[p.k])) targets[p.k]=v[p.k].slice(); }); return {targets,ttype:type==="default"?"":type}; }
function tgLast(p){ const t=latestFor(p); return t?{v:+t[p.k],q:(t.qual||{})[p.k]||""}:null; }
function tgAxis(k,lo,hi,last){ let [a,b]=TG_AX[k]; [lo,hi].concat(last?[last.v]:[]).forEach(x=>{ if(x<a) a=x; if(x>b) b=x; }); return [a,b]; }
function tgOne(k,rng,from){ const p=tgP(k), last=tgLast(p); const g={mode:"one",k,from,lo:tgFmt(p,rng[0]),hi:tgFmt(p,rng[1]),ax:tgAxis(k,rng[0],rng[1],last),hint:""}; g.orig=g.lo+"|"+g.hi; return g; }
function tgRange(g){ const p=tgP(g.k); return [fromP(p,numOrNull(g.lo)),fromP(p,numOrNull(g.hi))]; }
function tgShowSel(){ [".tg-chips button[aria-pressed=true]",".tg-cards .tg-card[aria-checked=true]"].forEach(q=>{ const c=$(q); if(c&&c.parentNode) c.parentNode.scrollLeft=Math.max(0,c.offsetLeft-c.parentNode.offsetLeft-16); }); }
function openTargets(mode,k){ const t=curTank(); if(!t){ toast(tt("Escolha um aquário primeiro."),true); return; }
  if(mode==="one") S.tg=tgOne(k,tgVals(t)[k],null);
  else { const v=tgVals(t); S.tg={mode:"all",vals:v,orig:JSON.stringify(v)}; }
  S.tgAll=null; S.modalKind="targets"; S.confirm={}; renderModal(); tgShowSel(); }
function tgDirty(){ const g=S.tg; if(!g) return false; return g.mode==="one"?(g.lo+"|"+g.hi)!==g.orig:JSON.stringify(g.vals)!==g.orig; }
function tgPct(ax,v){ return Math.max(0,Math.min(100,(v-ax[0])/(ax[1]-ax[0])*100)); }
function tgStat(p,rng,last){ if(!last) return "none"; return status(effParam(p,{[p.k]:rng}),last.v,last.q); }
function tgVisHTML(g){ const p=tgP(g.k), [lo,hi]=tgRange(g), ok=lo!=null&&hi!=null&&lo<hi, last=tgLast(p), ax=g.ax;
  const L=ok?tgPct(ax,lo):30, H=ok?tgPct(ax,hi):60, st=ok?tgStat(p,[lo,hi],last):"none", u=p.u?" "+p.u:"";
  const ticks=[0,1,2,3,4].map(i=>fmtTP(p,ax[0]+(ax[1]-ax[0])*i/4)).map(t=>`<span>${t}</span>`).join("");
  return `<div class="tg-bar"><div class="tg-tr" data-k="${p.k}"><div class="tg-band" style="left:${L}%;width:${Math.max(0,H-L)}%"></div>${last?`<i class="tg-pt s-${st}" style="left:${tgPct(ax,last.v)}%"></i>`:""}
    <button type="button" class="tg-h" data-w="lo" style="left:${L}%" aria-label="${tt("Mínimo")}"></button><button type="button" class="tg-h" data-w="hi" style="left:${H}%" aria-label="${tt("Máximo")}"></button></div></div>
    <div class="tg-ticks" aria-hidden="true">${ticks}</div>
    <div class="small muted tg-stat">${last?`${tt("Minha última leitura: {v}",{v:`<b style="color:var(--ink)">${esc((last.q||"")+fmtP(p,last.v))}${esc(u)}</b>`})} · <span class="chip ${st==="none"?"neutral":st}">${SLAB[st]}</span>`:tt("Ainda sem leituras deste parâmetro.")}</div>`; }
/* v1.248: só o padrão do app (pedido do Álvaro: a faixa de atenção confundia) */
function tgInfoHTML(g){ const p=tgP(g.k), [lo,hi]=tgRange(g); if(lo==null||hi==null||!(lo<hi)) return tt("Informe um mínimo menor que o máximo.");
  return tt("Padrão do app: {a}.",{a:esc(p.alvo)}); }
/* atualiza barra, status e campos sem redesenhar o modal (usado ao digitar, arrastar e nos botões − e +) */
function tgSync(){ const g=S.tg; if(!g||g.mode!=="one") return; const v=$("#tg-vis"); if(v) v.innerHTML=tgVisHTML(g); const i=$("#tg-info"); if(i) i.innerHTML=tgInfoHTML(g);
  [["lo","#tg-lo"],["hi","#tg-hi"]].forEach(([k,id])=>{ const e=$(id); if(e&&(S.tgDrag||document.activeElement!==e)) e.value=g[k]; }); }
function modalTargets(){ const g=S.tg, t=curTank()||{};
  if(g.mode==="one"){ const p=tgP(g.k), u=p.u?` (${esc(p.u)})`:"", [lo,hi]=tgRange(g), okr=lo!=null&&hi!=null&&lo<hi;
    const chips=[{k:"default",l:tt("Padrão"),v:PD[p.k]}].concat(TG_PRESETS.map(x=>({k:x.k,l:x.l,v:tgResolve(x)[p.k]})));
    return `<div class="overlay" data-act="bgclose"><div class="modal narrow tgm" role="dialog" aria-modal="true" aria-label="${tt("Alvo de {p}",{p:esc(p.l)})}">
      <div class="mhead"><h2>${tt("Alvo de {p}",{p:esc(p.l)})}</h2><button class="btn" data-act="close">${g.from?tt("Voltar"):tt("Fechar")}</button></div>
      <form class="mbody" id="tgform">
        <div class="tg-sec"><span class="flabel">${tt("Predefinições")}</span>
          <div class="filters tg-chips" role="group" aria-label="${tt("Predefinições")}">${chips.map(c=>`<button type="button" data-act="tgchip" data-v="${c.k}" aria-pressed="${okr&&tgSame([lo,hi],c.v)}">${esc(c.l)}</button>`).join("")}</div>
          <span class="small muted">${g.hint?esc(g.hint):tt("Toque para preencher só este parâmetro com o valor da predefinição.")}</span></div>
        <div class="card tg-vis" id="tg-vis">${tgVisHTML(g)}</div>
        <div class="tg-fields">
          <div class="field"><label for="tg-lo">${tt("Mínimo")}${esc(u)}</label><div class="tg-step"><button type="button" data-act="tgstep" data-w="lo" data-d="-1" aria-label="${tt("Diminuir mínimo")}">−</button><input id="tg-lo" data-tg="lo" inputmode="decimal" autocomplete="off" value="${esc(g.lo)}"><button type="button" data-act="tgstep" data-w="lo" data-d="1" aria-label="${tt("Aumentar mínimo")}">+</button></div></div>
          <div class="field"><label for="tg-hi">${tt("Máximo")}${esc(u)}</label><div class="tg-step"><button type="button" data-act="tgstep" data-w="hi" data-d="-1" aria-label="${tt("Diminuir máximo")}">−</button><input id="tg-hi" data-tg="hi" inputmode="decimal" autocomplete="off" value="${esc(g.hi)}"><button type="button" data-act="tgstep" data-w="hi" data-d="1" aria-label="${tt("Aumentar máximo")}">+</button></div></div>
        </div>
        <span class="small muted" id="tg-info">${tgInfoHTML(g)}</span>
        ${g.from?"":`<div><button type="button" class="btn ghost" data-act="tgpresets">${tt("Alvos do aquário inteiro ›")}</button></div>`}
        <div class="tg-foot"><button type="button" class="btn ghost" data-act="tgreset">${tt("Restaurar padrão")}</button><button type="submit" class="btn primary" ${S.saving?"disabled":""}>${g.from?tt("Aplicar"):tt("Salvar alvo")}</button></div>
      </form></div></div>`; }
  const type=tgType(g.vals), dirty=tgDirty();
  const cards=[{k:"default",l:tt("Padrão do app"),v:PD}].concat(TG_PRESETS.map(x=>({k:x.k,l:x.l,v:tgResolve(x)})));
  if(type==="custom") cards.push({k:"custom",l:tt("Pessoal"),v:g.vals});
  const rows=PARAMS.map(p=>{ const r=g.vals[p.k], last=tgLast(p), ax=tgAxis(p.k,r[0],r[1],last), st=tgStat(p,r,last), custom=!tgSame(r,PD[p.k]);
    return `<button type="button" class="tg-row" data-act="tgrow" data-k="${p.k}" aria-label="${tt("Editar alvo de {p}",{p:esc(p.l)})}"><span class="tg-n">${esc(p.l)}</span>
      <span class="tg-mini"><i class="tg-mb" style="left:${tgPct(ax,r[0])}%;width:${Math.max(2,tgPct(ax,r[1])-tgPct(ax,r[0]))}%"></i>${last?`<u class="tg-pt s-${st}" style="left:${tgPct(ax,last.v)}%"></u>`:""}</span>
      <span class="tg-v num${custom?" tgc":""}">${esc(alvoTxt(p,r[0],r[1]))}</span></button>`; }).join("");
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow tgm" role="dialog" aria-modal="true" aria-label="${tt("Alvos do aquário")}">
    <div class="mhead"><h2>${tt("Alvos do aquário")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <form class="mbody" id="tgform">
      <p class="small muted" style="margin:0">${tt("{t} · escolha um tipo e ajuste o que quiser. Seus testes não mudam.",{t:esc(t.name||tt("Este aquário"))})}</p>
      <div class="tg-sec"><span class="flabel">${tt("Tipo de aquário")}</span>
        <div class="tg-cards" role="radiogroup" aria-label="${tt("Tipo de aquário")}">${cards.map(c=>`<button type="button" class="tg-card" role="radio" aria-checked="${type===c.k}" data-act="tgtype" data-v="${c.k}"><b>${esc(c.l)}</b><span class="small num">KH ${esc(alvoTxt(tgP("kh"),c.v.kh[0],c.v.kh[1]))}</span><span class="small num">NO₃ ${esc(alvoTxt(tgP("no3"),c.v.no3[0],c.v.no3[1]))}</span></button>`).join("")}</div>
        ${type==="custom"?`<span class="small tgc">${tt("Pessoal: meus valores não batem com nenhum tipo.")}</span>`:`<span class="small muted">${tt("Os valores são referências comuns do hobby, não uma regra.")}</span>`}</div>
      <div class="tg-sec"><span class="flabel">${tt("Faixas deste aquário")}</span><div class="tg-rows">${rows}</div>
        <span class="small muted">${tt("Toque numa linha para ajustar. O traço colorido é a sua última leitura.")}</span></div>
      <div class="tg-foot"><button type="button" class="btn ghost" data-act="tgresetall">${tt("Restaurar tudo")}</button><button type="submit" class="btn primary" ${dirty&&!S.saving?"":"disabled"}>${tt("Salvar alvos")}</button></div>
    </form></div></div>`; }
async function saveTargets(){ const g=S.tg, t=curTank(); if(!g||!t||S.saving) return; let vals;
  if(g.mode==="one"){ const [lo,hi]=tgRange(g);
    if(lo==null||hi==null){ toast(tt("Informe o mínimo e o máximo."),true); return; }
    if(lo<0||hi<0){ toast(tt("Os valores não podem ser negativos."),true); return; }
    if(!(lo<hi)){ toast(tt("O mínimo precisa ser menor que o máximo."),true); return; }
    if(g.from==="all"){ const a=S.tgAll; a.vals[g.k]=[lo,hi]; S.tg=a; S.tgAll=null; renderModal(); return; }
    vals=tgVals(t); vals[g.k]=[lo,hi]; }
  else vals=g.vals;
  const st=tgStore(vals); const d=Object.assign({},t); delete d.id; delete d.position;
  if(Object.keys(st.targets).length||st.ttype){ d.targets=st.targets; d.ttype=st.ttype||"custom"; } else { delete d.targets; delete d.ttype; }
  d.updatedAt=new Date().toISOString(); S.saving=true; renderModal();
  try{ const {error}=await S.sb.from("tanks").upsert({id:t.id,data:d,position:t.position||0,updated_at:d.updatedAt}); if(error) throw error;
    await loadTanks(); toast(tt("Alvos salvos")); S.saving=false; closeModalNow(); }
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
function plSay(k){ const g=S.pl, vis=g?g.order.filter(x=>plDef(x)):[], p=plDef(k), el=document.getElementById("pl-live"); if(el&&p) el.textContent=tt("{p} agora na posição {i} de {n}",{p:p.l,i:vis.indexOf(k)+1,n:vis.length}); }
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
  const fld=(p,hide)=>`<div class="field${hide?" t-hidf":""}"${hide?" hidden":""}><label for="t-${p.k}">${esc(p.l)}${p.u?` (${esc(p.u)})`:""}</label><input id="t-${p.k}" name="${p.k}" inputmode="decimal" autocomplete="off" value="${t[p.k]!=null?esc(((t.qual||{})[p.k]||"")+inP(p,t[p.k])):""}"><span class="hint">${p.ok?tt("alvo {a}",{a:esc(p.alvo)}):tt("sem alvo")}</span></div>`;
  const fi=shown.findIndex(p=>p.mine), head=fi>0&&shown.slice(fi).every(p=>p.mine);
  return shown.map((p,i)=>(head&&i===fi?`<div class="field wide t-subh">${tt("Meus parâmetros")}</div>`:"")+fld(p)).join("")+rest.map(p=>fld(p,true)).join("")
    +(rest.length?`<div class="field wide"><button type="button" class="btn sm ghost" onclick="document.querySelectorAll('.t-hidf').forEach(e=>e.hidden=false);this.parentNode.remove()">${tt("Mostrar ocultos ({n})",{n:rest.length})}</button></div>`:""); }
/* ---------- editar a lista de parâmetros do aquário (v1.182) ---------- */
function plOpen(){ const t=curTank(); if(!t||S.ro) return; const c=pCfg(t);
  S.pl={order:allP(t).map(p=>p.k), hidden:c.hidden.filter(k=>allP(t).some(p=>p.k===k)), custom:clone(c.custom), addOthers:[], copyTo:null, copyPick:false};
  S.pl.orig=JSON.stringify([S.pl.order,S.pl.hidden,S.pl.custom]); S.confirm={}; S.modalKind="plist"; renderModal(); }
const plDirty=()=>!!S.pl&&(JSON.stringify([S.pl.order,S.pl.hidden,S.pl.custom])!==S.pl.orig||!!S.pl.copyTo||S.pl.addOthers.length>0);
function plDef(k){ return PARAMS.find(p=>p.k===k)||(S.pl&&S.pl.custom.find(c=>c.k===k))||null; }
function modalPList(){ const g=S.pl, t=curTank(); if(!g||!t) return "";
  const vis=g.order.filter(k=>plDef(k)), tot=vis.length;
  const rows=vis.map((k,n)=>{ const p=plDef(k); const mine=/^x_/.test(k), hid=g.hidden.includes(k), u=p.u==="ppm"||p.u==="dKH"||p.u==="°C"||p.u==="°F"||p.u==="ppt"||mine?p.u:"";
    return `<li class="pl-row${hid?" off":""}" data-k="${esc(k)}"><button type="button" class="pl-grip" data-k="${esc(k)}" aria-label="${tt("Mover {p}, posição {i} de {n}",{p:esc(p.l),i:n+1,n:tot})}" aria-describedby="pl-help">${IC_GRIP}</button><span class="pl-n">${esc(p.l)}${u?` <span class="muted small">· ${esc(u)}</span>`:""}${mine?` <span class="chip neutral">${tt("meu")}</span>`:""}${hid?` <span class="small muted">${tt("oculto")}</span>`:""}</span>
      <span class="pl-b"><button type="button" class="btn sm ghost" data-act="plhide" data-k="${esc(k)}" aria-pressed="${hid}">${hid?tt("Mostrar"):tt("Ocultar")}</button>${mine?`<button type="button" class="btn sm" data-act="pledit" data-k="${esc(k)}">${tt("Editar")}</button>`:""}</span></li>`; }).join("");
  const oth=(S.tanks||[]).filter(x=>x.id!==t.id), others=oth.length, cpT=g.copyTo&&g.copyTo!=="all"?oth.find(x=>x.id===g.copyTo):null, tn=x=>esc(x.name||tt("Sem nome"));
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Parâmetros do aquário")}">
    <div class="mhead"><h2>${tt("Parâmetros do aquário")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody">
      <p class="small muted" style="margin-top:0">${tt("Vale só para <b>{t}</b>. Para mudar a ordem, segure a linha (ou o ⋮⋮) e arraste. Ocultar tira do teste, dos gráficos e do Painel sem apagar o que já foi registrado.",{t:esc(t.name||tt("este aquário"))})}</p>
      <span id="pl-help" class="pl-sr">${tt("Com o teclado, use as setas para cima e para baixo para mover.")}</span><span id="pl-live" class="pl-sr" aria-live="polite"></span>
      <ul class="pl-list">${rows}</ul>
      <div class="toolbar" style="margin-top:10px"><button type="button" class="btn" data-act="pladd">${tt("+ Adicionar parâmetro")}</button>
        ${others?`<button type="button" class="btn ghost" data-act="plcopy" aria-expanded="${!!g.copyPick}" aria-pressed="${!!g.copyTo}">${g.copyTo?(cpT?tt("Vai copiar para {t} ao salvar ✓",{t:tn(cpT)}):tt("Vai copiar para todos ao salvar ✓")):tt("Copiar esta lista para…")}</button>`:""}</div>
      ${g.copyPick&&!g.copyTo?`<div class="pl-copy" role="group" aria-label="${tt("Para qual aquário copiar")}"><p class="small muted">${tt("Para qual aquário você quer copiar esta lista?")}</p>
        <div class="toolbar">${oth.map(x=>`<button type="button" class="btn sm" data-act="plcopyto" data-id="${esc(x.id)}">${tn(x)}</button>`).join("")}${others>1?`<button type="button" class="btn sm" data-act="plcopyto" data-id="all">${tt("Todos os meus outros aquários ({n})",{n:tNum(others)})}</button>`:""}</div></div>`:""}
      ${g.copyTo?`<p class="small muted">${cpT?tt("Ao salvar, {t} recebe esta ordem, os ocultos e os seus parâmetros. Os parâmetros que só existem lá continuam lá. Toque no botão de novo para cancelar.",{t:tn(cpT)}):ttn(others,"Ao salvar, o outro aquário recebe esta ordem, os ocultos e os seus parâmetros. Os parâmetros que só existem lá continuam lá.","Ao salvar, os outros {n} aquários recebem esta ordem, os ocultos e os seus parâmetros. Os parâmetros que só existem lá continuam lá.")+(cpT?"":" "+tt("Toque no botão de novo para cancelar."))}</p>`:""}
      <p class="small muted">${tt("Os 10 parâmetros de sempre podem ser ocultados, mas não apagados nem renomeados. Os seus podem ser editados ou apagados no Editar.")}</p>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="plsave" ${S.saving?"disabled":""}>${S.saving?tt("Salvando…"):tt("Salvar")}</button></div>
    </div></div></div>`; }
async function tankPut(t,params){ const d=Object.assign({},t); delete d.id; delete d.position; d.params=params; d.updatedAt=new Date().toISOString();
  const {error}=await S.sb.from("tanks").upsert({id:t.id,data:d,position:t.position||0,updated_at:d.updatedAt}); if(error) throw error; }
function plClean(g){ const keys=new Set(PARAMS.map(p=>p.k).concat(g.custom.map(c=>c.k))); const order=g.order.filter(k=>keys.has(k)); keys.forEach(k=>{ if(!order.includes(k)) order.push(k); });
  const isDef=order.join()===PARAMS.map(p=>p.k).concat(g.custom.map(c=>c.k)).join();
  return {custom:g.custom, order:isDef?[]:order, hidden:g.hidden.filter(k=>keys.has(k))}; }
async function plSave(back){ const g=S.pl, t=curTank(); if(!g||!t||S.saving) return; S.saving=true; renderModal();
  try{ const mine=plClean(g); await tankPut(t,mine);
    const others=(S.tanks||[]).filter(x=>x.id!==t.id);
    for(const o of others){ const cp=!!g.copyTo&&(g.copyTo==="all"||g.copyTo===o.id); if(!cp&&!g.addOthers.length) continue; const oc=pCfg(o); let custom=oc.custom.slice();
      const put=def=>{ const i=custom.findIndex(c=>c.k===def.k); if(i<0) custom.push(clone(def)); else if(cp) custom[i]=clone(def); };
      if(cp){ mine.custom.forEach(put); await tankPut(o,{custom,order:mine.order.length?mine.order.concat(custom.map(c=>c.k).filter(k=>!mine.order.includes(k))):[],hidden:mine.hidden.slice()}); }
      else { g.addOthers.forEach(k=>{ const def=mine.custom.find(c=>c.k===k); if(def) put(def); }); await tankPut(o,Object.assign({},oc,{custom})); } }
    await loadTanks(); S.saving=false; if(g.copyTo&&window.tyUso) tyUso.ev("copiou_lista_param",g.copyTo==="all"?"todos":"um"); toast(g.copyTo?tt("Lista salva e copiada"):tt("Parâmetros salvos")); if(back==="test"){ S.pl=null; S.modalKind="test"; renderModal(); } else closeModalNow(); }
  catch(e){ S.saving=false; toast(errMsg(e),true); renderModal(); } }
/* formulário de um parâmetro próprio (novo ou editar) */
function pfOpen(k,from){ if(from==="chart"||!S.pl) plOpen(); const c=k&&S.pl.custom.find(x=>x.k===k);
  S.pf=c?{k:c.k,el:"",l:c.l,s:c.s||"",u:c.u||"",d:Number.isInteger(+c.d)?+c.d:2,lo:c.ok?String(c.ok[0]).replace(".",DEC):"",hi:c.ok?String(c.ok[1]).replace(".",DEC):"",others:false,from}
    :{k:null,el:"",l:"",s:"",u:"mg/L",d:2,lo:"",hi:"",others:false,from:from||"plist"};
  S.confirm={}; S.modalKind="pform"; renderModal(); }
function pfRead(){ const f=$("#pform"); if(!f||!S.pf) return; const fd=new FormData(f); ["l","s","u","lo","hi"].forEach(k=>{ if(fd.has(k)) S.pf[k]=String(fd.get(k)||""); }); if(fd.has("d")) S.pf.d=+fd.get("d"); S.pf.others=!!fd.get("others"); }
function modalPForm(){ const f=S.pf, g=S.pl; if(!f||!g) return ""; const isNew=!f.k, have=new Set(g.custom.map(c=>c.k));
  const opts=ELEM.slice().sort((a,b)=>tCmp(a.l,b.l)).map(e=>{ const k="x_"+e.s.toLowerCase(); return `<option value="${e.s}" ${f.el===e.s?"selected":""} ${have.has(k)?"disabled":""}>${esc(e.l)} (${e.s})${have.has(k)?" · "+tt("já na lista"):""}</option>`; }).join("");
  const others=(S.tanks||[]).filter(x=>x.id!==S.tank).length;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${isNew?tt("Adicionar parâmetro"):tt("Editar parâmetro")}">
    <div class="mhead"><h2>${isNew?tt("Adicionar parâmetro"):tt("Editar parâmetro")}</h2><button class="btn" data-act="pfback">${tt("Voltar")}</button></div>
    <form class="mbody" id="pform"><div class="form">
      ${isNew?`<div class="field wide"><label for="pf-el">${tt("Elemento")}</label><select id="pf-el" data-pf="el"><option value="">${tt("Escolha um elemento…")}</option>${opts}<option value="__o" ${f.el==="__o"?"selected":""}>${tt("Outro: digitar nome e unidade")}</option></select></div>`:""}
      ${!isNew||f.el?`<div class="field"><label for="pf-l">${tt("Nome")}</label><input id="pf-l" name="l" required maxlength="40" value="${esc(f.l)}"></div>
      <div class="field"><label for="pf-s">${tt("Sigla (opcional)")}</label><input id="pf-s" name="s" maxlength="6" value="${esc(f.s)}" placeholder="Sr"></div>
      <div class="field"><label for="pf-u">${tt("Unidade")}</label><input id="pf-u" name="u" maxlength="12" list="pf-ul" value="${esc(f.u)}"><datalist id="pf-ul"><option value="mg/L"><option value="µg/L"><option value="ppm"><option value="ppb"><option value="dKH"></datalist></div>
      <div class="field"><label for="pf-d">${tt("Casas decimais")}</label><select id="pf-d" name="d">${[0,1,2,3].map(n=>`<option value="${n}" ${+f.d===n?"selected":""}>${n}</option>`).join("")}</select></div>
      <div class="field wide"><span class="lbl">${tt("Faixa ideal (opcional)")}</span></div>
      <div class="field"><label for="pf-lo">${tt("Mínimo")}</label><input id="pf-lo" name="lo" inputmode="decimal" autocomplete="off" value="${esc(f.lo)}"></div>
      <div class="field"><label for="pf-hi">${tt("Máximo")}</label><input id="pf-hi" name="hi" inputmode="decimal" autocomplete="off" value="${esc(f.hi)}"></div>`:""}
    </div>
    ${!isNew||f.el?`<p class="small muted">${tt("Em branco, o app só registra e desenha o gráfico, sem cor de alerta. O app não sugere faixa sozinho; ao importar um laudo ICP você pode usar a faixa de referência do laboratório.")}${isNew?"":" "+tt("Mudar a unidade não converte os valores já registrados.")}</p>
    ${isNew&&others?`<label class="tpa-ck"><input type="checkbox" name="others" ${f.others?"checked":""}> ${tt("Adicionar também nos outros aquários")}</label>`:""}`:""}
    <div class="toolbar" style="justify-content:space-between;margin-top:10px">
      ${isNew?"<span></span>":`<button type="button" class="btn ghost danger" data-act="pfdel">${S.confirm.pfdel?tt("Toque de novo para apagar"):tt("Apagar parâmetro")}</button>`}
      <button type="submit" class="btn primary" ${!isNew||f.el?"":"disabled"}>${isNew?tt("Adicionar"):tt("Pronto")}</button></div>
    ${!isNew&&S.confirm.pfdel?`<p class="small muted">${tt("Apagar tira o parâmetro da lista. Os valores já registrados ficam guardados nos testes e voltam se você adicionar o mesmo elemento de novo. Ocultar é o caminho mais seguro.")}</p>`:""}
    </form></div></div>`; }
function pfSubmit(){ const f=S.pf, g=S.pl; if(!f||!g) return; pfRead();
  const l=f.l.trim(); if(!l){ toast(tt("Informe o nome."),true); return; }
  const a=parseNum(f.lo), b=parseNum(f.hi); if(a.bad||b.bad){ toast(tt("Confira a faixa. Use só números."),true); return; }
  if((a.v==null)!==(b.v==null)){ toast(tt("Informe o mínimo e o máximo, ou deixe os dois em branco."),true); return; }
  if(a.v!=null&&a.v>b.v){ toast(tt("O mínimo precisa ser menor que o máximo."),true); return; }
  let k=f.k; if(!k){ k=f.el&&f.el!=="__o"?"x_"+f.el.toLowerCase():"x_o"+Date.now().toString(36); if(g.custom.some(c=>c.k===k)){ toast(tt("{p} já está na lista.",{p:l}),true); return; } }
  const def={k,l,s:f.s.trim(),u:f.u.trim(),d:Math.max(0,Math.min(3,+f.d||0)),ok:a.v!=null?[a.v,b.v]:null};
  const i=g.custom.findIndex(c=>c.k===k); if(i>=0) g.custom[i]=def; else { g.custom.push(def); if(!g.order.includes(k)) g.order.push(k); g.hidden=g.hidden.filter(x=>x!==k); if(f.others) g.addOthers.push(k); }
  const from=f.from; S.pf=null; S.confirm={};
  if(from==="chart"){ S.modalKind="plist"; plSave(); return; } S.modalKind="plist"; renderModal(); }
/* v1.233 (TY-005 a TY-008): Primeiro uso 2.0. Aparece numa conta sem aquário e no aquário "Em planejamento".
   Escolhas curtas em cartões, Voltar em todo passo, o progresso fica guardado no aparelho (retomar), passos opcionais com Pular e um resumo editável no fim.
   Passos da pessoa (só na primeira vez, nunca para quem já respondeu): como te chamar, nível, unidades, o que espera do app → user_metadata
   (chamar, nivel, units, espera, onb2). Passos do aquário: tipo, nome e volume, fase (montagem, ciclagem ou com animais) com datas e precisão, foto → tanks.data.
   Nada novo no banco: só chaves novas no JSON que já existe. O tipo escolhido define as faixas ideais sozinho (tgStore).
   plan:true marca o aquário criado só para guardar a Wishlist de quem ainda planeja; onb:true mostra no Painel o card "Criar meu aquário". */
const ONB_PLAN="plan", GAL=3.785411784, POL=2.54;
/* medição de uso (uso.js): cada passo conta como "abriu_tela" com o nome do passo; os botões contam sozinhos como "toque" */
function onbEv(d,ev){ try{ if(window.tyUso) tyUso.ev(ev||"abriu_tela",d); }catch(e){} }
const ONB_SCR={conv:"onb_convite",chamar:"onb_chamar",nivel:"onb_nivel",unid:"onb_unid",espera:"onb_espera",tipo:"onb_tipo",tanque:"onb_nome",estagio:"onb_estagio",foto:"onb_foto",resumo:"onb_resumo"};
/* níveis com a voz da marca; ini/int/av seguem como código interno */
const ONB_NIV_IC={ini:"bub",int:"snork",av:"care"};
const ONB_NIV=()=>[["ini",tt("Primeiras bolhas"),tt("Estou mergulhando no hobby agora. Tenho pouca ou nenhuma experiência.")],["int",tt("Explorando o recife"),tt("Já sei navegar, mas ainda tenho muito a explorar. Tenho alguma experiência e conhecimento.")],["av",tt("Cuidando do recife"),tt("Já sobrevivi a algumas ciclagens e muitas batalhas com algas. Tenho bastante experiência no hobby.")]];
/* ícones do primeiro uso (linha 24x24 em degradê da marca); peixes e alga vêm de CAT_ICON */
const ONB_IC={
bub:'<circle cx="8.5" cy="15" r="5"/><circle cx="16.5" cy="7.5" r="3.2"/><circle cx="18.5" cy="16.5" r="2"/><path d="M6.3 13.2a2.6 2.6 0 0 1 2-1.6"/>',
snork:'<path d="M2.5 11.5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v1.5a3 3 0 0 1-3 3h-2.2L9.5 14.3 7.7 16H5.5a3 3 0 0 1-3-3z"/><path d="M20 3.5v11.5a4.5 4.5 0 0 1-4.5 4.5H13"/>',
care:'<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z"/><path d="M12 17.2v-4.4M12 12.8l-2.2-2.4M12 12.8l2.2-2.4"/>',
temp:'<path d="M10 5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z"/><path d="M12 9.5v6.5"/><path d="M16.8 6.5h2M16.8 9.5h2"/>',
vol:'<rect x="3.5" y="5.5" width="17" height="14" rx="2"/><path d="M3.5 10.5c2.8 1.6 5.7 1.6 8.5 0s5.7-1.6 8.5 0"/>',
sal:'<path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5z"/><path d="M10 14.8v.01M12.6 12.6v.01M13.6 16.4v.01"/>',
tube:'<path d="M8 3.5h6"/><path d="M9 3.5v13.5a2 2 0 0 0 4 0V3.5"/><path d="M9 11.5h4"/><path d="M18 9s-1.6 1.8-1.6 2.9a1.6 1.6 0 0 0 3.2 0C19.6 10.8 18 9 18 9z"/>',
fish:'<path d="M6 12c2.2-3.4 5-4.8 8-4.8 3 0 5.4 2.2 6.5 4.8-1.1 2.6-3.5 4.8-6.5 4.8-3 0-5.8-1.4-8-4.8z"/><path d="M6 12 2.5 8.5v7z"/><path d="M16.3 10.8v.01"/>',
mark:'<path d="M7 3.5h10a1 1 0 0 1 1 1V20l-6-3.8L6 20V4.5a1 1 0 0 1 1-1z"/><path d="M12 12.6s-2.6-1.6-2.6-3.3a1.3 1.3 0 0 1 2.6-.4 1.3 1.3 0 0 1 2.6.4c0 1.7-2.6 3.3-2.6 3.3z"/>',
bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
duo:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9" r="2.4"/><path d="M15.6 13.7A4.6 4.6 0 0 1 20.5 18"/>',
book:'<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>',
mix:'<path d="M7.5 20.5v-5.5M7.5 15 4.8 12V8.5M7.5 15l2.7-3V7.5M4.8 8.5V6.5M10.2 7.5V5.5"/><path d="M13 10c1.3-1.9 2.9-2.6 4.4-2.6 1.6 0 2.8 1.2 3.4 2.6-.6 1.4-1.8 2.6-3.4 2.6-1.5 0-3.1-.7-4.4-2.6z"/><path d="M13 10l-1.6-1.4v2.8z"/><path d="M3.5 20.5h17"/>',
sps:'<path d="M12 20.5v-6M12 14.5l-4-4V6.5M12 14.5l4-4V5.5M8 9 5.5 7V5M16 8.5l2.5-2V4.5M12 14.5V9"/><path d="M6.5 20.5h11"/>',
acan:'<circle cx="12" cy="12" r="3"/><circle cx="17.5" cy="15.2" r="3"/><circle cx="12" cy="18.4" r="3"/><circle cx="6.5" cy="15.2" r="3"/><circle cx="6.5" cy="8.8" r="3"/><circle cx="12" cy="5.6" r="3"/><circle cx="17.5" cy="8.8" r="3"/><path d="M12 12v.01M17.5 15.2v.01M12 18.4v.01M6.5 15.2v.01M6.5 8.8v.01M12 5.6v.01M17.5 8.8v.01"/>',
zoa:'<circle cx="12" cy="12" r="4.3"/><path d="M11 12h2"/><path d="M17.6 12h2.7M17 14.4l2.5 1.2M15.5 16.4l1.7 2.1M13.2 17.5l.6 2.6M10.8 17.5l-.6 2.6M8.5 16.4l-1.7 2.1M7 14.4l-2.5 1.2M6.4 12H3.7M7 9.6 4.5 8.4M8.5 7.6 6.8 5.5M10.8 6.5l-.6-2.6M13.2 6.5l.6-2.6M15.5 7.6l1.7-2.1M17 9.6l2.5-1.2"/>',
pencil:'<path d="M4 20l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M13.8 7.2l3 3"/>',
wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.4-3.4a6 6 0 0 1-7.9 7.9l-6.4 6.4a2.1 2.1 0 0 1-3-3l6.4-6.4a6 6 0 0 1 7.9-7.9z"/>',
cycle:'<path d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3M4.5 12a7.5 7.5 0 0 1 12.8-5.3"/><path d="M17.5 3.2v3.4h-3.4M6.5 20.8v-3.4h3.4"/><path d="M12 12v.01M10.2 13.6v.01M13.8 10.6v.01"/>',
tank:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 12c1.3-1.9 2.9-2.6 4.4-2.6 1.6 0 2.8 1.2 3.4 2.6-.6 1.4-1.8 2.6-3.4 2.6-1.5 0-3.1-.7-4.4-2.6z"/><path d="M8 12 6.4 10.6v2.8z"/>',
compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
q:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17.1v.01"/>'};
const ONB_IC_CAT={peixes:"peixes",alga:"alga"};
const ONB_TIPO_IC={reef:"mix",sps:"sps",lps:"acan",softs:"zoa",fish:"peixes",macro:"alga",plan:"pencil"};
/* devolve o SVG do ícone; o degradê #onbg/#onbgf é criado uma vez no documento */
function onbIc(k){ if(!k) return ""; onbGrad();
  if(ONB_IC_CAT[k]&&typeof CAT_ICON!=="undefined"&&CAT_ICON[ONB_IC_CAT[k]]) return `<svg class="onb-svg f" viewBox="0 0 512 512" aria-hidden="true" focusable="false">${CAT_ICON[ONB_IC_CAT[k]]}</svg>`;
  return ONB_IC[k]?`<svg class="onb-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ONB_IC[k]}</svg>`:k; }
function onbGrad(){ if(document.getElementById("onbg")) return; const st='<stop offset="0" class="g1"/><stop offset=".5" class="g2"/><stop offset="1" class="g3"/>';
  document.body.insertAdjacentHTML("beforeend",`<svg class="onb-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="onbg" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">${st}</linearGradient><linearGradient id="onbgf" x1="0" y1="0" x2="1" y2="1">${st}</linearGradient></defs></svg>`); }
const ONB_ESP=()=>[["param","tube",tt("Acompanhar os parâmetros da água")],["hab","fish",tt("Organizar os habitantes")],["wish","mark",tt("Planejar compras na Wishlist")],["lemb","bell",tt("Lembrar de TPA, testes e manutenção")],["junto","duo",tt("Cuidar junto com outro Aquarista")],["aprender","book",tt("Aprender sobre animais e corais")]];
const ONB_FASE=()=>[["montagem","wrench",tt("Montando"),tt("Ainda sem água salgada ou sem a ciclagem começada.")],["ciclagem","cycle",tt("Em ciclagem"),tt("Com água, esperando as bactérias se estabelecerem.")],["ativo","tank",tt("Com animais"),tt("Já tem peixes, corais ou invertebrados.")],["incerto","q",tt("Não tenho certeza"),tt("Tudo bem. Você define a fase depois, na ficha do aquário.")]];
function faseTxt(k){ const f=ONB_FASE().find(x=>x[0]===k); return f?f[2]:""; }
function onbTypes(){ return TG_PRESETS.map(p=>({k:p.k,l:p.l,d:p.d})).concat([{k:ONB_PLAN,l:tt("Ainda estou planejando"),d:tt("Você favorita animais e corais agora e cria o aquário quando quiser.")}]); }
/* a pessoa já respondeu os passos dela? (conta nova: não; quem já usa o app: sim, e ajusta em Conta → Meu perfil) */
function onbUserDone(){ const m=uMeta(); return !!(m.onb2||m.units||m.nivel||m.chamar); }
const ONB_KEY=()=>"ty-onb-"+(myUid()||"x");
function onbStore(){ const o=S.onb; if(!o||o.tid) return; try{ localStorage.setItem(ONB_KEY(),JSON.stringify(Object.assign({},o,{seen:null,fromSum:false}))); }catch(e){} }
function onbForget(){ try{ localStorage.removeItem(ONB_KEY()); }catch(e){} }
function onbNew(tid){ const t=tid?S.tanks.find(x=>x.id===tid):null;
  if(!t){ let sv=null; try{ sv=JSON.parse(localStorage.getItem(ONB_KEY())||"null"); }catch(e){}
    if(sv&&sv.step&&ONB_SCR[sv.step]&&sv.v===2){ S.onb=Object.assign(sv,{resumed:sv.step!=="conv"}); if(S.onb.resumed) onbEv(sv.step,"onb_retomou"); return; } }
  const m=uMeta(), u=m.units?uPref():uGuess();
  S.onb={v:2, step:t?"tipo":"conv", tid:t?t.id:null, user:!t&&!onbUserDone(), chamar:String(m.chamar||m.nome||""), nivel:m.nivel||"", ut:u.t, uv:u.v, us:u.s, espera:Array.isArray(m.espera)?m.espera.slice():[],
    type:"reef", name:t&&!t.plan?t.name||"":"", liters:t&&t.liters!=null?String(+(+t.liters/(u.v==="gal"?GAL:1)).toFixed(u.v==="gal"?2:1)).replace(".",DEC):"", vu:u.v, du:u.v==="gal"?"in":"cm", calc:false, dl:"", dw:"", dh:"",
    stage:"", setupAt:"", setupPrec:"d", startedAt:"", startedPrec:"d", photo:"", light:"", uploads:[]}; }
function onbSteps(o){ return (o.user?["chamar","nivel","unid","espera"]:[]).concat(o.type===ONB_PLAN?["tipo"]:["tipo","tanque","estagio","foto","resumo"]); }
const onbNum=x=>{ const r=parseNum(x); return r.bad||r.v==null||r.v<=0?null:r.v; };
const onbFmtV=v=>v==null?"":Number(v).toLocaleString(LOC,{maximumFractionDigits:v<10?1:0,useGrouping:false});
/* volume bruto do vidro, na unidade escolhida (litros ou galões americanos) */
function onbCalcV(o){ const a=onbNum(o.dl), b=onbNum(o.dw), c=onbNum(o.dh); if(a==null||b==null||c==null) return null;
  const k=o.du==="in"?POL:1, L=a*k*b*k*c*k/1000; return o.vu==="gal"?L/GAL:L; }
function onbHead(){ const o=S.onb, st=onbSteps(o), i=st.indexOf(o.step)+1, n=st.length;
  return `<div class="onb-top"><button type="button" class="btn onb-back" data-act="onbback" aria-label="${tt("Voltar")}">‹</button><span class="small muted">${tt("Passo {i} de {n}",{i,n})}</span><span class="onb-sp"></span></div>
  <div class="onb-bar" aria-hidden="true">${st.map((_,j)=>`<span class="${j<i?"on":""}"></span>`).join("")}</div>
  ${o.resumed?`<p class="small muted onb-res">${tt("Continuando de onde você parou.")}</p>`:""}`; }
function onbCta(act,label,sec){ return `<div class="onb-cta"><button type="button" class="btn primary onb-go" data-act="${act}" ${S.saving?"disabled":""}>${label}</button>${sec||""}</div>`; }
const onbSkipBtn=()=>`<button type="button" class="btn ghost onb-skip" data-act="onbskipstep">${tt("Pular")}</button>`;
function onbSeg(act,cur,opts,lab,extra){ return `<div class="onb-seg onb-seg-sm" role="radiogroup" aria-label="${lab}">${opts.map(([k,l])=>`<button type="button" role="radio" aria-checked="${cur===k}" data-act="${act}" data-v="${k}"${extra||""}>${l}</button>`).join("")}</div>`; }
/* cartão de escolha curta (rádio ou caixa de seleção) */
function onbCard(act,k,on,ic,t,s,multi){ return `<button type="button" class="card onb-card" role="${multi?"checkbox":"radio"}" aria-checked="${!!on}" data-act="${act}" data-v="${k}">${ic?`<span class="onb-oi" aria-hidden="true">${onbIc(ic)}</span>`:""}<span class="onb-ot"><b>${t}</b>${s?`<span class="small muted">${s}</span>`:""}</span><span class="onb-ck" aria-hidden="true"></span></button>`; }
/* data com precisão: dia exato, só o mês ou não sei (TY-008) */
function precField(pre,f,label,val,prec){ const id=pre+"-"+f;
  return `<div class="field onb-dt"><div class="onb-lrow"><span class="onb-lb" id="${id}-l">${label}</span>${onbSeg(pre==="onb"?"onbprec":"tkprec",prec,[["d",tt("Dia")],["m",tt("Mês")],["u",tt("Não sei")]],label,` data-f="${f}"`)}</div>
    ${prec==="u"?"":`<input id="${id}" ${pre==="onb"?"data-onb":"data-tk"}="${f}At" type="${prec==="m"?"month":"date"}" max="${prec==="m"?today().slice(0,7):today()}" placeholder="${prec==="m"?tt("AAAA-MM"):""}" aria-labelledby="${id}-l" value="${esc(val||"")}">`}</div>`; }
function precSet(o,f,v){ const k=f+"At", pk=f+"Prec", cur=String(o[k]||""); o[pk]=v; o[k]=v==="u"?"":v==="m"?cur.slice(0,7):(/^\d{4}-\d{2}-\d{2}$/.test(cur)?cur:""); }
function precOk(v,p){ return !v||p==="u"||(p==="m"?/^\d{4}-\d{2}$/.test(v):/^\d{4}-\d{2}-\d{2}$/.test(v)); }
function dateTxt(v,p){ if(!v||p==="u") return tt("Não sei"); if(p==="m"){ const d=new Date(v+"-15T12:00:00"); return isNaN(d)?v:d.toLocaleDateString(LOC,{month:"long",year:"numeric"}); } return fmtDate(v); }
function unitsTxt(t,v,s){ return [t==="f"?"°F":"°C",v==="gal"?tt("Galões"):tt("Litros"),s==="ppt"?"ppt":tt("Densidade (SG)")].join(" · "); }
function onbUnitsHTML(o,act){ const UIC={ut:"temp",uv:"vol",us:"sal"}, row=(f,l,opts)=>`<div class="field"><span class="onb-lb onb-lbi"><span class="onb-oi sm" aria-hidden="true">${onbIc(UIC[f])}</span>${l}</span>${onbSeg(act,o[f],opts,l,` data-f="${f}"`).replace("onb-seg-sm","")}</div>`;
  return row("ut",tt("Temperatura"),[["c","°C"],["f","°F"]])+row("uv",tt("Volume"),[["l",tt("Litros")],["gal",tt("Galões")]])+row("us",tt("Salinidade"),[["sg",tt("Densidade (SG)")],["ppt","ppt"]]); }
function vOnb(){ if(!S.onb) onbNew(); const o=S.onb; let body="", cta="";
  if(!ONB_SCR[o.step]) o.step=o.tid?"tipo":"conv";
  if(o.seen!==o.step){ o.seen=o.step; onbEv(ONB_SCR[o.step]+(o.tid?"_plan":"")); }
  const goOn=o.fromSum?tt("Voltar ao resumo"):tt("Continuar");
  if(o.step==="conv") return `<section class="sec onb onb-c">
    <div class="onb-mid"><img class="onb-logo" src="icons/mark.png" alt="" width="96" height="96"><h1>${tt("Uma nova jornada começa aqui.")}</h1><p class="muted">${tt("Vamos criar o seu reef. Leva uns 2 minutos, e dá para pular o que você ainda não souber.")}</p></div>
    ${onbCta("onbnext",tt("Começar"))}</section>`;
  if(o.step==="chamar"){ body=`<h1>${tt("Como podemos te chamar?")}</h1>
    <div class="field"><label for="onb-chamar">${tt("Nome ou apelido")}</label><input id="onb-chamar" data-onb="chamar" maxlength="40" autocomplete="given-name" value="${esc(o.chamar)}"></div>
    <p class="small muted onb-tip">${tt("Usamos só para falar com você aqui no app.")}</p>`; cta=onbCta("onbnext",goOn,onbSkipBtn()); }
  else if(o.step==="nivel"){ body=`<h1>${tt("Como está sua jornada no aquarismo?")}</h1>
    <div class="onb-cards onb-v" role="radiogroup" aria-label="${tt("Nível")}">${ONB_NIV().map(([k,t,s])=>onbCard("onbnivel",k,o.nivel===k,ONB_NIV_IC[k],t,s)).join("")}</div>`; cta=onbCta("onbnext",goOn,onbSkipBtn()); }
  else if(o.step==="unid"){ body=`<h1>${tt("Quais unidades você usa?")}</h1>${onbUnitsHTML(o,"onbunit")}
    <p class="small muted onb-tip">${tt("O app converte tudo sozinho, mas você pode alterar depois.")}</p>`; cta=onbCta("onbnext",goOn); }
  else if(o.step==="espera"){ body=`<h1>${tt("O que você espera fazer com o app?")}</h1><p class="muted">${tt("Escolha quantas quiser.")}</p>
    <div class="onb-cards" role="group" aria-label="${tt("O que você espera do app")}">${ONB_ESP().map(([k,ic,t])=>onbCard("onbesp",k,o.espera.includes(k),ic,t,"",true)).join("")}</div>`; cta=onbCta("onbnext",goOn,onbSkipBtn()); }
  else if(o.step==="tipo"){ const ty=onbTypes().filter(x=>!(o.tid&&x.k===ONB_PLAN));
    body=`<h1>${tt("Que tipo de aquário é?")}</h1>
    <div class="onb-cards" role="radiogroup" aria-label="${tt("Tipo")}">${ty.map(x=>onbCard("onbtype",x.k,o.type===x.k,ONB_TIPO_IC[x.k===ONB_PLAN?"plan":x.k]||"",esc(x.l),esc(x.d))).join("")}</div>
    ${o.type===ONB_PLAN?"":`<p class="small muted onb-tip">${tt("O tipo define os parâmetros ideais do aquário. Dá para mudar depois em Parâmetros.")}</p>`}`;
    cta=o.type===ONB_PLAN?onbCta("onbplan",tt("Explorar a biblioteca")):onbCta("onbnext",goOn); }
  else if(o.step==="tanque"){ const U=o.du==="in"?tt("pol"):"cm";
    const dim=(k,l)=>`<div class="field"><label for="onb-${k}">${l}</label><div class="onb-suf"><input id="onb-${k}" data-onb="${k}" inputmode="decimal" autocomplete="off" value="${esc(o[k])}"><span class="onb-du">${U}</span></div></div>`;
    body=`<h1>${tt("Vamos conhecer seu aquário?")}</h1><p class="muted">${tt("Conte como ele se chama e qual é o volume.")}</p>
    <div class="field"><label for="onb-name">${tt("Nome")}</label><input id="onb-name" data-onb="name" maxlength="60" autocomplete="off" value="${esc(o.name)}" placeholder="${tt("Display, Nano, Mudário…")}"></div>
    <div class="field"><div class="onb-lrow"><label for="onb-l">${tt("Volume")}</label>${onbSeg("onbvu",o.vu,[["l",tt("Litros")],["gal",tt("Galões")]],tt("Unidade do volume"))}</div>
      <div class="onb-suf"><input id="onb-l" data-onb="liters" inputmode="decimal" autocomplete="off" value="${esc(o.liters)}"><span>${o.vu==="gal"?tt("galões"):tt("litros")}</span></div></div>
    ${o.calc?`<div class="card onb-calc"><div class="onb-lrow"><span class="onb-lb">${tt("Medidas do vidro")}</span>${onbSeg("onbdu",o.du,[["cm","cm"],["in",tt("pol")]],tt("Unidade das medidas"))}</div>
      <div class="onb-dims">${dim("dl",tt("Comprimento"))}${dim("dw",tt("Largura"))}${dim("dh",tt("Altura"))}</div>
      <p class="small muted">${tt("O volume acima é calculado sozinho. Rocha e areia ocupam uns 15% a 20% dele, então você pode diminuir o número.")}</p></div>`
    :`<button type="button" class="btn ghost onb-link" data-act="onbcalc">${tt("Calcular pelas medidas")}</button>`}`; cta=onbCta("onbnext",goOn); }
  else if(o.step==="estagio"){ body=`<h1>${tt("Em que fase ele está?")}</h1>
    <div class="onb-cards" role="radiogroup" aria-label="${tt("Fase do aquário")}">${ONB_FASE().map(([k,ic,t,s])=>onbCard("onbstage",k,o.stage===k,ic,t,s)).join("")}</div>
    ${o.stage?precField("onb","setup",tt("Quando essa história começou?"),o.setupAt,o.setupPrec)+(o.stage==="montagem"||o.stage==="incerto"?"":precField("onb","started",tt("Quando a ciclagem começou?"),o.startedAt,o.startedPrec)):""}
    <p class="small muted onb-tip">${tt("O app nunca considera um aquário ciclado só pelo tempo. Quem muda a fase é você, na ficha do aquário.")}</p>`; cta=onbCta("onbnext",goOn,onbSkipBtn()); }
  else if(o.step==="foto"){ const L=[["blue",tt("Azul")],["white",tt("Branca")],["ref",tt("Da internet")]];
    body=`<h1>${tt("Que tal adicionar uma foto do seu reef agora para acompanhar a evolução?")}</h1>
    ${o.photo?`<div class="onb-ph"><img data-pid="${esc(o.photo)}" src="${esc(imgURL(o.photo))}" alt="${tt("Foto escolhida do aquário")}"><button type="button" class="btn sm" data-act="onbphoto">${tt("Trocar foto")}</button></div>
    <div class="field"><span class="onb-lb" id="onb-luz">${tt("Como está a luz nesta foto?")}</span><div class="onb-seg" role="radiogroup" aria-labelledby="onb-luz">${L.map(([k,l])=>`<button type="button" role="radio" aria-checked="${o.light===k}" data-act="onblight" data-v="${k}"><span class="dot ${k}"></span>${l}</button>`).join("")}</div></div>`
    :`<button type="button" class="onb-pick" data-act="onbphoto"><span aria-hidden="true">📷</span>${tt("Escolher foto")}</button>`}`;
    cta=onbCta("onbnext",goOn,o.photo?`<button type="button" class="btn ghost onb-skip" data-act="onbnophoto">${tt("Remover foto")}</button>`:onbSkipBtn()); }
  else { /* resumo editável */
    const ty=onbTypes().find(x=>x.k===o.type), L=onbLiters(o);
    const row=(st,l,v)=>`<div class="onb-sr"><span class="onb-st"><span class="small muted">${l}</span><b>${v}</b></span><button type="button" class="btn sm ghost" data-act="onbgo" data-v="${st}" aria-label="${tt("Alterar {c}",{c:l})}">${tt("Alterar")}</button></div>`;
    const nv=ONB_NIV().find(x=>x[0]===o.nivel), esp=ONB_ESP().filter(x=>o.espera.includes(x[0])).map(x=>x[2]);
    const kn=(v,p)=>!!v||p==="u";
    const fase=o.stage?[faseTxt(o.stage)].concat(kn(o.setupAt,o.setupPrec)?[tt("montagem: {d}",{d:dateTxt(o.setupAt,o.setupPrec)})]:[]).concat(o.stage!=="montagem"&&o.stage!=="incerto"&&kn(o.startedAt,o.startedPrec)?[tt("ciclagem: {d}",{d:dateTxt(o.startedAt,o.startedPrec)})]:[]).join(" · "):tt("Não informada");
    body=`<h1>${tt("Confira antes de criar")}</h1>
    ${o.user?`<div class="card onb-sum"><span class="onb-sh">${tt("Sobre você")}</span>
      ${row("chamar",tt("Como te chamamos"),o.chamar.trim()?esc(o.chamar.trim()):tt("Sem nome"))}
      ${row("nivel",tt("Experiência"),nv?nv[1]:tt("Não informada"))}
      ${row("unid",tt("Unidades"),unitsTxt(o.ut,o.uv,o.us))}
      ${row("espera",tt("O que você espera do app"),esp.length?esp.map(esc).join(", "):tt("Não informado"))}</div>`:""}
    <div class="card onb-sum"><span class="onb-sh">${tt("Seu aquário")}</span>
      ${row("tipo",tt("Tipo"),esc(ty?ty.l:""))}
      ${row("tanque",tt("Nome e volume"),esc(String(o.name||"").trim()||tt("Meu reef"))+(L?" · "+esc(o.vu==="gal"?tNum(+(L/GAL).toFixed(1))+" gal":tNum(L)+" L"):""))}
      ${row("estagio",tt("Fase"),esc(fase))}
      ${row("foto",tt("Foto"),o.photo?tt("Com foto"):tt("Sem foto"))}</div>`;
    cta=onbCta("onbcreate",o.tid?tt("Salvar meu aquário"):tt("Criar meu aquário")); }
  return `<section class="sec onb">${onbHead()}<div class="onb-body">${body}</div>${cta}</section>`; }
/* fim: "Por onde você quer começar?" (a ordem segue o que a pessoa disse que espera do app) */
function vOnbDone(){ const d=S.onbDone||{}; if(!d.seen){ d.seen=1; onbEv("onb_pronto"); } setTimeout(betaTour,0);
  const op=(a,ic,t,s)=>`<button type="button" class="card onb-opt" data-act="${a}"><span class="onb-oi" aria-hidden="true">${onbIc(ic)}</span><span class="onb-ot"><b>${t}</b><span class="small muted">${s}</span></span><span class="onb-ar" aria-hidden="true">›</span></button>`;
  const esp=Array.isArray(uMeta().espera)?uMeta().espera:[];
  const opts=[[["param"],op("onbtest","tube",tt("Registrar meu primeiro teste"),tt("Anote os parâmetros da água de hoje."))],[["hab"],op("onbhab","mix",tt("Cadastrar meu primeiro habitante"),tt("Um coral, peixe ou invertebrado que já está no aquário."))],
    [["wish","aprender"],op("onblib","book",tt("Conhecer novos animais"),tt("Veja a biblioteca e guarde os favoritos na Wishlist."))],[[],op("onbtour","compass",tt("Conhecer o app"),tt("Um passeio rápido pelas telas principais."))]];
  const sc=x=>x[0].some(k=>esp.includes(k))?0:1; const ord=opts.map((x,i)=>[x,i]).sort((a,b)=>sc(a[0])-sc(b[0])||a[1]-b[1]).map(x=>x[0][1]);
  const ch=String(uMeta().chamar||"").trim();
  return `<section class="sec onb">
    <div class="onb-done"><span class="onb-ic ok sm" aria-hidden="true">✓</span><p class="onb-ok-t"><b>${tt("Seu aquário está cadastrado!")}</b></p><p class="small muted onb-slogan">${tt("Seu aquário te agradece.")}</p><h1>${ch?tt("Por onde você quer começar, {n}?",{n:esc(ch)}):tt("Por onde você quer começar?")}</h1></div>
    <div class="onb-opts">${ord.join("")}</div>
    <div class="onb-cta"><button type="button" class="btn ghost onb-skip" data-act="onbdone">${tt("Agora não")}</button></div></section>`; }
/* card do Painel só no aquário "Em planejamento": criar o aquário de verdade quando ele existir (as abas vazias já convidam para o resto) */
function onbCard2(){ const t=curTank(); if(!t||!t.plan||!t.onb||S.ro) return "";
  return `<section class="sec"><div class="card onb-next"><button type="button" class="onb-nx" data-act="onbstart"><span><span class="small onb-k">${tt("Próximo passo")}</span><b>${tt("Criar meu aquário")}</b><span class="small muted">${tt("Quando o aquário existir, preencha os dados dele.")}</span></span><span class="onb-ar" aria-hidden="true">›</span></button>
    <button type="button" class="btn ghost onb-x" data-act="onbhide" aria-label="${tt("Esconder próximo passo")}">✕</button></div></section>`; }
/* saudação do Painel retirada na v1.240 (pedido do Álvaro: ficava solta); o calor vem das frases de tendência (TY-013). Função mantida para reaproveitar */
function greetHTML(){ if(S.ro||!S.session) return ""; const n=String(uMeta().chamar||"").trim(), h=new Date().getHours();
  const g=h>=5&&h<12?(n?tt("Bom dia, {n}!",{n:esc(n)}):tt("Bom dia")):h>=12&&h<18?(n?tt("Boa tarde, {n}!",{n:esc(n)}):tt("Boa tarde")):(n?tt("Boa noite, {n}!",{n:esc(n)}):tt("Boa noite"));
  return `<p class="pn-hi">${g}</p>`; }
/* fase declarada + "Dia N" (só com data exata); nunca diz que o aquário está ciclado pelo tempo (TY-008) */
function faseLine(){ const t=curTank(); if(!t) return ""; const n=dayN(today()), f=t.stage&&t.stage!=="incerto"?faseTxt(t.stage):"";
  const parts=[f?`<span class="chip neutral">${esc(f)}</span>`:"", t.stage!=="montagem"&&n!=null&&n>=0?esc(tt("Dia {n} desde a ciclagem",{n})):""].filter(Boolean);
  return parts.length?`<p class="small muted pn-fase">${parts.join(" ")}</p>`:""; }
/* dica curta para quem disse que é iniciante (TY-007: o nível muda dicas, nunca esconde funções) */
const TIP_FASE={montagem:tt("Enquanto monta, já dá para registrar os testes da água. Assim você acompanha a evolução desde o começo."),ciclagem:tt("Na ciclagem, registre os testes com frequência para ver a evolução no gráfico. Quem decide quando a ciclagem terminou é você."),ativo:tt("Testar a água com regularidade e registrar aqui mostra as tendências antes de virarem problema."),incerto:tt("Registrar os testes da água ajuda a entender em que fase o aquário está. Quando souber, mude a fase na ficha do aquário.")};
function tipCard(){ const t=curTank(), st=t&&(t.stage||"ativo"); if(S.ro||!t||uMeta().nivel!=="ini"||!TIP_FASE[st]) return ""; const k="ty-tip-"+t.id+"-"+st; try{ if(localStorage.getItem(k)) return ""; }catch(e){}
  return `<section class="sec"><div class="card onb-next pn-tip"><span class="pn-tt"><span class="small onb-k">${tt("Dica")}</span><span>${esc(TIP_FASE[st])}</span></span><button type="button" class="btn ghost onb-x" data-act="tipx" data-k="${esc(k)}" aria-label="${tt("Esconder dica")}">✕</button></div></section>`; }
function onbTankData(t){ const d=Object.assign({},t||{}); delete d.id; delete d.position; return d; }
async function onbPatch(id,patch){ const t=S.tanks.find(x=>x.id===id); if(!t) return; const d=Object.assign(onbTankData(t),patch,{updatedAt:new Date().toISOString()});
  Object.keys(d).forEach(k=>{ if(d[k]===undefined) delete d[k]; });
  const {error}=await S.sb.from("tanks").update({data:d,updated_at:d.updatedAt}).eq("id",id); if(error) throw error; }
function onbDrop(keep){ const o=S.onb; if(!o) return; const up=(o.uploads||[]).filter(x=>x&&x!==keep); if(up.length&&S.sb) S.sb.storage.from("photos").remove(up).catch(()=>{}); o.uploads=[]; }
function onbGoPainel(){ if(S.view!=="painel"){ history.replaceState(null,"",location.pathname+location.search+"#painel"); S.view="painel"; } }
/* volume digitado, sempre guardado em litros */
function onbLiters(o){ const v=onbNum(o.liters); if(v==null) return null; return +(o.vu==="gal"?v*GAL:v).toFixed(1); }
/* respostas da pessoa → user_metadata (e cópia das unidades no aparelho). Falha de rede não impede criar o aquário. */
async function metaSave(data){ const u=S.session&&S.session.user; if(!u) return false; u.user_metadata=Object.assign({},u.user_metadata||{},data); if(data.units) uLocal(data.units); _uV=null;
  try{ const {error}=await S.sb.auth.updateUser({data}); if(error) throw error; return true; }catch(e){ toast(tt("Não deu para salvar suas preferências agora. Você pode ajustá-las depois em Conta → Meu perfil."),true); return false; } }
async function onbSaveUser(o){ if(!o.user||o.userSaved) return; const data={chamar:String(o.chamar||"").trim(), nivel:o.nivel||"", units:{t:o.ut,v:o.uv,s:o.us}, espera:o.espera.slice(), onb2:today()};
  await metaSave(data); o.userSaved=true;
  onbEv(data.chamar?"onb_chamar_informou":"onb_chamar_pulou"); onbEv("onb_nivel_"+(data.nivel||"pulou")); onbEv("onb_unid_"+o.ut+"_"+o.uv+"_"+o.us);
  if(data.espera.length) data.espera.forEach(k=>onbEv("onb_espera_"+k)); else onbEv("onb_espera_pulou"); }
function onbStageData(o,d){ ["stage","setupAt","setupPrec","startedAt","startedPrec"].forEach(k=>delete d[k]); d.startedAt="";
  if(!o.stage) return; d.stage=o.stage;
  if(o.setupPrec==="u") d.setupPrec="u"; else if(o.setupAt){ d.setupAt=o.setupAt; d.setupPrec=o.setupPrec; }
  if(o.stage!=="montagem"&&o.stage!=="incerto"){ if(o.startedPrec==="u") d.startedPrec="u"; else if(o.startedAt){ d.startedAt=o.startedAt; d.startedPrec=o.startedPrec; } } }
async function onbSave(){ const o=S.onb; if(!o||S.saving) return;
  if(o.photo&&!o.light){ o.step="foto"; render(); toast(tt("Escolha a luz da foto: azul, branca ou da internet."),true); return; }
  const name=String(o.name||"").trim()||tt("Meu reef");
  const cur=o.tid?S.tanks.find(x=>x.id===o.tid):null;
  const d=Object.assign(cur?onbTankData(cur):{dims:{l:null,w:null,h:null},startedAt:""},{name,liters:onbLiters(o),updatedAt:new Date().toISOString()});
  delete d.plan; delete d.onb; delete d.targets; delete d.ttype; onbStageData(o,d);
  if(o.calc){ const k=o.du==="in"?POL:1, cm=x=>{ const v=onbNum(x); return v==null?null:+(v*k).toFixed(1); }; const dm={l:cm(o.dl),w:cm(o.dw),h:cm(o.dh)}; if(dm.l&&dm.w&&dm.h) d.dims=dm; }
  const pr=TG_PRESETS.find(p=>p.k===o.type); if(pr){ const st=tgStore(tgResolve(pr)); d.targets=st.targets; d.ttype=st.ttype; }
  if(o.photo){ d.photo=o.photo; d.photoLight=o.light; }
  const id=o.tid||rid("k"); const pos=cur?cur.position||0:(S.tanks.reduce((m,t)=>Math.max(m,t.position||0),-1)+1);
  S.saving=true; render();
  try{ await onbSaveUser(o);
    const {error}=await S.sb.from("tanks").upsert({id,data:d,position:pos,updated_at:d.updatedAt}); if(error) throw error;
    if(cur&&cur.photo&&d.photo&&cur.photo!==d.photo) trashPhotos([{path:cur.photo,kind:"tank",ref_id:id,ref_name:name}]);
    onbDrop(d.photo); onbForget(); S.onb=null; S.onbDone={name}; S.saving=false;
    onbEv(d.photo?"onb_foto_enviada":"onb_foto_pulada"); onbEv("onb_estagio_"+(o.stage||"pulou"));
    onbEv("onb_criou_"+o.type); if(o.calc) onbEv("onb_volume_medidas"); if(o.vu==="gal") onbEv("onb_volume_galoes");
    onbGoPainel(); await loadTanks(); setTank(id);
  }catch(e){ S.saving=false; toast(errMsg(e),true); render(); } }
function onbLib(ini){ S.lib=Object.assign(S.lib||{cat:"",q:"",reef:false,mine:false},{ini:!!ini,fit:false,n:LIB_PAGE}); location.hash="#biblioteca"; }
function onbGo(step){ const o=S.onb; if(!o) return; o.step=step; o.resumed=false; onbStore(); render(); window.scrollTo(0,0); }
function onbNext(){ const o=S.onb; if(!o) return;
  if(o.step==="tanque"){ const r=parseNum(o.liters); if(r.bad||(r.v!=null&&r.v<=0)){ toast(tt("Confira o volume. Use só números, ou deixe em branco se ainda não souber."),true); return; } }
  if(o.step==="estagio"&&!(precOk(o.setupAt,o.setupPrec)&&precOk(o.startedAt,o.startedPrec))){ toast(tt("Data incompleta. Escolha a data ou toque em Não sei."),true); return; }
  if(o.step==="foto"&&o.photo&&!o.light){ toast(tt("Escolha a luz da foto: azul, branca ou da internet."),true); return; }
  if(o.step==="unid"&&!o.tid){ o.vu=o.uv; o.du=o.uv==="gal"?"in":"cm"; }
  const st=onbSteps(o);
  if(o.fromSum&&o.step!=="conv"){ o.fromSum=false; onbGo(o.type===ONB_PLAN?"tipo":"resumo"); return; }
  const nx=o.step==="conv"?st[0]:st[st.indexOf(o.step)+1]||"resumo";
  if(nx==="tanque"&&!o.name) o.name=tt("Meu reef");
  onbGo(nx); }
Object.assign(A,{
  onbnext(){ onbNext(); },
  onbskipstep(){ const o=S.onb; if(!o) return;
    if(o.step==="chamar") o.chamar=""; else if(o.step==="nivel") o.nivel=""; else if(o.step==="espera") o.espera=[];
    else if(o.step==="estagio"){ o.stage=""; o.setupAt=""; o.startedAt=""; } else if(o.step==="foto"){ onbDrop(); o.photo=""; o.light=""; }
    onbNext(); },
  onbback(){ const o=S.onb; if(!o) return; if(o.fromSum){ o.fromSum=false; onbGo("resumo"); return; } const st=onbSteps(o), i=st.indexOf(o.step);
    if(i<=0){ if(o.tid){ onbDrop(); S.onb=null; render(); } else onbGo("conv"); } else onbGo(st[i-1]); },
  onbgo(el){ const o=S.onb; if(!o) return; o.fromSum=true; o.step=el.dataset.v; o.resumed=false; render(); window.scrollTo(0,0); },
  onbnivel(el){ const o=S.onb; if(!o) return; o.nivel=o.nivel===el.dataset.v?"":el.dataset.v; onbStore(); render(); },
  onbunit(el){ const o=S.onb; if(!o) return; o[el.dataset.f]=el.dataset.v; onbStore(); render(); },
  onbesp(el){ const o=S.onb; if(!o) return; const k=el.dataset.v; o.espera=o.espera.includes(k)?o.espera.filter(x=>x!==k):o.espera.concat(k); onbStore(); render(); },
  onbtype(el){ const o=S.onb; if(!o) return; o.type=el.dataset.v; onbStore(); render(); },
  onbstage(el){ const o=S.onb; if(!o) return; o.stage=el.dataset.v; onbStore(); render(); },
  onbprec(el){ const o=S.onb; if(!o) return; precSet(o,el.dataset.f,el.dataset.v); onbStore(); render(); },
  onbcalc(){ const o=S.onb; if(!o) return; o.calc=true; render(); const f=document.getElementById("onb-dl"); if(f) f.focus(); },
  onbvu(el){ const o=S.onb; if(!o||o.vu===el.dataset.v) return; const v=onbNum(o.liters);
    o.vu=el.dataset.v; if(v!=null) o.liters=onbFmtV(o.vu==="gal"?v/GAL:v*GAL); onbStore(); render(); },
  onbdu(el){ const o=S.onb; if(!o||o.du===el.dataset.v) return; const k=el.dataset.v==="in"?1/POL:POL;
    ["dl","dw","dh"].forEach(f=>{ const v=onbNum(o[f]); if(v!=null) o[f]=Number(v*k).toLocaleString(LOC,{maximumFractionDigits:el.dataset.v==="in"?2:1,useGrouping:false}); });
    o.du=el.dataset.v; render(); },
  async onbphoto(){ const o=S.onb; if(!o) return; const id=await uploadPhoto(4/3); if(!id||!S.onb) return; o.uploads.push(id); o.photo=id; o.light=""; onbStore(); render();
    const l=await askLight(); if(l&&S.onb){ S.onb.light=l; onbStore(); render(); } },
  onbnophoto(){ const o=S.onb; if(!o) return; onbDrop(); o.photo=""; o.light=""; onbStore(); render(); },
  onblight(el){ if(!S.onb) return; S.onb.light=el.dataset.v; onbStore(); render(); },
  onbcreate(){ onbSave(); },
  async onbplan(){ if(S.saving) return; const o=S.onb; const id=rid("k"); const now=new Date().toISOString();
    const d={name:tt("Em planejamento"),dims:{l:null,w:null,h:null},liters:null,startedAt:"",photo:"",plan:true,onb:true,updatedAt:now};
    S.saving=true; render();
    try{ if(o) await onbSaveUser(o);
      const {error}=await S.sb.from("tanks").upsert({id,data:d,position:S.tanks.reduce((m,t)=>Math.max(m,t.position||0),-1)+1,updated_at:now}); if(error) throw error;
      onbEv("onb_planejando"); onbDrop(); onbForget(); S.onb=null; S.saving=false; await loadTanks(); setTank(id,true); applyTank();
      onbLib(uMeta().nivel==="ini"); toast(tt("Toque no coração para guardar na Wishlist."));
    }catch(e){ S.saving=false; toast(errMsg(e),true); render(); } },
  onbstart(){ const t=curTank(); if(!t) return; onbNew(t.id); render(); window.scrollTo(0,0); },
  onbtest(){ S.onbDone=null; render(); A.newtest(); },
  onbhab(){ S.onbDone=null; render(); A.newcoral(); },
  onblib(){ S.onbDone=null; onbLib(uMeta().nivel==="ini"); },
  onbtour(){ S.onbDone=null; render(); window.scrollTo(0,0); odNeed("tour").then(()=>requestAnimationFrame(()=>tourStart()),odFail); },
  onbdone(){ S.onbDone=null; render(); },
  async onbhide(){ const t=curTank(); if(!t) return; try{ await onbPatch(t.id,{onb:false}); await loadTanks(); }catch(e){ toast(errMsg(e),true); } },
  tipx(el){ try{ localStorage.setItem(el.dataset.k,"1"); }catch(e){} render(); },
});
document.addEventListener("input",e=>{ const k=e.target.dataset&&e.target.dataset.onb; if(!k||!S.onb) return; const o=S.onb; o[k]=e.target.value; onbStore();
  if(k==="dl"||k==="dw"||k==="dh"){ const v=onbCalcV(o); if(v!=null){ o.liters=onbFmtV(v); const f=document.getElementById("onb-l"); if(f) f.value=o.liters; } } });
["tournext","tourskip","onbtour","onbdone","onbcalc","onbvu","onbdu","onbnivel","onbunit","onbesp","onbtype","onbstage","onbprec","onbgo","onbback","tipx"].forEach(k=>OFF_OK.add(k));
