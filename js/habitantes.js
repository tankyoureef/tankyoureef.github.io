"use strict";
/* Origem (v1.84): várias origens/nomes ao mesmo tempo; nomes aparecem como chips sob a origem */
function origSelect(F,list,chip){ const vs=fixOrigF(F), opts=originOpts(list); if(opts.length<2&&!vs.length&&!(opts[0]&&opts[0].names.length)) return "";
  const c=(v,l)=>chip("store",v,l);
  return `<div class="field"><span class="flabel">${tt("Origem")}</span><div class="filters">${c("",tt("Todas"))}${opts.map(e=>c(e.k?"o:"+e.k:"__noorig",e.k?e.l:tt("Sem origem"))).join("")}</div>
    ${opts.filter(e=>e.k&&e.names.length).map(e=>`<span class="flabel sub">${tt("{o}: nome",{o:esc(e.l)})}</span><div class="filters">${e.names.map(([nk,l])=>c("s:"+e.k+"|"+nk,l)).join("")}${e.noName?c("n:"+e.k,tt("sem nome")):""}</div>`).join("")}</div>`; }
/* Filtros pelo resumo da espécie (v1.84): valores são índices das escalas de especies.js */
const rng=r=>r?Array.from({length:r[1]-r[0]+1},(_,i)=>r[0]+i):null;
const SPF_ALL=["coral","anem","fish","inv","alga"];
const SPF=[
 {k:"care",l:tt("Cuidado"),kinds:SPF_ALL,common:1,o:[tt("Iniciante"),tt("Moderado"),tt("Avançado")],g:d=>d.care},
 {k:"growth",l:tt("Crescimento"),kinds:["coral","alga"],common:1,o:[tt("Lento"),tt("Moderado"),tt("Rápido")],g:d=>d.growth},
 {k:"flow",l:tt("Fluxo"),kinds:["coral","anem"],common:1,o:[tt("Baixo"),tt("Médio"),tt("Alto")],g:d=>rng(d.flow)},
 {k:"light",l:tt("Luz"),kinds:["coral","anem","alga"],common:1,o:[tt("Baixa"),tt("Média"),tt("Alta")],g:d=>rng(d.light)},
 {k:"temper",l:tt("Temperamento"),kinds:["coral","anem","fish"],common:1,o:[tt("Pacífico"),tt("Semi-agressivo"),tt("Agressivo")],g:d=>d.t==="anem"?(d.aggr==null?null:d.aggr):d.temper==null?null:Math.min(2,d.temper)},
 {k:"size",l:tt("Tamanho adulto"),kinds:SPF_ALL,common:1,o:[tt("até 10 cm"),tt("10 a 30 cm"),tt("mais de 30 cm")],g:d=>d.adult>0?(d.adult<=10?0:d.adult<=30?1:2):null},
 {k:"minL",l:tt("Litragem mínima"),kinds:SPF_ALL,common:1,o:[tt("até 100 L"),tt("100 a 300 L"),tt("mais de 300 L")],g:d=>d.minL>0?(d.minL<=100?0:d.minL<=300?1:2):null},
 {k:"alt",l:tt("Posição no aquário"),kinds:SPF_ALL,common:1,o:[tt("Topo"),tt("Meio"),tt("Fundo")],g:d=>d.pos&&!d.pos.sump&&d.pos.alt&&d.pos.alt.length?d.pos.alt:null},
 {k:"jump",l:tt("Salta do aquário"),kinds:["fish"],common:1,o:[tt("Não"),tt("Às vezes"),tt("Muito")],g:d=>d.jump},
 {k:"reef",l:tt("Com corais"),kinds:["fish","inv"],common:1,o:[tt("Reef safe"),tt("Cautela"),tt("Não")],g:d=>d.reef},
 {k:"wild",l:tt("Cativeiro ou selvagem"),kinds:["fish"],common:1,o:[tt("Cativeiro"),tt("Ambos"),tt("Selvagem")],g:d=>d.origin}];
const CAT_KIND={corais:"coral",peixes:"fish",invert:"inv",anem:"anem",alga:"alga"};
function spAttrs(F){ const kind=F.cat?CAT_KIND[F.cat]:null; return SPF.filter(a=>kind?a.kinds.includes(kind):a.common); }
function spVals(c,a){ const i=spInfo(c); if(!i||!i.d||!a.kinds.includes(i.d.t)) return null; let v; try{ v=a.g(i.d); }catch(e){ return null; } return v==null?null:Array.isArray(v)?v:[v]; }
function spActive(F){ const sp=F.sp||{}; return spAttrs(F).filter(a=>(sp[a.k]||[]).length); }
function applyF(items,F){
  const q=normTxt(F.q).trim();
  const fk=F.cat?catByKey(F.cat):null;
  const gs=fa(F,"group").filter(g=>!fk||GROUP_CAT[g]===fk);
  let out=items.filter(it=>(!fk||catOf(it.c)===fk)&&(!gs.length||gs.includes(it.c.group))&&(!q||normTxt(it.c.name).includes(q)));
  if(fa(F,"fav").length) out=out.filter(it=>it.c.fav);
  const ov=fixOrigF(F); if(ov.length) out=out.filter(it=>matchOrig(it.c,ov));
  const pr=fa(F,"prio"); if(pr.length) out=out.filter(it=>pr.includes(it.c.priority||"media"));
  const cm=roHab()?fa(F,"comp"):[]; if(cm.length) out=out.filter(it=>cm.includes(farolKey(it.c)));
  const ph=fa(F,"photo"); if(ph.length) out=out.filter(it=>ph.some(v=>v==="none"?(!hasPhoto(it.c,it.f,"blue")&&!hasPhoto(it.c,it.f,"white")):hasPhoto(it.c,it.f,v)));
  if(F.noprice) out=out.filter(it=>!(it.prices||[]).length);
  const pr2=priceRng(F); if(!F.noprice&&(pr2.a!=null||pr2.b!=null)) out=out.filter(it=>(it.prices||[]).some(p=>(pr2.a==null||p>=pr2.a)&&(pr2.b==null||p<=pr2.b)));
  spActive(F).forEach(a=>{ const sel=F.sp[a.k]; out=out.filter(it=>{ const v=spVals(it.c,a); return v&&v.some(x=>sel.includes(x)); }); });
  const byName=(a,b)=>String(a.c.name).localeCompare(String(b.c.name),LOC);
  const nullsLast=(x,y,dir)=>{ if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return dir*(x<y?-1:x>y?1:0); };
  const cmp={
    name:byName,
    polyps:(a,b)=>(b.polyps-a.polyps)||byName(a,b),
    added_asc:(a,b)=>nullsLast(a.added||null,b.added||null,1)||byName(a,b),
    added_desc:(a,b)=>nullsLast(a.added||null,b.added||null,-1)||byName(a,b),
    price_asc:(a,b)=>nullsLast(a.price,b.price,1)||byName(a,b),
    price_desc:(a,b)=>nullsLast(a.price,b.price,-1)||byName(a,b),
    prio_desc:(a,b)=>(PRIO_N[b.c.priority||"media"]-PRIO_N[a.c.priority||"media"])||byName(a,b),
    prio_asc:(a,b)=>(PRIO_N[a.c.priority||"media"]-PRIO_N[b.c.priority||"media"])||byName(a,b),
  }[F.sort]||byName;
  return out.sort(cmp);
}
function fCtx(view){ const F=S.F[view]; const fk=F.cat?catByKey(F.cat):null; const WV=view==="wishlist"; return {F,fk,WV,grp:fa(F,"group").filter(g=>!fk||GROUP_CAT[g]===fk),SO:(WV?SORTS_W:SORTS).filter(o=>!S.ro||!/^price/.test(o[0]))}; }
const COMP_L={ok:tt("Compatível"),warn:tt("Atenção"),bad:tt("Não compatível"),none:tt("Dados insuficientes")};
/* textos do que está filtrado, por filtro (vazio = sem filtro) */
function fLab(view){ const {F,WV,grp}=fCtx(view); const L={};
  if(grp.length) L.group=grp.map(g=>GROUP_SHORT[g]||g).join(", ");
  if(!WV&&fa(F,"fav").length) L.fav=tt("Só favoritos");
  const pf=fa(F,"photo").map(v=>(PHOTO_F.find(x=>x[0]===v)||[0,v])[1]); if(pf.length) L.photo=pf.join(", ");
  const vs=fixOrigF(F); if(vs.length){ const opts=originOpts(habSrc());
    L.store=vs.map(v=>{ if(v==="__noorig") return tt("Sem origem"); const t=v[0], r=v.slice(2); const og=k=>opts.find(x=>x.k===k);
      if(t==="o"){ const e=og(r); return e?e.l:r; } if(t==="n"){ const e=og(r); return tt("{o} sem nome",{o:e?e.l:r}); }
      const i=r.indexOf("|"), e=og(r.slice(0,i)), nm=e&&e.names.find(n=>n[0]===r.slice(i+1)); return nm?nm[1]:r.slice(i+1); }).join(", "); }
  if(WV){ const pr=fa(F,"prio").map(k=>PRIO[k]||k); if(pr.length) L.prio=pr.join(", "); const cm=fa(F,"comp").map(k=>COMP_L[k]||k); if(cm.length) L.comp=cm.join(", "); }
  if(F.noprice) L.price=tt("Sem preço"); else { const r=priceRng(F); if(r.a!=null||r.b!=null) L.price=r.a!=null&&r.b!=null?tt("{a} a {b}",{a:brl(r.a),b:brl(r.b)}):r.a!=null?tt("a partir de {a}",{a:brl(r.a)}):tt("até {b}",{b:brl(r.b)}); }
  spActive(F).forEach(a=>{ L["sp:"+a.k]=F.sp[a.k].slice().sort().map(i=>a.o[i]).join(" "+tt("ou")+" "); });
  return L; }
const F_NAMES={fav:tt("Favoritos"),price:tt("Preço"),group:tt("Grupo"),photo:tt("Foto"),store:tt("Origem"),prio:tt("Prioridade"),comp:tt("Compatibilidade")};
function filterBar(view,count,total){
  const {F,SO}=fCtx(view); const L=fLab(view); const ks=Object.keys(L); const n=(F.sort!=="name"?1:0)+ks.length;
  S.fCnt={view,count,total};
  const sortLabel=(SO.find(x=>x[0]===F.sort)||SO[0])[1];
  const chips=ks.map(k=>{ if(k.startsWith("sp:")){ const a=SPF.find(x=>x.k===k.slice(3)); return `<button data-act="spclr" data-a="${a.k}" aria-pressed="true">${a.l}: ${esc(L[k])} <span aria-hidden="true">×</span></button>`; }
    if(k==="price") return `<button data-act="pclr" aria-pressed="true">${tt("Preço")}: ${esc(L[k])} <span aria-hidden="true">×</span></button>`;
    return `<button data-act="fset" data-k="${k}" data-v="" aria-pressed="true">${F_NAMES[k]}: ${esc(L[k])} <span aria-hidden="true">×</span></button>`; }).join("");
  return `<div class="fbar">
    <div class="frow"><input class="search" id="q" type="search" placeholder="${tt("Buscar por nome")}" value="${esc(F.q)}" aria-label="${tt("Buscar por nome")}">
      <button class="btn fbtn" data-act="fsopen" aria-haspopup="dialog">${tt("Filtros")}${n?` <span class="badge">${n}</span>`:""}</button></div>
    ${chips?`<div class="filters spact">${chips}</div>`:""}
    ${n||F.q?`<span class="small muted">${tt("{a} de {b}",{a:count,b:total})}${F.sort!=="name"?" · "+sortLabel:""}</span>`:""}
  </div>`;
}
/* Filtros em folha (v1.95): uma linha por filtro com a escolha atual; abre um bloco por vez; o botão de baixo mostra quantos sobram */
function fsOpen(){ if(S.fsOpen) return; S.fsOpen=true; S.fsRow=null; try{ history.pushState({ty:"fs"},"",location.href); S.fsHist=true; }catch(e){} document.body.style.overflow="hidden"; drawFS(); }
function fsClose(viaPop){ if(!S.fsOpen) return; S.fsOpen=false; const h=$("#fshost"); if(h) h.innerHTML=""; if(!S.modalKind) document.body.style.overflow="";
  if(S.fsHist&&!viaPop){ S.fsHist=false; S.ignorePop=true; try{ history.back(); }catch(e){} } else S.fsHist=false; }
function drawFS(){ const h=$("#fshost"); if(!h||!S.fsOpen) return; const view=S.view; if(!S.F[view]){ fsClose(); return; }
  const prev=h.querySelector(".fs-body"); const sc=prev?prev.scrollTop:0; const ae=document.activeElement; const aid=ae&&h.contains(ae)&&(ae.id==="pmin"||ae.id==="pmax")?ae.id:null; const apos=aid?ae.selectionStart:0;
  const {F,fk,WV,grp,SO}=fCtx(view); const L=fLab(view); const n=(F.sort!=="name"?1:0)+Object.keys(L).length;
  const cn=S.fCnt&&S.fCnt.view===view?S.fCnt:{count:0,total:0};
  const used=GROUPS.filter(g=>(!fk||GROUP_CAT[g]===fk)&&(WV?(S.wish||[]):S.corals).some(c=>c.group===g));
  const chip=(k,v,l)=>{ const sel=k==="group"?grp:fa(F,k); return `<button data-act="fset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${v===""?!sel.length:sel.includes(v)}">${l}</button>`; };
  const secs=[];
  secs.push({id:"sort",l:tt("Ordenar por"),v:(SO.find(x=>x[0]===F.sort)||SO[0])[1],on:F.sort!=="name",b:`<select id="f-sort" data-fk="sort" aria-label="${tt("Ordenar por")}">${SO.map(([k,l])=>`<option value="${k}" ${F.sort===k?"selected":""}>${l}</option>`).join("")}</select>`});
  if(used.length>1) secs.push({id:"group",l:tt("Grupo"),v:L.group,b:`<div class="filters">${chip("group","",tt("Todos"))}${used.map(g=>chip("group",g,GROUP_SHORT[g])).join("")}</div>`});
  if(WV) secs.push({id:"prio",l:tt("Prioridade"),v:L.prio,b:`<div class="filters">${chip("prio","",tt("Todas"))}${["alta","media","baixa"].map(k=>chip("prio",k,PRIO[k])).join("")}</div>`});
  if(WV&&roHab()) secs.push({id:"comp",l:tt("Compatibilidade"),v:L.comp,b:`<div class="filters">${chip("comp","",tt("Todas"))}${["ok","warn","bad","none"].map(k=>chip("comp",k,COMP_L[k])).join("")}</div>`});
  if(!WV) secs.push({id:"fav",l:tt("Favoritos"),v:L.fav,b:`<div class="filters">${chip("fav","",tt("Todos"))}${chip("fav","1",tt("Só favoritos"))}</div>`});
  if(!WV){ const o=origSelect(F,habSrc(),chip); if(o) secs.push({id:"store",l:tt("Origem"),v:L.store,b:o.replace('<span class="flabel">'+tt("Origem")+'</span>',"")}); }
  if(!S.ro) secs.push({id:"price",l:tt("Preço"),v:L.price,b:`<div class="filters" style="margin-bottom:8px"><button data-act="fnop" aria-pressed="${!!F.noprice}">${tt("Só sem preço")}</button></div><div class="fs-price"><label>${tt("Mínimo ($)")}<input id="pmin" inputmode="decimal" placeholder="0" value="${esc(F.pmin||"")}"></label><label>${tt("Máximo ($)")}<input id="pmax" inputmode="decimal" placeholder="${tt("sem limite")}" value="${esc(F.pmax||"")}"></label></div>`});
  secs.push({id:"photo",l:tt("Foto"),v:L.photo,b:`<div class="filters">${PHOTO_F.map(([k,l])=>chip("photo",k,l)).join("")}</div>`});
  const sa=spAttrs(F);
  const rows=secs.concat([{head:tt("Da espécie")+(fk?" · "+fk.l.toLowerCase():"")}],sa.map(a=>({id:"sp:"+a.k,l:a.l,v:L["sp:"+a.k],b:`<div class="filters">${a.o.map((l,i)=>`<button data-act="spset" data-a="${a.k}" data-v="${i}" aria-pressed="${(F.sp[a.k]||[]).includes(i)}">${l}</button>`).join("")}</div>`}))).map(x=>{
    if(x.head) return `<div class="fs-sub">${esc(x.head)}</div>`;
    const open=S.fsRow===x.id; const on=x.on!==undefined?x.on:!!x.v;
    return `<div class="fs-sec"><button type="button" class="fs-row" data-act="fsrow" data-s="${esc(x.id)}" aria-expanded="${open}"><span class="fs-l">${esc(x.l)}</span><span class="fs-v${on?" on":""}">${esc(x.v||tt("Qualquer"))}</span><span class="chev" aria-hidden="true">▾</span></button>${open?`<div class="fs-c">${x.b}</div>`:""}</div>`; }).join("");
  const c=cn.count; const txt=c===0?tt("Nenhum resultado"):WV?tt("Ver {n} na Wishlist",{n:c}):ttn(c,"Ver {n} habitante","Ver {n} habitantes");
  h.innerHTML=`<div class="fs-ov" data-act="fsbg"><div class="fs-sheet" role="dialog" aria-modal="true" aria-label="${tt("Filtros")}"><div class="fs-head"><span class="fs-grab" aria-hidden="true"></span><div class="fs-t"><h2>${tt("Filtros")}</h2><button type="button" class="btn ghost sm" data-act="fclear" ${n?"":"disabled"}>${tt("Limpar")}</button></div></div>
    <div class="fs-body">${rows}</div><div class="fs-foot"><button type="button" class="btn primary" data-act="fsclose">${txt}</button></div></div></div>`;
  const nb=h.querySelector(".fs-body"); if(nb) nb.scrollTop=sc; if(S.fsReveal&&nb){ S.fsReveal=false; const sec=nb.querySelector(".fs-sec .fs-row[aria-expanded=true]"), box=sec&&sec.parentElement; if(box){ const nr=nb.getBoundingClientRect(), br=box.getBoundingClientRect(); let d=br.bottom-nr.bottom+12; if(br.top-d<nr.top) d=br.top-nr.top; if(d>0) nb.scrollTo({top:nb.scrollTop+d,behavior:"smooth"}); } } if(aid){ const el=$("#"+aid); if(el){ el.focus(); try{ el.setSelectionRange(apos,apos); }catch(e){} } } }
function habSrc(){ return S.view==="wishlist"?(S.wish||[]):S.corals; }
function catBar(){
  const F=S.F[S.view==="wishlist"?"wishlist":"habitantes"]; const src=habSrc(); const cnt=k=>src.filter(c=>catOf(c)===k).length;
  const b=(v,l,n)=>`<button data-act="fcat" data-v="${v}" aria-pressed="${(F.cat||"")===v}">${l}<span class="n">${n}</span></button>`;
  return `<div class="cats" role="group" aria-label="${tt("Categoria")}">${b("",tt("Todos"),src.length)}${CATS.map(k=>b(k.k,k.l,cnt(k))).join("")}</div>`;
}
const PRIO={alta:tt("Alta"),media:tt("Média"),baixa:tt("Baixa")};
function priceRow(c){ const w=!!c.wish, p=w?parseNum(String(c.maxPrice||"")).v:paidOf(c); if(!(p>0)) return "";
  return `<div class="pcC ${w?"plan":"paid"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.6-.8-1.5-1.1-2.5-1.1-1.4 0-2.4.7-2.4 1.8 0 2.6 5 1.2 5 3.9 0 1.1-1.1 1.9-2.6 1.9-1.1 0-2.1-.4-2.7-1.2M12 6.5v1.6M12 15.8v1.7"/></svg><span class="pc-lab">${w?tt("Valor previsto"):tt("Valor pago")}${!w&&catOf(c).qty&&qtyOf(c)>1&&paidUnit(c)?`<small class="pc-each">${tt("{p} cada · {n} un.",{p:brl(paidUnit(c)),n:qtyOf(c)})}</small>`:""}</span><span class="pc-v">${brl(p)}</span></div>`; }
function wishMax(c){ const p=parseNum(String(c.maxPrice||"")); return p.v>0?p.v:null; }
const FAROL=[["ok",tt("Compatível")],["warn",tt("Atenção")],["bad",tt("Não compatível")]];
/* farol da Wishlist (v1.71): pior caso entre o animal e os habitantes do aquário; litragem mínima conta como atenção.
   v1.163: a cor considera só os habitantes; conflitos com outros itens da Wishlist aparecem à parte, entre parênteses, sem mudar a cor */
function farolSev(c,cd,r){ if(r.k==="p") return 2; const ka=rsKind(c,cd), kb=rsKind(r.o,(spInfo(r.o)||{}).d); if(ka==="anem"&&kb==="anem") return 2; if(/belisca corais|come corais/i.test(r.pt)) return 2; return 1; }
/* TY-014 (v1.259): compatibilidade explicável. Risco e confiança são coisas separadas:
   - s: o risco (0 compatível, 1 atenção, 2 não compatível) é sempre o PIOR caso encontrado; nada compensa um impedimento grave (sem média).
   - s=-1 (cinza, "Dados insuficientes"): nenhum risco encontrado, mas faltam dados para dizer que combina; o app nunca pinta de verde sem dados.
   - conf: 2 alta, 1 média, 0 baixa. gaps: o que não deu para conferir (vai para o pop-up).
   Volume (litragem mínima x litros do aquário) e maturidade (fase que você definiu e tempo desde a ciclagem) entram nas regras. */
const FAROL_MAT_M=6; /* "Aquário maduro" nas necessidades da ficha = 6 meses ou mais (o que a ficha do mandarim diz) */
function spGap(d){ if(!d) return null; const T=d.t; const key=[], soft=[];
  if(T==="fish"){ if(d.temper==null) key.push("temper"); if(!(d.adult>0)) key.push("adult"); }
  else if(T==="coral"){ if(d.temper==null) key.push("temper"); }
  else if(T==="anem"){ if(d.aggr==null) key.push("temper"); }
  else if(T==="inv"){ if(d.reef==null) key.push("reef"); }
  if(T!=="alga"&&!(d.minL>0)) soft.push("minL");
  return {key,soft,rv:!!d.rv}; }
function spNeedsMature(d){ return !!(d&&d.pos&&(d.pos.needs||[]).some(n=>/aquário maduro/i.test(n))); }
function tankAgeM(tk){ if(!tk) return null; const pick=(v,p)=>v&&p!=="u"?(/^\d{4}-\d{2}$/.test(v)?v+"-15":v):null;
  const v=pick(tk.startedAt,tk.startedPrec)||pick(tk.setupAt,tk.setupPrec); if(!v) return null; const t=Date.parse(v+"T12:00:00"); if(isNaN(t)) return null;
  return Math.max(0,(Date.now()-t)/(864e5*30.44)); }
function farolOf(c){ const info=spInfo(c), cn=c.name||tt("Este animal"), why=[], items=[], gaps=[]; let sv=0, conf=2, wn=0, insuf=false;
  const low=x=>x.charAt(0).toLowerCase()+x.slice(1), gap=(txt,lv)=>{ gaps.push(txt); items.push({sev:-1,txt,name:""}); conf=Math.min(conf,lv); };
  if(!info){ insuf=true; gap(tt("{c} ainda não está na biblioteca",{c:cn}),0); }
  else { const g=spGap(info.d), T=info.d.t;
    if(info.lvl==="grupo"){ insuf=true; gap(tt("Dados de {c} estimados pelo grupo",{c:cn}),0); }
    else if(info.lvl==="gen") gap(tt("Os dados de {c} vêm do gênero, não da espécie",{c:cn}),1);
    else if(info.lvl==="nome") gap(tt("Espécie de {c} estimada pelo nome",{c:cn}),1);
    if(g.key.length){ insuf=true; gap(tt("A ficha de {c} não informa {f}",{c:cn,f:orJoin(g.key.map(k=>k==="reef"?low(tt("Com corais")):low(spStdLab(k,T))))}),0); }
    else if(g.rv){ insuf=true; gap(tt("A ficha de {c} está a revisar",{c:cn}),0); }
    const cp=rsCompat(c,info);
    const tpl=(t,o)=>{ let x=String(t||""); [[c.name,"{c}"],[o.name,"{o}"]].forEach(([n,k])=>{ if(n&&n.length>2) x=x.split(n).join(k); }); return x; };
    cp.far.forEach(r=>{ const x=farolSev(c,info.d,r), w=!!r.o.wish; if(w) wn++; else sv=Math.max(sv,x); why.push((x===2?"Não compatível":"Atenção")+": "+(r.o.name||"?")+(w?" (Wishlist)":"")+" · "+r.pt); items.push({sev:x,txt:tpl(r.pt,r.o),tr:r.why,name:(r.o.name||"?")+(w?" ("+tt("Wishlist")+")":""),w}); });
    const unk=cp.unk.filter(r=>!r.o.wish); if(unk.length){ conf=Math.min(conf,1); const t=tt("Faltam dados nas fichas destes animais para avaliar"); gaps.push(t); unk.forEach(r=>items.push({sev:-1,txt:t,name:r.o.name||"?"})); }
    /* volume */
    const tk=curTank(), L=tk&&+tk.liters>0?+tk.liters:0;
    if(info.d.minL>0){ if(!L) gap(tt("Informe a litragem do seu aquário para conferir o espaço"),1);
      else if(L*2<info.d.minL){ sv=Math.max(sv,2); why.push(`Não compatível: pede ${info.d.minL} L (meu: ${L} L)`); items.push({sev:2,txt:tt("Pede pelo menos {a} L, mais que o dobro do meu aquário ({b} L)",{a:info.d.minL,b:L}),name:""}); }
      else if(L<info.d.minL){ sv=Math.max(sv,1); why.push(`Atenção: pede pelo menos ${info.d.minL} L (meu: ${L} L)`); items.push({sev:1,txt:tt("Pede pelo menos {a} L (meu aquário: {b} L)",{a:info.d.minL,b:L}),name:""}); } }
    else if(T!=="alga") gap(tt("A ficha de {c} não informa {f}",{c:cn,f:low(spStdLab("minL",T))}),1);
    /* maturidade: a fase é a que você escolheu (o app nunca considera ciclado só pelo tempo); o tempo só conta para quem pede aquário maduro */
    if(spNeedsMature(info.d)&&!(tk&&(tk.stage==="montagem"||tk.stage==="ciclagem"))){ const m=tankAgeM(tk);
      if(m==null) gap(tt("Informe quando a ciclagem começou para conferir a maturidade"),1);
      else if(m<FAROL_MAT_M){ const mm=Math.floor(m); sv=Math.max(sv,1); why.push(`Atenção: pede aquário maduro (meu: ${mm} meses)`); items.push({sev:1,txt:tt("Costuma pedir um aquário maduro, com {n} meses ou mais (meu aquário: {m})",{n:FAROL_MAT_M,m:ttn(mm,"{n} mês","{n} meses")}),name:""}); } } }
  { const tk=curTank(); if(tk&&(tk.stage==="montagem"||tk.stage==="ciclagem")){ sv=Math.max(sv,1); why.push("Atenção: aquário em "+tk.stage); items.push({sev:1,txt:tk.stage==="montagem"?tt("O aquário ainda está em montagem: o ideal é esperar a ciclagem terminar antes de colocar animais"):tt("O aquário ainda está em ciclagem: o ideal é esperar a ciclagem terminar antes de colocar animais"),name:""}); } }
  const s=sv>0?sv:insuf?-1:0; return {s,why,items,wn,conf:insuf?0:conf,gaps}; }
const FAROL_K=["ok","warn","bad"];
function farolKey(c){ const f=farolOf(c); return f.s<0?"none":FAROL_K[f.s]; }
function farolHTML(c){ if(!roHab()) return ""; const f=farolOf(c); const [k,l]=f.s<0?["none",tt("Dados insuficientes")]:FAROL[f.s]; const tap=f.s!==0||f.wn>0||f.items.length>0;
  return `<${tap?"button type=\"button\" data-act=\"farol\" data-id=\""+esc(c.id)+"\"":"span"} class="farol f-${k}" aria-label="${tap?tt("Compatibilidade: {l}. Toque para ver o motivo",{l:esc(l)}):tt("Compatibilidade: {l}",{l:esc(l)})}"><i></i><b>${esc(l)}</b></${tap?"button":"span"}>`; }
/* ações rápidas da Wishlist (v1.81): deslizar no celular, ícones no computador */
function askSheet(title,body,btns,onPick){ const host=$("#askhost"); if(!host||host.innerHTML) return;
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" data-ask="bg"><div class="modal narrow sheet" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhead"><h2>${esc(title)}</h2></div><div class="mbody">${body}<div class="toolbar" style="flex-wrap:wrap">${btns}</div></div></div></div>`;
  S.askOpen=true; host.querySelector('[data-ask="bg"]').addEventListener("click",e=>{ e.stopPropagation(); const a=e.target.closest("[data-ask]"); if(!a) return; if(a.dataset.ask==="bg"&&e.target!==a) return; const k=a.dataset.ask; askClose(); if(k!=="bg"&&k!=="no") onPick(k); }); }
function wmenuClose(){ const m=document.getElementById("wmenu"); if(m) m.remove(); document.querySelectorAll(".wdots.on").forEach(b=>b.classList.remove("on")); }
function wmenuOpen(btn){ const id=btn.dataset.id; if(btn.classList.contains("on")){ wmenuClose(); return; } wmenuClose(); swClose(); btn.classList.add("on");
  const m=document.createElement("div"); m.id="wmenu"; m.className="wmenu"; m.setAttribute("role","menu");
  m.innerHTML=`<button type="button" role="menuitem" data-act="wedit" data-id="${id}">${IC_PEN}${tt("Editar")}</button><button type="button" role="menuitem" class="b" data-act="wbuy" data-id="${id}">${IC_CART}${tt("Comprei")}</button><div class="hr"></div><button type="button" role="menuitem" class="d" data-act="wdel" data-id="${id}">${IC_X}${tt("Remover")}</button>`;
  document.body.appendChild(m); const r=btn.getBoundingClientRect(), h=m.offsetHeight;
  m.style.right=Math.max(8,innerWidth-r.right)+"px"; m.style.top=(r.bottom+4+h>innerHeight-8?Math.max(8,r.top-4-h):r.bottom+4)+"px"; }
document.addEventListener("pointerdown",e=>{ if(document.getElementById("wmenu")&&!(e.target.closest&&e.target.closest("#wmenu,.wdots.on"))) wmenuClose(); },true);
window.addEventListener("scroll",()=>wmenuClose(),{passive:true,capture:true}); window.addEventListener("resize",wmenuClose); window.addEventListener("hashchange",wmenuClose);
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ wmenuClose(); if(S.fsOpen&&!S.askOpen) fsClose(); } });
function wishPeek(){ try{ if(S.ro||S.view!=="wishlist"||!matchMedia("(hover:none)").matches||localStorage.getItem("ty-peek")) return; const w=document.querySelector(".wsw"); if(!w) return; localStorage.setItem("ty-peek","1");
  setTimeout(()=>{ if(!w.isConnected||w.classList.contains("open")||w.classList.contains("drag")) return; w.classList.add("peek"); requestAnimationFrame(()=>w.style.setProperty("--sx","-22px"));
    setTimeout(()=>{ if(!w.classList.contains("open")) w.style.removeProperty("--sx"); },650); setTimeout(()=>w.classList.remove("peek"),950); },500); }catch(e){} }
function swClose(except){ document.querySelectorAll(".wsw.open").forEach(w=>{ if(w!==except){ w.classList.remove("open"); w.style.removeProperty("--sx"); } }); }
(function(){ let st=null; const W=192;
  document.addEventListener("pointerdown",e=>{ if(S.ro) return; const w=e.target.closest&&e.target.closest(".wsw"); if(!w||e.pointerType==="mouse"||e.target.closest(".wacts")){ if(!(e.target.closest&&e.target.closest(".wsw"))) swClose(); return; } swClose(w); st={w,x:e.clientX,y:e.clientY,base:w.classList.contains("open")?-W:0,on:false,id:e.pointerId}; },true);
  document.addEventListener("pointermove",e=>{ if(!st||e.pointerId!==st.id) return; const dx=e.clientX-st.x, dy=e.clientY-st.y;
    if(!st.on){ if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.2){ if(Math.abs(dy)>12) st=null; return; } st.on=true; st.w.classList.add("drag"); }
    st.w.style.setProperty("--sx",Math.max(-W,Math.min(0,st.base+dx))+"px"); },true);
  const end=e=>{ if(!st||e.pointerId!==st.id) return; const w=st.w, on=st.on; st=null; if(!on) return; w.classList.remove("drag"); const cur=parseFloat(getComputedStyle(w.firstElementChild.nextElementSibling).transform.split(",")[4])||0;
    S.swSup=Date.now(); if(cur<-W/2){ w.classList.add("open"); w.style.setProperty("--sx",-W+"px"); } else { w.classList.remove("open"); w.style.removeProperty("--sx"); } };
  document.addEventListener("pointerup",end,true); document.addEventListener("pointercancel",end,true);
})();
function wishBuy(id){ const c=(S.wish||[]).find(x=>x.id===id); if(!c) return; const ts=S.tanks.slice(); if(!ts.length) return; const cur=ts.find(t=>t.id===S.tank);
  const order=(cur?[cur]:[]).concat(ts.filter(t=>!cur||t.id!==cur.id).sort((a,b)=>abc(a.name,b.name)));
  askSheet(tt("Comprei! Em qual aquário?"),`<p class="small muted">${tt("{n} sai da Wishlist e entra como habitante, com entrada hoje.",{n:esc(c.name)})}</p>`,
    order.map((t,i)=>`<button class="btn ${i===0?"primary":""}" type="button" data-ask="${esc(t.id)}">${esc(t.name)}</button>`).join("")+`<button class="btn ghost" type="button" data-ask="no">${tt("Cancelar")}</button>`,
    async tid=>{ const x=clone(c); delete x.id; wishToHab(x); x.updatedAt=new Date().toISOString();
      try{ await S.db.doc("corals/"+id).set(x,tid); const t=S.tanks.find(t=>t.id===tid); toast(tt("{n} agora está em {t}",{n:c.name,t:t?t.name:tt("seu aquário")})); }catch(e){ toast(errMsg(e),true); } }); }
function wishDel(id){ const c=(S.wish||[]).find(x=>x.id===id); if(!c) return;
  askSheet(tt("Remover da Wishlist?"),`<p class="small muted">${tt("{n} será removido da Wishlist.",{n:esc(c.name)})}</p>`,`<button class="btn primary danger-bg" type="button" data-ask="go">${tt("Remover")}</button><button class="btn ghost" type="button" data-ask="no">${tt("Cancelar")}</button>`,
    async()=>{ try{ await S.db.doc("corals/"+id).delete(); toast(tt("Removido da Wishlist")); }catch(e){ toast(errMsg(e),true); } }); }
/* v1.167: frases do pop-up do farol sem ambiguidade: "Estes animais…" = os da lista abaixo; o animal da Wishlist aparece pelo nome */
const FAROL_FRASES=[
  [/^Libera terpenos que irritam corais duros$/,c=>tt("Estes animais liberam terpenos que irritam corais duros")],
  [/^Cresce por cima e cobre os vizinhos$/,c=>tt("Estes animais crescem por cima e cobrem os vizinhos")],
  [/^Tem varredores: queima quem encosta$/,c=>tt("Estes animais têm varredores e queimam quem encosta")],
  [/^Os dois soltam tentáculos: brigam se encostarem$/,c=>tt("{c} e estes animais soltam tentáculos e brigam se encostarem",{c})],
  [/^Anêmona anda e queima corais$/,c=>tt("Estas anêmonas andam e queimam corais")],
  [/^Belisca corais$/,c=>tt("Estes animais beliscam corais")],
  [/^Pode derrubar mudas soltas$/,c=>tt("Estes animais podem derrubar mudas soltas")],
  [/^Come corais$/,c=>tt("Estes animais comem corais")],
  [/^Queima corais em que encosta$/,c=>tt("{c} queima os corais em que encosta, como estes",{c})],
  [/^Anêmonas diferentes brigam$/,c=>tt("{c} briga com estas anêmonas",{c})],
  [/^Pode capturar peixes pequenos à noite$/,c=>tt("{c} pode capturar estes peixes pequenos à noite",{c})],
  [/^Disputam toca e território$/,c=>tt("{c} disputa toca e território com estes animais",{c})],
  [/^Cirurgiões brigam entre si$/,c=>tt("{c} pode brigar com estes cirurgiões",{c})],
  [/^Donzelas brigam entre si$/,c=>tt("{c} pode brigar com estas donzelas",{c})],
  [/^Peixes-anjo brigam entre si$/,c=>tt("{c} pode brigar com estes peixes-anjo",{c})],
  [/^Disputam os mesmos copépodes$/,c=>tt("{c} disputa os copépodes com estes animais",{c})],
  [/^Predador: pode comer peixes pequenos$/,c=>tt("Estes animais são predadores e podem comer {c}",{c})],
  [/^Agressivo: pode perseguir$/,c=>tt("Estes animais são agressivos e podem perseguir {c}",{c})],
  [/^Territorial \((.+)\): pode perseguir$/,(c,m)=>tt("Estes animais são territoriais ({t}) e podem perseguir {c}",{t:m[1],c})],
  [/^A anêmona pode capturar peixes pequenos$/,c=>tt("Estas anêmonas podem capturar {c}",{c})],
  [/^Come os copépodes da população$/,c=>tt("{c} come os copépodes de que estes animais também precisam",{c})],
  [/^Ataca outros camarões$/,c=>tt("Estes animais atacam outros camarões")],
  [/^Come camarões pequenos$/,c=>tt("Estes animais comem camarões pequenos")],
  [/^Come invertebrados$/,c=>tt("Estes animais comem invertebrados")],
  [/^Sofre com os terpenos do \{c\}$/,c=>tt("Estes animais sofrem com os terpenos de {c}",{c})],
  [/^\{c\} cresce por cima dele$/,c=>tt("{c} cresce por cima destes animais",{c})],
  [/^Os varredores do \{c\} queimam este coral$/,c=>tt("Os varredores de {c} queimam estes corais",{c})],
  [/^\{c\} pode comê-lo$/,c=>tt("{c} pode comer estes animais",{c})],
  [/^\{c\} pode persegui-lo$/,c=>tt("{c} pode perseguir estes animais",{c})],
  [/^\{c\} pode comer este peixe$/,c=>tt("{c} pode comer estes peixes",{c})],
  [/^\{c\} pode derrubar esta muda se estiver solta$/,c=>tt("{c} pode derrubar estas mudas se estiverem soltas",{c})],
  [/^\{c\} belisca corais$/,c=>tt("{c} belisca corais, como estes",{c})],
  [/^\{c\} come camarões pequenos$/,c=>tt("{c} come camarões pequenos, como estes",{c})],
  [/^\{c\} come invertebrados$/,c=>tt("{c} come invertebrados, como estes",{c})],
  [/^\{c\} come corais$/,c=>tt("{c} come corais, como estes",{c})],
  [/^\{c\} ataca outros camarões$/,c=>tt("{c} ataca outros camarões, como estes",{c})],
  [/^\{o\} come camarões pequenos$/,c=>tt("Estes animais comem camarões pequenos")],
  [/^\{o\} come invertebrados$/,c=>tt("Estes animais comem invertebrados")],
  [/^Paguros podem matar caramujos pela concha$/,c=>tt("Paguros podem matar caramujos pela concha")]];
/* t: motivo em português com {c}/{o} (chave interna); tr: o mesmo motivo já traduzido, usado quando nenhuma frase acima serve */
function farolFrase(t,cn,tr){ t=String(t||""); let hit=false; for(const [re,fn] of FAROL_FRASES){ const m=t.match(re); if(m){ t=fn(cn,m); hit=true; break; } }
  if(!hit) t=tr&&LANG!=="pt"?String(tr):t.replace(/\{c\}/g,cn).replace(/\b(d)o \{o\}/gi,"$1estes animais").replace(/\{o\}/g,"estes animais");
  return t.charAt(0).toUpperCase()+t.slice(1); }
function farolClose(){ const e=document.getElementById("fpop"); if(e) e.remove(); S.fpopId=null; }
function farolOpen(el){ const id=el.dataset.id; if(S.fpopId===id){ farolClose(); return; } farolClose(); const c=(S.wish||[]).find(x=>x.id===id); if(!c) return;
  const f=farolOf(c); const k=f.s<0?"none":FAROL_K[f.s]; const lv=f.s<0?["none",tt("Dados insuficientes")]:FAROL[f.s]; const DOT={ok:"#22c55e",warn:"#facc15",bad:"#ef4444"};
  const sub=it=>farolFrase(it.txt,c.name||tt("Este animal"),it.tr);
  /* v1.168: um grupo por motivo, com habitantes e itens da Wishlist juntos (estes com "(Wishlist)" ao lado) */
  const G=new Map(); f.items.forEach(it=>{ const txt=it.sev<0?it.txt:sub(it); if(!G.has(txt)) G.set(txt,{sev:it.sev,txt,hab:false,names:[]}); const g=G.get(txt); g.sev=Math.max(g.sev,it.sev); if(!it.w) g.hab=true; if(it.name&&!g.names.some(x=>x.n===it.name)) g.names.push({n:it.name,w:!!it.w}); });
  const rows=[...G.values()].sort((a,b)=>((b.sev>=0)-(a.sev>=0))||(b.hab-a.hab)||(b.sev-a.sev)||abc(a.txt,b.txt)).map(g=>`<li class="${g.sev<0?"fg-gap":""}"><b><i ${g.sev<0?"":`style="background:${g.sev===2?"#ef4444":"#facc15"}"`}></i>${esc(g.txt)}${g.names.length?":":""}</b>${g.names.length?`<ul>${g.names.sort((a,b)=>(a.w-b.w)||abc(a.n,b.n)).map(x=>`<li>${esc(x.n)}</li>`).join("")}</ul>`:""}</li>`).join("");
  const box=document.createElement("div"); box.id="fpop"; box.setAttribute("role","dialog"); const CF=[tt("Confiança baixa"),tt("Confiança média"),tt("Confiança alta")];
  box.innerHTML=`<h4><i class="${k==="none"?"fnone":""}" ${DOT[k]?`style="background:${DOT[k]}"`:""}></i>${esc(lv[1])} · ${esc(c.name)}</h4><p class="fconf small muted">${f.s<0?tt("Sem dados suficientes, não dá para dizer se combina com o seu aquário."):esc(CF[f.conf])}</p>${rows?`<ul class="fg">${rows}</ul>`:""}`;
  document.body.appendChild(box); S.fpopId=id; const r=el.getBoundingClientRect(), w=box.offsetWidth, h=box.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
  let left=Math.min(Math.max(8,r.right-w),vw-w-8); let top=r.bottom+6; if(top+h>vh-8) top=Math.max(8,r.top-h-6); box.style.left=left+"px"; box.style.top=top+"px"; }
document.addEventListener("click",e=>{ if(S.fpopId&&!e.target.closest("#fpop,.farol")) farolClose(); },true);
window.addEventListener("scroll",e=>{ if(S.fpopId&&!(e.target&&e.target.id==="fpop")) farolClose(); },true);
function wthumb(c){ const p=coverFor(c,S.light)||coverFor(c,S.light==="blue"?"white":"blue"); const k=catOf(c).k;
  return `<span class="wthumb ${p?"":"k-"+k}">${p?`<img ${thumbSrc(p.id)} alt="" loading="lazy">`:catIcon(k)}</span>`; }
const IC_DOTS='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
const IC_GRIP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
const IC_PEN='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
const IC_CART='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.4 12h11l2-8H6"/></svg>';
const IC_X='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function wishCard(c){ if(S.ro) return `<div class="wsw ro-w">${wishCard0(c)}</div>`; const id=esc(c.id); return `<div class="wsw" data-id="${id}"><div class="wacts"><button type="button" class="a-ed" data-act="wedit" data-id="${id}" aria-label="${tt("Editar {nome}",{nome:esc(c.name)})}">${IC_PEN}${tt("Editar")}</button><button type="button" class="a-buy" data-act="wbuy" data-id="${id}" aria-label="${tt("Comprei {nome}",{nome:esc(c.name)})}">${IC_CART}${tt("Comprei")}</button><button type="button" class="a-del" data-act="wdel" data-id="${id}" aria-label="${tt("Remover {nome} da Wishlist",{nome:esc(c.name)})}">${IC_X}${tt("Remover")}</button></div>${wishCard0(c)}<button type="button" class="wdots" data-act="wmenu" data-id="${id}" aria-label="${tt("Ações de {nome}",{nome:esc(c.name)})}" aria-haspopup="menu">${IC_DOTS}</button></div>`; }
function wishCard0(c){ const K=catOf(c), pr=c.priority||"media", mx=wishMax(c);
  const bits=[esc(K.l)+(K.groups.length>1&&GROUP_SHORT[c.group]?" · "+esc(GROUP_SHORT[c.group]):""), mx?tt("até $ {v}",{v:esc(fmt(mx,0))}):""].filter(Boolean).join(" · ");
  return `<a class="ccard wcard" href="#h/${esc(c.id)}" data-act="open" data-id="${esc(c.id)}">${wthumb(c)}<div class="info"><span class="name">${esc(c.name)}</span>
    <span class="stats">${bits}</span>
    <span class="wtags"><span class="chip prio-${pr}">${tt("Prioridade {p}",{p:esc(PRIO[pr]||tt("Média")).toLowerCase()})}</span>${c.species&&c.species.replace(/ \(.*\)$/,"")!==c.name?` <span class="chip neutral">${esc(c.species.replace(/ \(.*\)$/,""))}</span>`:""}${legChip(legOf(c))}</span></div>${farolHTML(c)}</a>`; }
function vHabitantes(){
  const W=S.view==="wishlist"; const F=S.F[W?"wishlist":"habitantes"]; const fk=F.cat?catByKey(F.cat):null;
  const all=habSrc().map(c=>{ const t=totals(c); return {c,polyps:hasPolyps(c)?t.polyps:-1,added:c.addedAt||"",price:W?wishMax(c):coralPrice(c),prices:W?(wishMax(c)!=null?[wishMax(c)]:[]):coralPrices(c)}; });
  const list=applyF(all,F); const inCat=fk?all.filter(it=>catOf(it.c)===fk).length:all.length;
  const cards=W?list.map(({c})=>wishCard(c)).join(""):list.map(({c})=>{const t=totals(c);
    return `<a class="ccard" href="#h/${esc(c.id)}" data-act="open" data-id="${esc(c.id)}">${photoBox(c,S.light,"",null,true)}
      <div class="info"><span class="name">${esc(c.name)}</span><span class="stats num">${statsLine(c,t)}</span>
      <span><span class="chip neutral">${esc(c.species?c.species.replace(/ \(.*\)$/,""):(GROUP_SHORT[c.group]||"—"))}</span>${legChip(legOf(c))}</span></div>${c.fav?`<svg class="favmark" viewBox="0 0 24 24" role="img" aria-label="${tt("Favorito")}"><path d="${FAV_P}"/></svg>`:""}</a>`;}).join("");
  return `<section class="sec">
    <div class="sechead"><h2>${W?tt("Wishlist"):tt("Habitantes")}</h2>${S.ro?"":`<a class="btn sm libbtn" href="${libHref()}">${IC_BOOK}${tt("Biblioteca")}</a>`}<div class="toolbar">${W?"":lightSeg()+laySeg("habitantes")}<a class="btn edit imp-go" href="#importar" title="${tt("Importar da minha planilha")}" aria-label="${tt("Importar da minha planilha")}">${tt("Importar")}</a><button class="btn primary edit" data-act="${W?"newwish":"newcoral"}">${W?tt("Adicionar à Wishlist"):tt("Adicionar")}</button></div></div>
    ${!all.length&&!fk?"":catBar()+filterBar(W?"wishlist":"habitantes",list.length,inCat)}
    ${W&&all.length&&roHab()?`<div class="farol-leg small muted"><span class="farol f-ok"><i></i></span>${tt("Compatível")} <span class="farol f-warn"><i></i></span>${tt("Atenção")} <span class="farol f-bad"><i></i></span>${tt("Não compatível")} <span class="farol f-none"><i></i></span>${tt("Dados insuficientes")} <span class="muted">${tt("· com os habitantes")}</span></div>`:""}
    ${cards?`<div class="grid ${W?"list wlist":lay("habitantes")}">${cards}</div>`:!all.length&&!fk?(W?cvCard({t:tt("Sua Wishlist está vazia"),p:S.ro?tt("Nenhum animal na Wishlist ainda."):tt("Abra a Biblioteca, conheça os animais e toque no coração dos que você quer ter."),b:tt("Abrir Biblioteca"),ic:IC_BOOK,pri:1,v:"wishlist"}):cvCard({t:tt("Nenhum habitante ainda"),p:S.ro?tt("Nenhum habitante cadastrado ainda."):tt("Cadastre os animais que já estão no seu aquário para acompanhar cada um."),b:tt("Adicionar habitante"),pri:1,v:"habitantes"})):`<div class="card empty-state">${W&&!inCat?(fk?(fk.fem?tt("Nenhuma {x} na Wishlist.",{x:esc(fk.one)}):tt("Nenhum {x} na Wishlist.",{x:esc(fk.one)})):tt("A Wishlist está vazia.")):inCat?tt("Nada com esses filtros. Tente tirar algum."):fk?(fk.fem?tt("Nenhuma {x} cadastrada ainda.",{x:esc(fk.one)}):tt("Nenhum {x} cadastrado ainda.",{x:esc(fk.one)})):tt("Nada cadastrado ainda.")}</div>`}
  </section>`;
}

function themePref(){ try{ return localStorage.getItem("ty-theme")||"system"; }catch(e){ return "system"; } }
function applyTheme(t){ const r=document.documentElement; if(t==="light"||t==="dark") r.setAttribute("data-theme",t); else r.removeAttribute("data-theme"); try{ if(t==="system") localStorage.removeItem("ty-theme"); else localStorage.setItem("ty-theme",t); }catch(e){} if(window.tyBarra) tyBarra(); }
/* ---------- coral modal ---------- */
function coralNavIds(){ const seen=new Set(); return [...document.querySelectorAll("a.ccard[data-id]")].map(a=>a.dataset.id).filter(id=>id&&!seen.has(id)&&seen.add(id)); }
function navTarget(dir){ const R=S.modalKind==="resumo"; if((!R&&(S.modalKind!=="coral"||!S.draft||S.isNew||S.saving))||$("#cropper").innerHTML) return {ok:false};
  const ids=coralNavIds(), i=ids.indexOf(R?S.rsId:S.draft.id); if(i<0||ids.length<2) return {ok:false};
  const j=i+dir; return {ok:true, id:(j>=0&&j<ids.length)?ids[j]:null}; }
function navGo(id,dir){ if(S.modalKind==="resumo") openResumo(id); else openCoral(id,!!S.editBack); const ov=document.querySelector("#modal .overlay"); if(ov){ ov.scrollTop=0; const md=ov.querySelector(":scope>.modal"); if(md) md.scrollTop=0; } const m=document.querySelector("#modal .overlay .modal");
  if(m){ m.classList.remove("nav-l","nav-r"); void m.offsetWidth; m.classList.add(dir>0?"nav-r":"nav-l"); } }
function navCoral(dir){ const t=navTarget(dir); if(!t.ok) return false;
  if(!t.id){ toast(dir>0?tt("Este é o último habitante da lista."):tt("Este é o primeiro habitante da lista.")); return false; }
  if(S.dirty){ toast(tt("Há alterações não salvas. Salve ou descarte antes de passar para outro habitante."),true); return false; }
  navGo(t.id,dir); return true; }
(function(){ let x0=null,y0=0,t0=0,drag=false,tgt=null,el=null,dx=0;
  const hscroll=n0=>{ for(let n=n0;n&&n!==document.body;n=n.parentElement){ if(n.scrollWidth>n.clientWidth+2){ const ox=getComputedStyle(n).overflowX; if(ox==="auto"||ox==="scroll") return true; } } return false; };
  const reset=()=>{ if(el){ el.style.transition="transform .18s ease-out, opacity .18s"; el.style.transform=""; el.style.opacity=""; const e2=el; setTimeout(()=>{ e2.style.transition=""; },200); } x0=null; drag=false; el=null; };
  document.addEventListener("touchstart",e=>{ x0=null; drag=false; if((S.modalKind!=="coral"&&S.modalKind!=="resumo")||e.touches.length!==1) return; const t=e.target;
    if(!t.closest||!t.closest("#modal .overlay .modal")||t.closest("#cropper,input,textarea,select,[contenteditable],.car,.gallery")||hscroll(t)) return;
    x0=e.touches[0].clientX; y0=e.touches[0].clientY; t0=Date.now(); dx=0; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(x0===null) return; const t=e.touches[0]; dx=t.clientX-x0; const dy=t.clientY-y0;
    if(!drag){ if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){ x0=null; return; } if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.5) return;
      tgt=navTarget(dx<0?1:-1); if(!tgt.ok){ x0=null; return; } el=document.querySelector("#modal .overlay .modal"); if(!el){ x0=null; return; } drag=true; el.style.transition="none"; }
    if(e.cancelable) e.preventDefault();
    const free=tgt.id&&!S.dirty; const off=free?dx:dx*0.25; el.style.transform=`translateX(${off}px)`; el.style.opacity=free?String(Math.max(.5,1-Math.abs(dx)/(window.innerWidth*1.4))):""; },{passive:false});
  document.addEventListener("touchend",()=>{ if(x0===null) return; if(!drag){ x0=null; return; }
    const dir=dx<0?1:-1, fast=Math.abs(dx)>40&&Date.now()-t0<300, far=Math.abs(dx)>Math.min(110,window.innerWidth*0.28);
    if(!(far||fast)){ reset(); return; }
    if(!tgt.id){ reset(); toast(dir>0?tt("Este é o último habitante da lista."):tt("Este é o primeiro habitante da lista.")); return; }
    if(S.dirty){ reset(); toast(tt("Há alterações não salvas. Salve ou descarte antes de passar para outro habitante."),true); return; }
    const e2=el, id=tgt.id; x0=null; drag=false; el=null;
    e2.style.transition="transform .14s ease-in, opacity .14s"; e2.style.transform=`translateX(${dir>0?"-":""}${window.innerWidth}px)`; e2.style.opacity=".3";
    setTimeout(()=>navGo(id,dir),140); },{passive:true});
  document.addEventListener("touchcancel",()=>{ if(drag) reset(); x0=null; },{passive:true});
  document.addEventListener("keydown",e=>{ if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft") return; if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey) return;
    const a=document.activeElement; if(a&&a.matches&&a.matches("input,textarea,select,[contenteditable]")) return;
    if(S.vw||(S.modalKind!=="coral"&&S.modalKind!=="resumo")) return; if(navCoral(e.key==="ArrowRight"?1:-1)) e.preventDefault(); });
})();
/* foto em tela cheia com zoom de pinça */
function openViewer(ids,i){ if(!ids||!ids.length) return; const host=$("#viewer");
  S.vw={ids,i:Math.max(0,Math.min(i,ids.length-1)),s:1,x:0,y:0,hist:false};
  host.innerHTML=`<div class="viewer" role="dialog" aria-modal="true" aria-label="${tt("Foto em tela cheia")}"><div class="vw-stage"><img class="vw-img" alt=""></div>
    <div class="vw-top"><span class="vw-count num"></span><button type="button" class="vw-x" aria-label="${tt("Fechar foto")}">×</button></div>
    ${ids.length>1?`<button type="button" class="vw-nav vw-prev" aria-label="${tt("Foto anterior")}">‹</button><button type="button" class="vw-nav vw-next" aria-label="${tt("Próxima foto")}">›</button>`:""}</div>`;
  try{ history.pushState({ty:"foto"},"",location.href); S.vw.hist=true; }catch(e){}
  const v=host.querySelector(".viewer"), img=host.querySelector(".vw-img"), stage=host.querySelector(".vw-stage");
  host.querySelector(".vw-x").addEventListener("click",e=>{ e.stopPropagation(); closeViewer(); });
  host.querySelectorAll(".vw-nav").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); vwGo(b.classList.contains("vw-next")?1:-1); }));
  const pts=new Map(); let g=null, lastTap=0, moved=false;
  const apply=(anim)=>{ const w=S.vw; img.style.transition=anim?"transform .2s ease-out":"none"; img.style.transform=`translate(${w.x}px,${w.y}px) scale(${w.s})`; };
  const clamp=()=>{ const w=S.vw, r=stage.getBoundingClientRect(); const nw=img.naturalWidth||1, nh=img.naturalHeight||1, f=Math.min(r.width/nw,r.height/nh); const bw=nw*f, bh=nh*f;
    const mx=Math.max(0,(bw*w.s-r.width)/2), my=Math.max(0,(bh*w.s-r.height)/2); w.x=Math.max(-mx,Math.min(mx,w.x)); w.y=Math.max(-my,Math.min(my,w.y)); };
  const zoomAt=(ns,cx,cy)=>{ const w=S.vw, r=stage.getBoundingClientRect(); ns=Math.max(1,Math.min(5,ns)); const ox=cx-(r.left+r.width/2), oy=cy-(r.top+r.height/2);
    w.x=ox-(ox-w.x)*ns/w.s; w.y=oy-(oy-w.y)*ns/w.s; w.s=ns; if(w.s<=1.01){ w.s=1; w.x=0; w.y=0; } clamp(); };
  S.vw.apply=apply; S.vw.img=img;
  stage.addEventListener("pointerdown",e=>{ try{stage.setPointerCapture(e.pointerId);}catch(_){} pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); moved=false;
    const w=S.vw; if(pts.size===2){ const [a,b]=[...pts.values()]; g={k:"pinch",d0:Math.hypot(a.x-b.x,a.y-b.y)||1,s0:w.s,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,x0:w.x,y0:w.y}; }
    else if(pts.size===1){ g={k:"one",sx:e.clientX,sy:e.clientY,x0:w.x,y0:w.y,t:Date.now()}; } });
  stage.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)||!g) return; pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); const w=S.vw;
    if(g.k==="pinch"&&pts.size>=2){ const [a,b]=[...pts.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y); const mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
      w.s=g.s0; w.x=g.x0+(mx-g.mx); w.y=g.y0+(my-g.my); zoomAt(g.s0*d/g.d0,mx,my); moved=true; apply(false); return; }
    if(g.k==="one"){ const dx=e.clientX-g.sx, dy=e.clientY-g.sy; if(Math.abs(dx)>6||Math.abs(dy)>6) moved=true;
      if(w.s>1){ w.x=g.x0+dx; w.y=g.y0+dy; clamp(); apply(false); }
      else { img.style.transition="none"; img.style.transform=Math.abs(dx)>Math.abs(dy)?`translateX(${dx}px)`:`translateY(${Math.max(0,dy)}px)`; v.style.background=Math.abs(dy)>Math.abs(dx)&&dy>0?`rgba(0,0,0,${Math.max(.35,1-dy/500)})`:""; } } });
  const up=e=>{ if(!pts.has(e.pointerId)) return; pts.delete(e.pointerId); const w=S.vw; if(!w) return;
    if(g&&g.k==="pinch"){ if(pts.size===1){ const [a]=[...pts.values()]; g={k:"one",sx:a.x,sy:a.y,x0:w.x,y0:w.y,t:Date.now()}; } else g=null; apply(true); return; }
    if(g&&g.k==="one"&&pts.size===0){ const dx=e.clientX-g.sx, dy=e.clientY-g.sy; g=null;
      if(w.s<=1){ v.style.background="";
        if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)&&w.ids.length>1){ vwGo(dx<0?1:-1); return; }
        if(dy>110&&Math.abs(dy)>Math.abs(dx)){ closeViewer(); return; }
        apply(true); }
      if(!moved){ const now=Date.now(); if(now-lastTap<300){ lastTap=0; if(w.s>1){ w.s=1; w.x=0; w.y=0; } else zoomAt(2.5,e.clientX,e.clientY); apply(true); } else lastTap=now; } } };
  stage.addEventListener("pointerup",up); stage.addEventListener("pointercancel",up);
  stage.addEventListener("wheel",e=>{ e.preventDefault(); zoomAt(S.vw.s*(e.deltaY<0?1.15:1/1.15),e.clientX,e.clientY); apply(false); },{passive:false});
  vwShow(); requestAnimationFrame(()=>v.classList.add("on")); }
function vwShow(){ const w=S.vw; if(!w) return; w.s=1; w.x=0; w.y=0; const id=w.ids[w.i]; w.img.src=/^(img\/|data:)/.test(id)?id:imgURL(id); /* v1.198: a biblioteca abre a foto de referência inteira */ w.img.alt=tt("Foto {i} de {n}",{i:w.i+1,n:w.ids.length}); w.apply(false);
  const c=$("#viewer .vw-count"); if(c) c.textContent=w.ids.length>1?`${w.i+1} / ${w.ids.length}`:""; }
function vwGo(d){ const w=S.vw; if(!w||w.ids.length<2) return; w.i=(w.i+d+w.ids.length)%w.ids.length; vwShow(); }
function closeViewer(){ const w=S.vw; if(!w) return; S.vw=null; $("#viewer").innerHTML=""; if(w.hist){ S.ignorePop=true; history.back(); } }
document.addEventListener("click",e=>{ const im=e.target.closest&&e.target.closest("#car .slide img"); if(!im||(!S.draft&&S.modalKind!=="resumo")) return; e.stopPropagation(); e.preventDefault();
  const ids=[...document.querySelectorAll("#car .slide:not(.clone) img")].map(x=>x.dataset.pid); openViewer(ids,ids.indexOf(im.dataset.pid)); },true);
document.addEventListener("keydown",e=>{ if(!S.vw) return; if(e.key==="Escape"){ e.stopImmediatePropagation(); closeViewer(); } else if(e.key==="ArrowRight"||e.key==="ArrowLeft"){ e.preventDefault(); vwGo(e.key==="ArrowRight"?1:-1); } },true);
/* ficha aberta ocupa uma entrada no histórico: o gesto/botão voltar fecha a ficha em vez de trocar de aba */
function modalHistSync(){ const want=!!S.modalKind; if(want&&!S.histModal){ try{ history.pushState({ty:"ficha"},"",location.href); S.histModal=true; }catch(e){} } else if(!want&&S.histModal){ S.histModal=false; S.ignorePop=true; history.back(); } }
window.addEventListener("popstate",()=>{ if(S.ignorePop){ S.ignorePop=false; return; } if(S.fsOpen){ S.fsHist=false; fsClose(true); return; } if(S.vw){ S.vw.hist=false; closeViewer(); return; } if(!S.histModal) return; S.histModal=false;
  if(!S.modalKind) return;
  if(S.askOpen){ askClose(); modalHistSync(); return; }
  if(cropperBack()){ modalHistSync(); return; }
  closeModal(); modalHistSync(); });
/* voltar do celular com uma janela por cima da ficha (recorte, histórico, mapa, escolha de foto…): fecha só essa janela */
function cropperBack(){ const h=$("#cropper"); if(!h||!h.innerHTML) return false;
  if(document.getElementById("ormap")){ orClose(); return true; }
  if(S.rsMap){ closeRsMap(); return true; }
  const b=h.querySelector('#cr-cancel,[data-sd="no"],[data-act="lgclose"],[data-pk=""],[data-l=""],[data-mgo="no"],[data-gn="no"],[data-bt="no"]');
  if(b) b.click(); else h.innerHTML=""; if(S.logC&&!h.innerHTML) S.logC=null; return true; }
function openCoral(id,back){ if(S.ro||S.off){ openResumo(id); return; } const c=S.allCorals.find(x=>x.id===id); if(!c) return; S.editBack=back?id:null; S.merge=null; S.moveTo=null; S.moveToday=false; S.draft=clone(c); S.isNew=false; S.pendingDeletes=[]; S.dirty=false; S.confirmClose=false; S.newUploads=[]; S.webOpen=false; S.webBlob=null;S.webUrl=""; S.spOther=false; S.orOther=false; S.dipTouched=false; S.galleryPick=null; S.modalKind="coral"; renderModal(); }
/* ---------- ficha-resumo (v1.62): abre ao tocar no habitante; o lápis leva à ficha de edição ---------- */
let SPIDX=null;
function spKeyNorm(s){ return normTxt(s).replace(/\s+/g," ").trim(); }
function spIndex(){ if(SPIDX) return SPIDX; const I=window.SPINFO; if(!I) return {}; SPIDX={}; for(const k in I.data) if(I.data[k]) SPIDX[spKeyNorm(k)]=I.data[k]; return SPIDX; }
function spInfo(c){ const I=window.SPINFO; if(!I||!c) return null; const idx=spIndex();
  const sp=spKeyNorm(String(c.species||"").replace(/\(.*$/,""));
  if(sp&&!/^outr/.test(sp)){ if(idx[sp]) return {d:idx[sp],lvl:"sp"}; const g=sp.split(" ")[0]; if(idx[g]) return {d:idx[g],lvl:"gen",g}; return null; }
  const ws=normTxt(c.name||"").trim().split(/\s+/).filter(Boolean); for(const nm of ws){ const byN=I.byName[nm]; if(byN&&idx[spKeyNorm(byN)]) return {d:idx[spKeyNorm(byN)],lvl:"nome"}; }
  if(ws[0]&&idx[ws[0]]) return {d:idx[ws[0]],lvl:"gen",g:ws[0]};
  const byG=I.byGroup[c.group]; if(byG&&idx[spKeyNorm(byG)]) return {d:idx[spKeyNorm(byG)],lvl:"grupo"};
  return null; }
/* sugestão "Você quis dizer…?" (v1.151): nome digitado que não existe na base → chave mais parecida (distância de edição) */
function spLev(a,b){ const m=a.length,n=b.length; if(Math.abs(m-n)>4) return 99; let p=[]; for(let j=0;j<=n;j++) p[j]=j; for(let i=1;i<=m;i++){ const c=[i]; for(let j=1;j<=n;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; } return p[n]; }
function spSuggest(val){ const idx=spIndex(); const s=spKeyNorm(String(val||"").replace(/\(.*$/,"")); if(s.length<4||/^outr/.test(s)||idx[s]) return ""; const hasG=!!idx[s.split(" ")[0]]; let best="",bd=99; for(const k in idx){ const kk=k.split(" ").length>1&&s.split(" ").length===1?k.split(" ")[0]:k; const d=spLev(s,kk); const lim=hasG?2:Math.max(2,Math.ceil(s.length*0.25)); if(d<=lim&&d<bd){ bd=d; best=k; } } return best; }
function spSugHTML(val,pre){ const k=spSuggest(val); if(!k) return ""; const nm=k.charAt(0).toUpperCase()+k.slice(1); return `${tt("Você quis dizer {nome}?",{nome:`<b>${esc(nm)}</b>`})} <button type="button" class="btn ghost sm" data-act="spSug" data-v="${esc(nm)}" data-pre="${pre}">${tt("Usar este nome")}</button>`; }
/* alerta legal (v1.92): d.leg={k:"proibido"|"invasora",t:texto,s:fonte}; vale para a espécie ou o gênero, nunca por nome ou grupo */
function legOf(c){ const i=spInfo(c); return i&&i.d&&i.d.leg&&(i.lvl==="sp"||i.lvl==="gen")?i.d.leg:null; }
function legChip(l){ return l?`<span class="chip ${l.k==="proibido"?"bad":"warn"}" title="${esc(tsp(l.t))}">${l.k==="proibido"?tt("Proibido no BR"):tt("Invasora no BR")}</span>`:""; }
function legBox(l){ return l?`<div class="rs-leg ${l.k}"><b>${l.k==="proibido"?tt("Proibido no Brasil"):tt("Espécie invasora no Brasil")}</b><span>${esc(tsp(l.t))}</span>${l.s?`<span class="small">${tt("Fonte: {s}",{s:esc(l.s)})}</span>`:""}</div>`:""; }
function rsKind(c,d){ if(d) return d.t; const k=catOf(c).k; return k==="peixes"?"fish":k==="anem"?"anem":k==="corais"?"coral":k==="alga"?"alga":"inv"; }
const HARD=new Set(["lps","sps","nps"]);
function rsPair(a,ad,b,bd){
  const ka=rsKind(a,ad), kb=rsKind(b,bd), ga=genusOf(a), gb=genusOf(b), has=(d,t)=>!!(d&&d.tags&&d.tags.includes(t));
  /* why: motivo mostrado (traduzido); pt: o mesmo motivo em português, chave interna do farol (farolSev, FAROL_FRASES) */
  const N=(why)=>({near:true,why}), F=(k,pt,why,cm)=>({near:false,k,why,pt,cm});
  if(ka==="coral"){
    if(kb==="coral"){ if(!ad||!bd) return null;
      if(ga&&ga===gb) return N(tt("Mesmo gênero"));
      if(has(ad,"euph")&&has(bd,"euph")) return N(tt("Euphyllia: costumam se tolerar"));
      if(has(bd,"chem")&&HARD.has(a.group)) return F("q","Libera terpenos que irritam corais duros",tt("Libera terpenos que irritam corais duros"));
      if(has(ad,"chem")&&HARD.has(b.group)) return F("q",`Sofre com os terpenos do ${a.name}`,tt("Sofre com os terpenos do {nome}",{nome:a.name}));
      if(has(bd,"encroach")) return F("f","Cresce por cima e cobre os vizinhos",tt("Cresce por cima e cobre os vizinhos"),bd.dist);
      if(has(ad,"encroach")) return F("f",`${a.name} cresce por cima dele`,tt("{nome} cresce por cima dele",{nome:a.name}),ad.dist);
      if(bd.temper===2) return F("f","Tem varredores: queima quem encosta",tt("Tem varredores: queima quem encosta"),Math.max(ad.dist||0,bd.dist||0));
      if(ad.temper===2) return F("f",`Os varredores do ${a.name} queimam este coral`,tt("Os varredores do {nome} queimam este coral",{nome:a.name}),Math.max(ad.dist||0,bd.dist||0));
      if(ad.temper>=1&&bd.temper>=1) return F("f","Os dois soltam tentáculos: brigam se encostarem",tt("Os dois soltam tentáculos: brigam se encostarem"),10);
      if(ad.temper==null||bd.temper==null) return null; /* TY-014: sem temperamento não dá para dizer que não há guerra */
      return N(tt("Sem guerra conhecida")); }
    if(kb==="anem") return F("f","Anêmona anda e queima corais",tt("Anêmona anda e queima corais"),bd?bd.dist:20);
    if(kb==="fish"){ if(bd&&bd.host&&bd.host.includes(ga)) return N(tt("Pode adotar como hospedeiro")); if(bd&&bd.reef===2) return F("f","Belisca corais",tt("Belisca corais")); return null; }
    if(kb==="inv"&&has(bd,"knocks")) return F("f","Pode derrubar mudas soltas",tt("Pode derrubar mudas soltas"));
    if(kb==="inv"&&bd&&bd.reef===2) return F("p","Come corais",tt("Come corais"));
    return null; }
  if(ka==="anem"){
    if(kb==="coral") return F("f","Queima corais em que encosta",tt("Queima corais em que encosta"),ad?ad.dist:20);
    if(kb==="anem") return ga===gb?N(tt("Mesma espécie")):F("q","Anêmonas diferentes brigam",tt("Anêmonas diferentes brigam"));
    if(kb==="fish"){ if(ad&&ad.host&&ad.host.includes(gb)) return N(tt("Pode ser hospedeira deste palhaço")); if(bd&&bd.adult&&bd.adult<=8) return F("p","Pode capturar peixes pequenos à noite",tt("Pode capturar peixes pequenos à noite")); }
    return null; }
  if(ka==="fish"){
    if(kb==="fish"){ if(!ad||!bd) return null;
      if(has(ad,"cave")&&has(bd,"cave")) return F("t","Disputam toca e território",tt("Disputam toca e território"));
      if(has(ad,"tang")&&has(bd,"tang")) return F("t","Cirurgiões brigam entre si",tt("Cirurgiões brigam entre si"));
      if(has(ad,"pods")&&has(bd,"pods")) return F("c","Disputam os mesmos copépodes",tt("Disputam os mesmos copépodes"));
      if((has(bd,"eatfish")||has(bd,"predfish"))&&ad.adult&&ad.adult<=10) return F("p","Predador: pode comer peixes pequenos",tt("Predador: pode comer peixes pequenos"));
      if((has(ad,"eatfish")||has(ad,"predfish"))&&bd.adult&&bd.adult<=10) return F("p",`${a.name} pode comê-lo`,tt("{nome} pode comê-lo",{nome:a.name}));
      if(has(ad,"damsel")&&has(bd,"damsel")) return F("t","Donzelas brigam entre si",tt("Donzelas brigam entre si"));
      if(has(ad,"angel")&&has(bd,"angel")) return F("t","Peixes-anjo brigam entre si",tt("Peixes-anjo brigam entre si"));
      if(ad.temper===0&&(bd.temper===2||(bd.temper===1&&bd.terr))) return F("t",bd.temper===2?"Agressivo: pode perseguir":`Territorial (${bd.terr}): pode perseguir`,bd.temper===2?tt("Agressivo: pode perseguir"):tt("Territorial ({t}): pode perseguir",{t:tsp(bd.terr)}));
      if(bd.temper===0&&(ad.temper===2||(ad.temper===1&&ad.terr))) return F("t",`${a.name} pode persegui-lo`,tt("{nome} pode persegui-lo",{nome:a.name}));
      if(ad.temper==null||bd.temper==null||!(ad.adult>0)||!(bd.adult>0)) return null; /* TY-014: ficha incompleta não vira "convive bem" */
      return N(tt("Convive bem")); }
    if(kb==="coral"){ if(ad&&ad.host&&ad.host.includes(gb)) return N(tt("Pode adotar como hospedeiro")); if(ad&&ad.reef===2) return F("f",`${a.name} belisca corais`,tt("{nome} belisca corais",{nome:a.name})); return null; }
    if(kb==="anem"){ if(ad&&ad.host&&ad.host.includes(gb)) return N(tt("Pode adotar como hospedeira")); if(ad&&ad.adult&&ad.adult<=8) return F("p","A anêmona pode capturar peixes pequenos",tt("A anêmona pode capturar peixes pequenos")); return null; }
    if(kb==="inv"&&ad){ if(has(ad,"eatshrimp")&&has(bd,"shrimp")) return F("p",`${a.name} come camarões pequenos`,tt("{nome} come camarões pequenos",{nome:a.name}));
      if(has(ad,"eatinv")) return F("p",`${a.name} come invertebrados`,tt("{nome} come invertebrados",{nome:a.name}));
      if(has(bd,"eatfish")&&ad.adult&&ad.adult<=10) return F("p","Predador: pode comer peixes pequenos",tt("Predador: pode comer peixes pequenos"));
      if(has(ad,"pods")&&has(bd,"pods")) return F("c","Come os copépodes da população",tt("Come os copépodes da população")); }
    return null; }
  if(ka==="inv"&&kb==="fish"&&bd){
    if(has(bd,"eatshrimp")&&has(ad,"shrimp")) return F("p",`${b.name} come camarões pequenos`,tt("{nome} come camarões pequenos",{nome:b.name}));
    if(has(bd,"eatinv")) return F("p",`${b.name} come invertebrados`,tt("{nome} come invertebrados",{nome:b.name}));
    if(has(ad,"eatfish")&&bd.adult&&bd.adult<=10) return F("p",`${a.name} pode comer este peixe`,tt("{nome} pode comer este peixe",{nome:a.name}));
    if(has(ad,"shrimp")&&/Limpador/.test(ad.role||"")) return N(tt("Limpa os peixes"));
    return null; }
  if(ka==="inv"&&kb==="coral"){ if(ad&&has(ad,"knocks")) return F("f",`${a.name} pode derrubar esta muda se estiver solta`,tt("{nome} pode derrubar esta muda se estiver solta",{nome:a.name})); if(ad&&ad.reef===2) return F("p",`${a.name} come corais`,tt("{nome} come corais",{nome:a.name})); return null; }
  if(ka==="inv"&&kb==="inv"){
    if(has(ad,"hermit")&&has(bd,"snail")) return F("p","Paguros podem matar caramujos pela concha",tt("Paguros podem matar caramujos pela concha"));
    if(has(ad,"snail")&&has(bd,"hermit")) return F("p","Paguros podem matar caramujos pela concha",tt("Paguros podem matar caramujos pela concha"));
    if(has(ad,"shrimp")&&has(bd,"shrimpAggr")) return F("f","Ataca outros camarões",tt("Ataca outros camarões"));
    if(has(ad,"shrimpAggr")&&has(bd,"shrimp")) return F("f",`${a.name} ataca outros camarões`,tt("{nome} ataca outros camarões",{nome:a.name}));
    if(has(bd,"eatshrimp")&&has(ad,"shrimp")) return F("p","Come camarões pequenos",tt("Come camarões pequenos"));
    if(has(ad,"eatshrimp")&&has(bd,"shrimp")) return F("p",`${a.name} come camarões pequenos`,tt("{nome} come camarões pequenos",{nome:a.name}));
    if(has(bd,"eatinv")) return F("p","Come invertebrados",tt("Come invertebrados"));
    if(has(ad,"eatinv")) return F("p",`${a.name} come invertebrados`,tt("{nome} come invertebrados",{nome:a.name})); }
  return null; }
const RS_K={f:tt("Guerra física"),q:tt("Guerra química"),t:tt("Território / briga"),p:tt("Predação"),c:tt("Disputa por comida")};
/* TY-014: unk = par que não deu para avaliar (ficha ausente ou sem o campo que a regra usa); nunca conta como compatível */
function rsUnknown(c,ci,b,bi){ const kc=rsKind(c,ci&&ci.d), kb=rsKind(b,bi&&bi.d); if(kc==="alga"||kb==="alga") return false; if(!ci||!bi) return true;
  if(!(kc===kb||kc==="anem"||kb==="anem")) return false; const gc=spGap(ci.d), gb=spGap(bi.d); return !!(gc.key.length||gb.key.length); }
function rsCompat(c,ci){ const near=[],far=[],unk=[]; const pool=(S.corals||[]).concat(c.wish?(S.wish||[]):[]).filter(x=>x.id!==c.id);
  for(const b of pool){ const bi=spInfo(b); const r=rsPair(c,ci&&ci.d,b,bi&&bi.d); if(!r){ if(rsUnknown(c,ci,b,bi)) unk.push({o:b}); continue; } (r.near?near:far).push(Object.assign({o:b},r)); }
  return {near,far,unk}; }
function rsAv(c,sz){ const p=coverFor(c,S.light); return `<span class="rs-av" style="${sz?`width:${sz}px;height:${sz}px`:""}">${p?`<img ${thumbSrc(p.id)} alt="" loading="lazy">`:`<i class="k-${catOf(c).k}">${catIcon(catOf(c).k)}</i>`}</span>`; }
const RS_IC={
  fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  care:'<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  flow:'<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0"/>', grow:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  temp:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', dist:'<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  tank:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10c3 1.5 6-1.5 9 0s6 1.5 9 0"/>', size:'<path d="M4 20L20 4M4 14v6h6M20 10V4h-6"/>',
  jump:'<path d="M3 18c3-6 7-9 12-9M11 5l4 4-4 4M3 21h18"/>', wild:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  ok:'<path d="M5 12l5 5 9-10"/>', no:'<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>', chem:'<path d="M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/>',
  drop:'<path d="M12 3c-2 4-6 5-6 10a6 6 0 0 0 12 0c0-5-4-6-6-10z"/>', pos:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18M8 15l2-4 3 2 2-3"/>',
  role:'<path d="M4 20h16M6 16l4-8 4 5 4-9"/>', map:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="10.5"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'};
function rsI(k){ return `<svg class="rs-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RS_IC[k]}</svg>`; }
function rsFlt(k,vals,inner){ const c=S.allCorals.find(x=>x.id===S.rsId); if(!c||c.gone||!SPF.some(a=>a.k===k)) return inner; return `<button type="button" class="rs-flt" data-act="rsflt" data-a="${k}" data-v="${vals.join(",")}" title="${tt("Ver na lista só com este valor")}">${inner}</button>`; }
function rsScale(ic,lab,sc,a,b,cls,note,span,fk){ const txt=(a===b?sc[a]:tt("{a} a {b}",{a:sc[a],b:sc[b]})).toLowerCase().replace(/^./,x=>x.toUpperCase());
  return `<div class="card rs-t ${cls} ${span?"span2":""}"><div class="rs-lab">${rsI(ic)}${lab}</div><div class="rs-val">${fk?rsFlt(fk,Array.from({length:b-a+1},(_,i)=>a+i),esc(txt)):esc(txt)}</div>
    <div class="rs-bar">${sc.map((t,i)=>`<i class="${i>=a&&i<=b?"on":""}"></i>`).join("")}</div><div class="rs-ends"><span>${sc[0]}</span><span>${sc[sc.length-1]}</span></div>${note?`<div class="rs-note">${esc(note)}</div>`:""}</div>`; }
function rsPar(p){ const M=500,L=Math.min(p[0],M)/M*100,R=Math.min(p[1],M)/M*100;
  return `<div class="card rs-t span2"><div class="rs-lab">${rsI("sun")}PAR<span class="num rs-parv">${p[0]}–${p[1]}</span></div><div class="rs-ruler"><i style="left:${L}%;width:${Math.max(2,R-L)}%"></i></div><div class="rs-ticks num"><span>0</span><span>100</span><span>200</span><span>300</span><span>400</span><span>500</span></div></div>`; }
function rsNums(arr){ return `<div class="rs-nums">${arr.map(n=>`<div class="card"><span class="rs-nic">${rsI(n.i)}</span><b class="num">${n.f?rsFlt(n.f[0],n.f[1],esc(String(n.v))+(n.u?`<small> ${n.u}</small>`:"")):esc(String(n.v))+(n.u?`<small> ${n.u}</small>`:"")}</b><span class="rs-lab2">${n.l}${n.ok===true?` <em class="ok">✓</em>`:n.ok===false?` <em class="bad">!</em>`:""}</span>${n.s?`<span class="rs-note">${esc(n.s)}</span>`:""}</div>`).join("")}</div>`; }
function rsPos(p){ if(!p) return ""; const W=300,H=118,sY=84,alt=p.alt||[];
  let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tt("Posição no aquário")}"><rect x="1" y="1" width="${W-2}" height="${H-2}" rx="10" class="pz-bg"/>`;
  [[tt("Topo"),6,32],[tt("Meio"),32,58],[tt("Fundo"),58,84]].forEach(([l,a,b],i)=>{ const on=alt.includes(i)&&!p.sump; g+=`<rect x="2" y="${a}" width="${W-4}" height="${b-a}" class="${on?"pz-on":"pz-off"}"/>${i?`<line x1="2" x2="${W-2}" y1="${a}" y2="${a}" class="pz-ln"/>`:""}<text x="${W-10}" y="${a+17}" text-anchor="end" class="${on?"pz-ton":"pz-t"}">${l}</text>`; });
  const sand=p.base==="areia", rock=p.base==="rocha";
  g+=`<path d="M2 ${sY} Q60 ${sY-4} 120 ${sY} T${W-2} ${sY-2} V${H-10} Q${W-2} ${H-2} ${W-10} ${H-2} H10 Q2 ${H-2} 2 ${H-10}z" class="${sand?"pz-sand on":"pz-sand"}"/><text x="${W-10}" y="${H-10}" text-anchor="end" class="${sand?"pz-tsand":"pz-t"}">${tt("Areia")}</text>`;
  g+=`<path d="M20 ${sY+2} L28 64 Q40 40 62 46 Q74 22 98 34 Q120 30 130 56 Q150 60 154 ${sY+2}z" class="${rock?"pz-rock on":"pz-rock"}"/>`;
  let m=[];
  if(p.cave==="areia"){ g+=`<path d="M196 ${sY-1} Q196 ${sY+22} 214 ${sY+22} Q232 ${sY+22} 232 ${sY-1}z" class="pz-cave"/>`; m=[[214,72]]; }
  else if(p.cave){ g+=`<path d="M100 ${sY+2} Q100 70 112 70 Q124 70 124 ${sY+2}z" class="pz-cave"/>`; m=[[136,78]]; }
  else if(p.base==="coluna"){ const y=alt.includes(1)?44:alt.includes(0)?20:70; m=[[200,y],[228,y+7],[250,y-4]]; }
  else if(sand) m=[[214,sY+3]];
  else if(rock){ const y=alt.includes(0)?32:alt.includes(1)?44:62; m=[[alt.includes(0)?86:62,y]]; }
  if(!p.sump) m.forEach(([x,y])=>g+=`<circle cx="${x}" cy="${y}" r="7" class="pz-mk"/>`);
  if(p.sump) g+=`<rect x="1" y="1" width="${W-2}" height="${H-2}" rx="10" class="pz-dim"/><rect x="60" y="36" width="180" height="56" rx="8" class="pz-sump"/><text x="150" y="68" text-anchor="middle" class="pz-ton">${tt("Sump / refúgio")}</text>`;
  g+=`</svg>`;
  const T3=[tt("Topo"),tt("Meio"),tt("Fundo")];
  const ttl=p.sump?tt("Sump / refúgio"):[(alt.length>1?tt("{a} a {b}",{a:T3[alt[0]],b:T3[alt[alt.length-1]]}):alt.map(i=>T3[i]).join("")).toLowerCase().replace(/^./,x=>x.toUpperCase()), {rocha:tt("na rocha"),areia:tt("na areia"),coluna:tt("nadando livre")}[p.base]||""].filter(Boolean).join(", ");
  return `<div class="card rs-t span2 rs-pos"><div class="rs-lab">${rsI("pos")}${tt("Posição no aquário")}</div><div class="rs-val">${esc(ttl)}</div>${g}
    ${(p.needs||[]).length?`<div class="rs-chips">${p.needs.map(n=>`<span class="chip ${/espaço em volta|bombas|não colar|tampa/i.test(n)?"bad":/areia|toca/i.test(n)?"warn":"acc"}">${esc(tsp(n))}</span>`).join("")}</div>`:""}${p.note?`<div class="rs-note">${esc(tsp(p.note))}</div>`:""}</div>`; }
function rsNone(ic,lab,span){ return `<div class="card rs-t neutral ${span?"span2":""}"><div class="rs-lab">${rsI(ic)}${lab}</div><div class="rs-val muted">${tt("Não informado")}</div></div>`; }
/* TY-038 (v1.258): os quatro campos padronizados da biblioteca (litragem mínima, tamanho adulto, temperamento e dieta), sempre no mesmo formato e unidade,
   cada um com fonte e data (fs/fdk sobrepõem src/fd por campo). Campo vazio = "Não informado"; na = não se aplica (ex.: temperamento de macroalga). Base de TY-014 e TY-015. */
function spStd(d){ if(!d) return null; const T=d.t, src=d.src||[], fs=d.fs||{}, fk=d.fdk||{};
  const F=(k,v,na)=>na&&v==null?{k,na:1}:{k,v,src:v==null?[]:(fs[k]||src),dt:v==null?null:(fk[k]||d.fd||null)};
  const tp=T==="anem"?d.aggr:(T==="fish"||T==="coral")?d.temper:null;
  return [F("minL",d.minL>0?+d.minL:null,T==="alga"), F("adult",d.adult>0?+d.adult:d.spread?"spread":null,T==="alga"),
    F("temper",tp==null?null:Math.min(2,tp),T==="alga"), F("food",Array.isArray(d.food)&&d.food.some(Boolean)?d.food.map((x,i)=>x?i:-1).filter(i=>i>=0):null,T==="alga")]; }
function spStdLab(k,T){ return {minL:tt("Litragem mínima"),adult:tt("Tamanho adulto"),temper:T==="anem"?tt("Agressividade"):tt("Temperamento"),food:tt("Dieta")}[k]; }
function spStdVal(f,T){ if(f.na) return ""; if(f.v==null) return tt("Não informado");
  if(f.k==="minL") return `${tNum(f.v)} L`; if(f.k==="adult") return f.v==="spread"?tt("Espalha, sem tamanho fixo"):`${tNum(f.v)} cm`;
  if(f.k==="temper") return (T==="anem"?[tt("Baixa"),tt("Média"),tt("Alta")]:T==="coral"?[tt("Pacífico"),tt("Semi-agressivo"),tt("Agressivo")]:[tt("Pacífico"),tt("Semiagressivo"),tt("Agressivo")])[f.v];
  return orJoin(f.v.map(i=>RS_FOOD[i])); }
/* Linha de fontes da ficha: agrupa os campos com a mesma fonte e data; os vazios vão numa linha só ("Não informado: …"). */
function spStdSrc(d){ const L=spStd(d); if(!L) return ""; const T=d.t, low=s=>s.charAt(0).toLowerCase()+s.slice(1), by={}, ord=[], miss=[];
  L.forEach(f=>{ if(f.na) return; if(f.v==null){ miss.push(low(spStdLab(f.k,T))); return; } const g=(f.src.join(", "))+"|"+(f.dt||""); if(!by[g]){ by[g]={src:f.src,dt:f.dt,ks:[]}; ord.push(g); } by[g].ks.push(low(spStdLab(f.k,T))); });
  const one=(x,all)=>{ const s=x.src.length?tt("Fontes: {f}",{f:x.src.join(", ")}):tt("Sem fonte registrada"); const w=x.dt?" · "+tt("registrado em {d}",{d:fmtDate(x.dt)}):"";
    return all?s+w:`${orJoin(x.ks).replace(/^./,c=>c.toUpperCase())}: ${low(s)}${w}`; };
  const out=ord.map(g=>one(by[g],ord.length===1&&!miss.length));
  if(miss.length) out.push(tt("Não informado: {c}",{c:orJoin(miss)}));
  return out.map(s=>`<span class="small muted rs-fsrc">${esc(s)}</span>`).join(""); }
const RS_FOOD=[tt("Ração"),tt("Congelado"),tt("Vivo"),tt("Artêmia"),tt("Alga"),tt("Microvida"),tt("Detritos"),tt("Plâncton"),tt("Outros")];
function rsFood(f,fn){ if(!f||!f.some(Boolean)) return `<div class="rs-sec"><h3 class="rs-h">${tt("O que come")}</h3><p class="small muted">${tt("Não informado")}</p></div>`; return `<div class="rs-sec"><h3 class="rs-h">${tt("O que come")}</h3><div class="rs-chips">${RS_FOOD.map((l,i)=>f[i]?`<span class="chip ok">✓ ${l}</span>`:i<5?`<span class="chip neutral off">${l}</span>`:"").join("")}</div>${fn?`<p class="small rs-fn">${esc(fn)}</p>`:""}</div>`; }
function rsBody(c,info){ const d=info.d, k=d.t, tk=curTank(), L=tk&&+tk.liters>0?+tk.liters:0;
  const hasL=d.minL>0, lit={i:"tank",l:tt("Litragem mín."),v:hasL?d.minL:tt("Não informado"),u:hasL?"L":"",ok:L&&hasL?L>=d.minL:undefined,s:L?tt("meu: {l} L",{l:L}):"",f:hasL?["minL",[d.minL<=100?0:d.minL<=300?1:2]]:null};
  const adult={i:"size",l:tt("Adulto"),v:d.adult>0?d.adult:d.spread?tt("espalha"):tt("Não informado"),u:d.adult>0?"cm":"",f:d.adult>0?["size",[d.adult<=10?0:d.adult<=30?1:2]]:null};
  const C3=["ok","warn","bad"]; let t="";
  if(k==="coral"){ const sc=[rsScale("care",tt("Cuidado"),[tt("Iniciante"),tt("Moderado"),tt("Avançado")],d.care,d.care,C3[d.care],undefined,undefined,"care"),
      rsScale("grow",tt("Crescimento"),[tt("Lento"),tt("Moderado"),tt("Rápido")],d.growth,d.growth,"acc",undefined,undefined,"growth"),
      rsScale("flow",tt("Fluxo"),[tt("Baixo"),tt("Médio"),tt("Alto")],d.flow[0],d.flow[1],"acc",undefined,undefined,"flow"), rsScale("sun",tt("Luz"),[tt("Baixa"),tt("Média"),tt("Alta")],d.light[0],d.light[1],"acc",undefined,undefined,"light")];
    t=sc.join("")+(d.par?rsPar(d.par):"")+(d.temper==null?rsNone("temp",tt("Temperamento"),true):rsScale("temp",tt("Temperamento"),[tt("Pacífico"),tt("Semi-agressivo"),tt("Agressivo")],d.temper,d.temper,C3[d.temper],tsp(d.tnote),true,"temper"))+`<div class="span2">${rsNums([{i:"dist",l:tt("Distância"),v:d.dist,u:"cm"},lit,adult])}</div>`+rsPos(d.pos); }
  else if(k==="anem"){ t=[rsScale("care",tt("Cuidado"),[tt("Iniciante"),tt("Moderado"),tt("Avançado")],d.care,d.care,C3[d.care],undefined,undefined,"care"),(d.aggr==null?rsNone("temp",tt("Agressividade")):rsScale("temp",tt("Agressividade"),[tt("Baixa"),tt("Média"),tt("Alta")],d.aggr,d.aggr,C3[d.aggr],undefined,undefined,"temper")),
      rsScale("flow",tt("Fluxo"),[tt("Baixo"),tt("Médio"),tt("Alto")],d.flow[0],d.flow[1],"acc",undefined,undefined,"flow"),rsScale("sun",tt("Luz"),[tt("Baixa"),tt("Média"),tt("Alta")],d.light[0],d.light[1],"acc",undefined,undefined,"light")].join("")+(d.par?rsPar(d.par):"")+
      rsScale("jump",tt("Anda pelo aquário"),[tt("Pouco"),tt("Às vezes"),tt("Muito")],d.moves,d.moves,C3[d.moves],"",true)+
      `<div class="span2">${rsNums([{i:"dist",l:tt("Distância"),v:d.dist,u:"cm"},lit,adult])}</div>`+rsPos(d.pos); }
  else if(k==="fish"){ const T=[tt("Pacífico"),tt("Semiagressivo"),tt("Agressivo")], tm=d.temper==null?null:Math.min(2,d.temper);
    t=[rsScale("care",tt("Cuidado"),[tt("Iniciante"),tt("Moderado"),tt("Avançado")],d.care,d.care,C3[d.care],undefined,undefined,"care"),(tm==null?rsNone("temp",tt("Temperamento")):rsScale("temp",tt("Temperamento"),T,tm,tm,C3[tm],tsp(d.tnote),undefined,"temper")).replace(/<\/div>$/,d.terr?`<div class="rs-chips"><span class="chip warn">${tt("Territorial: {t}",{t:esc(tsp(d.terr))})}</span></div></div>`:"</div>"),
      rsScale("jump",tt("Salta do aquário"),[tt("Não"),tt("Às vezes"),tt("Muito")],d.jump,d.jump,C3[d.jump],d.jump?tt("precisa de tampa"):"",undefined,"jump"),
      rsScale("wild",tt("Origem"),[tt("Cativeiro"),tt("Ambos"),tt("Selvagem")],d.origin,d.origin,["ok","acc","warn"][d.origin],undefined,undefined,"wild")].join("")+
      `<div class="span2">${rsNums([lit,adult,{i:"ok",l:tt("Com corais"),v:[tt("Reef safe"),tt("Cautela"),tt("Não")][d.reef],u:"",f:["reef",[d.reef]]}])}</div>`+rsPos(d.pos); }
  else if(k==="alga"){ t=[rsScale("care",tt("Cuidado"),[tt("Iniciante"),tt("Moderado"),tt("Avançado")],d.care,d.care,C3[d.care],undefined,undefined,"care"),rsScale("sun",tt("Luz"),[tt("Baixa"),tt("Média"),tt("Alta")],d.light[0],d.light[1],"acc",undefined,undefined,"light"),
      rsScale("grow",tt("Crescimento"),[tt("Lento"),tt("Moderado"),tt("Rápido")],d.growth,d.growth,"acc",undefined,undefined,"growth"),rsScale("drop",tt("Exporta nutrientes"),[tt("Pouco"),tt("Médio"),tt("Muito")],d.exp,d.exp,["warn","acc","ok"][d.exp]),
      rsScale("temp",tt("Invasiva"),[tt("Não"),tt("Atenção"),tt("Sim")],d.inv,d.inv,C3[d.inv],"",true)].join("")+
      `<div class="card rs-t span2 wide"><div class="rs-lab">${rsI("role")}${tt("Onde manter")}</div><div class="rs-val">${{display:tt("No aquário principal"),sump:tt("No sump / refúgio"),ambos:tt("Aquário ou refúgio")}[d.local]||"—"}</div>${d.eaten?`<div class="rs-note">${tt("Quem come: {x}",{x:esc(tsp(d.eaten))})}</div>`:""}${(d.risks||[]).length?`<div class="rs-chips">${d.risks.map(r=>`<span class="chip warn">${esc(tsp(r))}</span>`).join("")}</div>`:""}</div>`+rsPos(d.pos); }
  else { t=[rsScale("care",tt("Cuidado"),[tt("Iniciante"),tt("Moderado"),tt("Avançado")],d.care,d.care,C3[d.care],undefined,undefined,"care"),rsScale("ok",tt("Com corais"),[tt("Reef safe"),tt("Cautela"),tt("Não")],d.reef,d.reef,C3[d.reef],undefined,undefined,"reef")].join("")+
      `<div class="card rs-t span2 wide"><div class="rs-lab">${rsI("role")}${tt("Função")}</div><div class="rs-val">${esc(tsp(d.role)||"—")}</div>${(d.risks||[]).length?`<div class="rs-chips">${d.risks.map(r=>`<span class="chip warn">${esc(tsp(r))}</span>`).join("")}</div>`:""}</div>`+
      `<div class="span2">${rsNums([lit,adult])}</div>`+rsPos(d.pos); }
  return `<div class="rs-tiles">${t}</div>${(k==="fish"||k==="inv")?rsFood(d.food,tsp(d.fn)):""}${d.host&&d.host.length&&k==="anem"?`<div class="rs-sec"><h3 class="rs-h">${tt("Hospeda")}</h3><div class="rs-chips"><span class="chip acc">${tt("Palhaços (Amphiprion)")}</span></div></div>`:""}`; }
function rsList(arr,near,lim){ const rows=(lim?arr.slice(0,lim):arr);
  if(near) return `<div class="rs-chips">${rows.map(x=>`<span class="rs-pchip">${rsAv(x.o)}${esc(x.o.name)}${x.o.wish?` <small class="muted">· ${tt("Wishlist")}</small>`:""}</span>`).join("")}${lim&&arr.length>lim?`<button class="rs-pchip more" data-act="rsall">+${arr.length-lim}</button>`:""}</div>`;
  const by={}; rows.forEach(x=>(by[x.k]=by[x.k]||[]).push(x));
  return Object.keys(by).map(k=>`<div class="rs-grp">${rsI(k==="q"?"chem":k==="f"?"drop":"temp")}${RS_K[k]}</div>${by[k].map(x=>`<div class="rs-row">${rsAv(x.o)}<div><div class="nm">${esc(x.o.name)}${x.o.wish?` <small class="muted">· ${tt("Wishlist")}</small>`:""}</div><div class="rs">${esc(x.why)}</div></div>${x.cm?`<span class="chip bad num">${x.cm} cm</span>`:""}</div>`).join("")}`).join(""); }
function rsCompatHTML(c,ci,cp){ const k=rsKind(c,ci&&ci.d); const tk=curTank(); const all=S.rsAll;
  const unkC=(cp.unk||[]).length?`<div class="card rs-unk"><div class="rs-ch muted">${rsI("wild")}${tt("Sem dados para avaliar")}<span class="num">${cp.unk.length}</span></div>${rsList(cp.unk,true,all?0:8)}<p class="small muted rs-unkn">${tt("Faltam dados nas fichas destes animais para avaliar")}</p></div>`:"";
  if(!cp.near.length&&!cp.far.length&&!unkC) return `<div class="rs-sec"><div class="rs-cmph"><h3 class="rs-h">${tk?tt("No {t}",{t:esc(tk.name)}):tt("No aquário")}</h3></div><div class="card rs-empty small muted">${(S.corals||[]).length>1?tt("Nenhum conflito ou afinidade conhecida com os habitantes deste aquário."):tt("Sem outros habitantes neste aquário.")}</div></div>`;
  const nearT=k==="coral"?tt("Pode ficar perto"):tt("Convive bem"), farT=k==="coral"?tt("Manter longe"):tt("Atenção");
  return `<div class="rs-sec"><div class="rs-cmph"><h3 class="rs-h">${tk?tt("No {t}",{t:esc(tk.name)}):tt("No aquário")}</h3><button class="rs-mapbtn" data-act="rsmap">${rsI("map")}${tt("Ver mapa")}</button></div>
    <div class="rs-cmp">${cp.near.length?`<div class="card rs-near"><div class="rs-ch ok">${rsI("ok")}${nearT}<span class="num">${cp.near.length}</span></div>${rsList(cp.near,true,all?0:8)}</div>`:""}
    ${cp.far.length?`<div class="card rs-far"><div class="rs-ch bad">${rsI("no")}${farT}<span class="num">${cp.far.length}</span></div>${rsList(cp.far,false,all?0:6)}${!all&&cp.far.length>6?`<button class="btn sm rs-allbtn" data-act="rsall">${tt("Ver todos ({n})",{n:cp.far.length})}</button>`:""}</div>`:""}${unkC}</div></div>`; }
/* fundo desfocado da ficha-resumo (v1.73): a claridade média da foto (16×16 px, uma vez por foto) deixa o véu mais forte em fotos claras */
const RS_LUM={};
function rsBg(c,K){ const pk=coverFor(c,S.light); return rsBgUrl(pk?imgURL(pk.id):"",K); }
function rsBgUrl(url,K){ if(!url) return `<div class="rs-bg" aria-hidden="true"><i class="k-${K.k}"></i><b></b></div>`;
  if(RS_LUM[url]==null){ RS_LUM[url]=.5; const im=new Image(); im.crossOrigin="anonymous";
    im.onload=()=>{ try{ const cv=document.createElement("canvas"); cv.width=cv.height=16; const g=cv.getContext("2d"); g.drawImage(im,0,0,16,16); const d=g.getImageData(0,0,16,16).data; let t=0; for(let j=0;j<d.length;j+=4) t+=(.2126*d[j]+.7152*d[j+1]+.0722*d[j+2])/255;
      RS_LUM[url]=+(t/256).toFixed(2); const bg=document.querySelector("#modal .rs-bg"); if(bg&&bg.dataset.u===url) bg.style.setProperty("--rs-l",RS_LUM[url]); }catch(e){} }; im.src=url; }
  return `<div class="rs-bg" aria-hidden="true" data-u="${esc(url)}" style="--rs-l:${RS_LUM[url]}"><i style="background-image:url('${esc(url)}')"></i><b></b></div>`; }
const FAV_P="M12 20.5s-7.5-4.6-9.2-9.5C1.6 7.6 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.1 4.2 6.5-1.7 4.9-9.2 9.5-9.2 9.5z";
const IC_HEART=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${FAV_P}"/></svg>`;
function favBtn(c){ if(S.ro||S.off) return ""; const on=!!c.fav; return `<button type="button" class="favbtn" data-act="fav" data-id="${esc(c.id)}" aria-pressed="${on}" aria-label="${on?tt("Remover dos favoritos"):tt("Favoritar")}" title="${on?tt("Remover dos favoritos"):tt("Favoritar")}">${IC_HEART}</button>`; }
function modalResumo(){ const c=S.allCorals.find(x=>x.id===S.rsId); if(!c) return ""; const info=spInfo(c); const K=catOf(c); const tk=S.tanks.find(t=>t.id===tankOf("corals",c.id))||curTank(); const G=c.gone;
  const oLt=S.light==="blue"?"white":"blue"; const rsFb=!realFor(c,S.light).length&&realFor(c,oLt).length>0; const slides=rsFb?photosFor(c,oLt):photosFor(c,S.light); const main=slides.length?`<div class="carwrap"><div class="car" id="car">${slides.map((id,i)=>`<div class="slide"><div class="ph"><img data-pid="${esc(id)}" src="${esc(imgURL(id))}" alt="${tt("Foto {i} de {n}",{i:i+1,n:slides.length})}" ${i>1?'loading="lazy"':""}>${tagRow(rsFb&&!isRefPh(c,id)?ltTag(oLt):"",isRefPh(c,id)?REF_TAG:"")}</div></div>`).join("")}</div>${slides.length>1?`<button class="carnav prev" type="button" data-act="carprev" aria-label="${tt("Foto anterior")}">‹</button><button class="carnav next" type="button" data-act="carnext" aria-label="${tt("Próxima foto")}">›</button>`:""}</div>${slides.length>1?`<div class="dots" id="cardots">${slides.map((_,i)=>`<span class="${i===0?"on":""}"></span>`).join("")}</div>`:""}`:(S.ro||S.off)?photoBox(c,S.light):tapPh(photoBox(c,S.light),`data-act="rsphadd" aria-label="${tt("Enviar foto")}"`);
  const lvl=info?(info.lvl!=="sp"?`<span class="small muted">${info.lvl==="gen"?tt("Consenso do gênero · não é recomendação desta espécie"):info.lvl==="grupo"?tt("Dados gerais do grupo (estimado)"):tt("Estimado pelo nome")}${S.ro?"":" · "+tt("confira a espécie no lápis")}</span>`:`<span class="small muted">${info.d.rv?tt("Ficha a revisar"):info.d.ver===2?tt("Consenso da comunidade"):info.d.ver?tt("Verificado"):tt("Consenso do gênero · não é recomendação desta espécie · a revisar")}</span>`)+spStdSrc(info.d):"";
  const cp=info?rsCompat(c,info):{near:[],far:[]}; S.rsCp=cp;
  const head=`<div class="rs-nrow"><h2 class="rs-name">${esc(c.name||tt("Sem nome"))}</h2>${G||c.wish?"":favBtn(c)}</div><div class="small muted">${c.species?`<i>${esc(c.species.replace(/ \(.*\)$/,""))}</i>${/\(/.test(c.species)?" ("+esc(c.species.replace(/^.*\(|\)$/g,""))+")":""} · `:""}${esc(GROUP_SHORT[c.group]||K.l)}</div>
    <div class="rs-chips" style="margin-top:8px">${G?`<span class="chip ${GONE_CLS[G.reason]||"neutral"}">${G.at?tt("{m} em {d}",{m:esc(GONE[G.reason]||tt("Removido")),d:fmtDate(G.at)}):esc(GONE[G.reason]||tt("Removido"))}</span>`:""}${c.wish?`<span class="chip acc">${tt("Wishlist")}</span>`:""}${tk?`<span class="chip neutral">${esc(tk.name)}</span>`:""}${c.addedAt&&!c.wish?`<span class="chip neutral">${tt("Entrada {d}",{d:fmtDate(c.addedAt)})}</span>`:""}${originChip(c)}${K.qty&&qtyOf(c)>1?`<span class="chip neutral">${tt("{n} un.",{n:qtyOf(c)})}</span>`:""}</div>${priceRow(c)}`;
  return `<div class="overlay rs-glass" data-act="bgclose">${rsBg(c,K)}<div class="modal rs" role="dialog" aria-modal="true" aria-label="${tt("Resumo de {nome}",{nome:esc(c.name)})}">
    <div class="mhead"><div style="min-width:0"><h2>${esc(c.name||tt("Sem nome"))}</h2><span class="small muted">${tt("Resumo")}</span></div>
      <div class="toolbar">${G?"":`<button class="btn primary rs-pen" data-act="rsedit" aria-label="${tt("Editar ficha")}" title="${tt("Editar ficha")}">${rsI("pen")}<span>${tt("Editar")}</span></button>`}<button class="btn" data-act="close">${tt("Fechar")}</button></div></div>
    <div class="mbody"><div class="cols">
      <div class="photo">${main}<div class="toolbar">${lightSeg()}</div><div class="rs-headm">${head}</div>${info&&info.d.tip?`<div class="rs-tip">${rsI("temp")}<span>${esc(tsp(info.d.tip))}</span></div>`:""}${legBox(legOf(c))}</div>
      <div style="display:grid;gap:16px;align-content:start">
        ${G?exBox(c):""}
        ${info?`<div class="rs-sec"><h3 class="rs-h">${tt("Resumo da espécie")}</h3>${lvl}${rsBody(c,info)}</div>${G||!roHab()?"":rsCompatHTML(c,info,cp)}`:`<div class="card rs-empty"><b>${tt("Resumo ainda não pesquisado")}</b><p class="small muted">${c.species?tt("A espécie “{sp}” ainda não está na base.",{sp:esc(c.species)}):tt("Este habitante não tem espécie cadastrada.")}${S.ro?"":" "+tt("Toque em Editar para conferir a espécie.")} ${tt("Espécies novas entram na base nas próximas versões.")}</p></div>`}
        ${orBox(c)}
        ${parBox(parSrc(parKeyOf(c),c.group,K,info&&info.d),true)}
        ${srcLinks(String(c.species||"").replace(/\s*\(.*$/,""),K)}
      </div></div></div></div></div>`; }
function openResumo(id){ const c=S.allCorals.find(x=>x.id===id); if(!c) return; closeRsMap(); S.draft=null; S.dirty=false; S.confirmClose=false; S.rsId=id; S.rsAll=false; S.modalKind="resumo"; renderModal(); }
function rsMapBox(){ const m=$("#modal .modal.rs"); const vw=window.innerWidth, vh=window.innerHeight;
  if(!m||vw<=760) return {l:0,t:0,w:vw,h:vh}; const r=m.getBoundingClientRect(); const t=Math.max(r.top,8), bt=Math.min(r.bottom,vh-8);
  return {l:r.left,t,w:r.width,h:Math.max(360,bt-t)}; }
/* mapa de vizinhança com zoom (v1.96): pinça no celular, + − e níveis no desktop, arrastar com zoom; o nome fica em 13 px sobre a foto */
const RS_ZMAX=4, RS_GMIN=10, RS_NAME_MIN=64;
function rsMapData(){ const c=S.allCorals.find(x=>x.id===S.rsId), cp=S.rsCp; if(!c||!cp) return null;
  return {c,cp,k:rsKind(c,(spInfo(c)||{}).d),near:cp.near.slice(0,12),far:cp.far.slice(0,20)}; }
const rsDesk=()=>matchMedia("(pointer:fine)").matches;
/* posições no zoom z: fotos crescem com z, o espaço entre elas encolhe até RS_GMIN e nunca encostam; os círculos abraçam as fotos */
function rsMapLayout(D,z,vw,vh){
  const sz=Math.max(260,Math.min(vw-24,vh-16,720)), big=Math.round(Math.min(84,Math.max(36,sz*.12)));
  const dN=big*z, dF=(big-4)*z, nN=D.near.length, nF=D.far.length;
  const G=Math.max(RS_GMIN,Math.min(24,Math.max(16,sz*.28-big))/z);
  let RN=Math.max(sz*.28,dN+G); if(nN>1) RN=Math.max(RN,(dN+G)/(2*Math.sin(Math.PI/nN)));
  const aN=i=>-1.2+i*2*Math.PI/Math.max(nN,1), aF=i=>-1.45+i*2*Math.PI/Math.max(nF,1);
  let RF=Math.max(sz/2-big/2-4,RN+(dN+dF)/2+G); if(nF>1) RF=Math.max(RF,(dF+G)/(2*Math.sin(Math.PI/nF)));
  const ok=R=>{ for(let i=0;i<nF;i++){ const fx=Math.cos(aF(i))*R, fy=Math.sin(aF(i))*R;
    for(let j=0;j<nN;j++) if(Math.hypot(fx-Math.cos(aN(j))*RN,fy-Math.sin(aN(j))*RN)<(dF+dN)/2+G) return false; } return true; };
  let n=0; while(!ok(RF)&&n++<2000) RF+=1;
  return {dN,dF,RN,RF,aN,aF,rN:RN+dN/2+8,rF:RF+dF/2+8,E:RF+dF/2+8};
}
function rsMapHTML(){ const D=rsMapData(); if(!D) return ""; const {c,cp,k,near,far}=D; const B=rsMapBox(); const desk=rsDesk();
  const kinds=[...new Set(far.map(x=>x.k))];
  const node=(x,cls,i)=>`<button type="button" class="rs-mav ${cls} ${x.k==="q"?"dash":""}" data-act="rsmapsel" data-i="${i}" aria-label="${esc(x.o.name)}">${rsAv(x.o)}<span class="rs-mnm">${esc(x.o.name)}</span></button>`;
  const lv=[1,2,4].map(n=>`<b data-zc="${n}" role="button">${n}×</b>`).join("");
  const ctl=desk?`<div class="rs-zc" data-zc-box><button type="button" class="rs-zb" data-zc="fit" aria-label="${tt("Ajustar à tela")}" title="${tt("Ajustar à tela")}">${rsI("fit")}</button><button type="button" class="rs-zb" data-zc="in" aria-label="${tt("Ampliar")}">+</button><button type="button" class="rs-zb" data-zc="out" aria-label="${tt("Reduzir")}">−</button><div class="rs-seg v">${lv}</div></div>`
    :`<div class="rs-seg rs-segtop">${lv}</div>`;
  return `<div class="rs-mapov" data-mp="bg"></div><div class="modal rs-mapm" role="dialog" aria-modal="true" aria-label="${tt("Mapa de vizinhança")}" style="left:${B.l}px;top:${B.t}px;width:${B.w}px;height:${B.h}px">
    <div class="mhead"><div><h2>${tt("Mapa de vizinhança")}</h2><span class="small muted">${esc(c.name)} · ${esc((curTank()||{}).name||"")}</span></div><button class="btn" data-mp="x" aria-label="${tt("Fechar mapa")}">✕</button></div>
    <div class="mbody"><div class="rs-mtip" id="rsMtip"></div>
      <div class="rs-vp" id="rsVp"><div class="rs-r2"></div><div class="rs-r1"></div><span class="rs-rl ok">${tt("perto")}</span><span class="rs-rl bad">${k==="coral"?tt("longe"):tt("atenção")}</span>
        <span class="rs-mav ctr" aria-label="${esc(c.name)}">${rsAv(c)}<span class="rs-mnm">${esc(c.name)}</span></span>
        ${near.map((x,i)=>node(x,"ok",i)).join("")}${far.map((x,i)=>node(x,"bad",near.length+i)).join("")}
        ${ctl}<div class="rs-mini" id="rsMini"><i class="rs-mini-c"></i><i class="rs-mini-v"></i></div></div>
      <div class="rs-leg"><span class="ok">● ${k==="coral"?tt("Pode ficar perto"):tt("Convive bem")} (${cp.near.length})</span>${kinds.map(x=>`<span class="bad">${x==="q"?"◌":"●"} ${RS_K[x]}</span>`).join("")}</div>
      ${cp.near.length>near.length||cp.far.length>far.length?`<p class="small muted" style="text-align:center">${tt("Mostrando {a} de {b}. A lista completa está no resumo.",{a:near.length+far.length,b:cp.near.length+cp.far.length})}</p>`:""}</div></div>`; }
function openRsMap(){ S.rsMap=true; S.rsSel=null; S.rsZ=1; S.rsPan={x:0,y:0}; renderRsMap(); }
function rsMapMetrics(){ const vp=$("#rsVp"); const D=rsMapData(); if(!vp||!D) return null; const vw=vp.clientWidth, vh=vp.clientHeight;
  const L1=rsMapLayout(D,1,vw,vh); const k=Math.min(1.5,(Math.min(vw,vh)/2-8)/L1.E); return {vp,D,vw,vh,k}; }
function rsMapClamp(M,z){ const L=rsMapLayout(M.D,z,M.vw,M.vh), h=L.E*M.k, lx=Math.max(0,h-M.vw/2+40), ly=Math.max(0,h-M.vh/2+40), p=S.rsPan;
  p.x=Math.max(-lx,Math.min(lx,p.x)); p.y=Math.max(-ly,Math.min(ly,p.y)); }
function rsMapPaint(){ const M=rsMapMetrics(); if(!M) return; const {vp,D,vw,vh,k}=M, z=S.rsZ, L=rsMapLayout(D,z,vw,vh); rsMapClamp(M,z);
  const cx=vw/2+S.rsPan.x, cy=vh/2+S.rsPan.y, near=D.near, far=D.far;
  const put=(el,x,y,d)=>{ const s=d*k; el.style.cssText=`left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px;--mw:${Math.max(s,84)}px`; el.classList.toggle("nm",s>=RS_NAME_MIN); };
  const r2=vp.querySelector(".rs-r2"), r1=vp.querySelector(".rs-r1");
  r2.style.cssText=`left:${cx-L.rF*k}px;top:${cy-L.rF*k}px;width:${2*L.rF*k}px;height:${2*L.rF*k}px`;
  r1.style.cssText=`left:${cx-L.rN*k}px;top:${cy-L.rN*k}px;width:${2*L.rN*k}px;height:${2*L.rN*k}px`;
  vp.querySelector(".rs-rl.ok").style.cssText=`left:${cx}px;top:${cy-L.rN*k-9}px`; vp.querySelector(".rs-rl.bad").style.cssText=`left:${cx}px;top:${cy+L.rF*k-9}px`;
  put(vp.querySelector(".rs-mav.ctr"),cx,cy,L.dN);
  vp.querySelectorAll(".rs-mav[data-i]").forEach(b=>{ const i=+b.dataset.i, bad=i>=near.length, j=bad?i-near.length:i, R=bad?L.RF:L.RN, a=bad?L.aF(j):L.aN(j);
    put(b,cx+Math.cos(a)*R*k,cy+Math.sin(a)*R*k,bad?L.dF:L.dN); b.classList.toggle("sel",S.rsSel===i); });
  const sel=S.rsSel!=null?(S.rsSel<near.length?near[S.rsSel]:far[S.rsSel-near.length]):null, tip=$("#rsMtip");
  tip.innerHTML=sel?`<b>${esc(sel.o.name)}</b><span>${sel.near?(D.k==="coral"?tt("Pode ficar perto"):tt("Convive bem")):RS_K[sel.k]}${sel.cm?` · ≥ ${sel.cm} cm`:""} · ${esc(sel.why)}</span>`
    :`<span class="muted">${z>1?tt("Arraste para mover o mapa"):(rsDesk()?tt("Use + e − ou a roda do mouse para ampliar"):tt("Pinça com dois dedos para ampliar"))}</span>`;
  const lv=z<1.5?"1":z<3?"2":"4"; vp.querySelectorAll(".rs-seg b").forEach(b=>b.classList.toggle("on",b.dataset.zc===lv));
  const dis=(s,v)=>{ const b=vp.querySelector(`[data-zc="${s}"]`); if(b) b.classList.toggle("off",v); }; dis("in",z>=RS_ZMAX-.01); dis("out",z<=1.01); dis("fit",z<=1.01&&!S.rsPan.x&&!S.rsPan.y);
  const mini=$("#rsMini"); mini.style.display=z>1.01?"block":"none"; if(z>1.01){ const f=26/(L.E*k), v=mini.querySelector(".rs-mini-v");
    v.style.cssText=`width:${vw*f}px;height:${vh*f}px;left:${38-vw*f/2-S.rsPan.x*f}px;top:${38-vh*f/2-S.rsPan.y*f}px`; } }
function rsMapZoomTo(z2,fx,fy){ const M=rsMapMetrics(); if(!M) return; z2=Math.max(1,Math.min(RS_ZMAX,z2)); const E1=rsMapLayout(M.D,S.rsZ,M.vw,M.vh).E, E2=rsMapLayout(M.D,z2,M.vw,M.vh).E, r=E2/E1;
  S.rsPan.x=fx-(fx-S.rsPan.x)*r; S.rsPan.y=fy-(fy-S.rsPan.y)*r; S.rsZ=z2; rsMapPaint(); }
function rsMapTween(z2){ const z0=S.rsZ, t0=performance.now(); const step=t=>{ if(!S.rsMap) return; const p=Math.min(1,(t-t0)/160), e=1-Math.pow(1-p,3); rsMapZoomTo(z0+(z2-z0)*e,0,0); if(p<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function rsMapFit(){ const z0=S.rsZ, p0={...S.rsPan}, t0=performance.now(); const step=t=>{ if(!S.rsMap) return; const p=Math.min(1,(t-t0)/180), e=1-Math.pow(1-p,3); S.rsZ=z0+(1-z0)*e; S.rsPan={x:p0.x*(1-e),y:p0.y*(1-e)}; rsMapPaint(); if(p<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function rsMapWire(host){ const vp=$("#rsVp"), P=new Map(); let g=null, noClick=false;
  const rel=e=>{ const r=vp.getBoundingClientRect(); return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}; };
  const begin=()=>{ const ps=[...P.values()]; if(ps.length===1) g={t:"d",x:ps[0].x,y:ps[0].y,p:{...S.rsPan},moved:false};
    else if(ps.length>=2){ const a=ps[0],b=ps[1]; g={t:"p",d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:S.rsZ,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,p:{...S.rsPan},E:rsMapLayout(rsMapData(),S.rsZ,vp.clientWidth,vp.clientHeight).E,moved:true}; } else g=null; };
  vp.addEventListener("pointerdown",e=>{ if(e.target.closest("[data-zc]")||e.target.closest("[data-zc-box]")) return; P.set(e.pointerId,{...rel(e)}); begin(); });
  vp.addEventListener("pointermove",e=>{ if(!P.has(e.pointerId)||!g) return; P.set(e.pointerId,rel(e)); const ps=[...P.values()];
    if(g.t==="d"){ const dx=ps[0].x-g.x, dy=ps[0].y-g.y; if(!g.moved&&Math.hypot(dx,dy)>6){ g.moved=true; try{ vp.setPointerCapture(e.pointerId); }catch(_){} }
      if(g.moved&&S.rsZ>1.01){ S.rsPan={x:g.p.x+dx,y:g.p.y+dy}; rsMapPaint(); } }
    else if(g.t==="p"&&ps.length>=2){ const a=ps[0],b=ps[1], d=Math.hypot(a.x-b.x,a.y-b.y), mx=(a.x+b.x)/2, my=(a.y+b.y)/2, z2=Math.max(1,Math.min(RS_ZMAX,g.z*d/g.d));
      const M=rsMapMetrics(); const r=rsMapLayout(M.D,z2,M.vw,M.vh).E/g.E; S.rsPan={x:mx-(g.mx-g.p.x)*r,y:my-(g.my-g.p.y)*r}; S.rsZ=z2; rsMapPaint(); } });
  const up=e=>{ if(!P.has(e.pointerId)) return; if(g&&g.moved){ noClick=true; setTimeout(()=>{ noClick=false; },60); } P.delete(e.pointerId); begin(); };
  vp.addEventListener("pointerup",up); vp.addEventListener("pointercancel",up);
  vp.addEventListener("wheel",e=>{ e.preventDefault(); const f=rel(e); rsMapZoomTo(S.rsZ*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),f.x,f.y); },{passive:false});
  vp.addEventListener("click",e=>{ const z=e.target.closest("[data-zc]"); if(z){ e.stopPropagation(); const a=z.dataset.zc; if(z.classList.contains("off")) return;
      if(a==="fit") rsMapFit(); else if(a==="in") rsMapTween(Math.min(RS_ZMAX,S.rsZ*1.5)); else if(a==="out") rsMapTween(Math.max(1,S.rsZ/1.5)); else if(a==="1") rsMapFit(); else rsMapTween(+a); return; }
    const b=e.target.closest('[data-act="rsmapsel"]'); if(b){ e.stopPropagation(); if(noClick) return; S.rsSel=+b.dataset.i; rsMapPaint(); } }); }
function renderRsMap(){ const host=$("#cropper"); if(!S.rsMap){ return; } host.innerHTML=rsMapHTML();
  host.querySelector('[data-mp="x"]').addEventListener("click",e=>{ e.stopPropagation(); closeRsMap(); });
  host.querySelector('[data-mp="bg"]').addEventListener("click",e=>{ if(e.target===e.currentTarget) closeRsMap(); });
  rsMapWire(host); rsMapPaint(); }
window.addEventListener("resize",()=>{ if(S.rsMap) renderRsMap(); });
function closeRsMap(){ orClose(); if(!S.rsMap) return; S.rsMap=false; S.rsSel=null; $("#cropper").innerHTML=""; }
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&S.rsMap){ e.stopImmediatePropagation(); closeRsMap(); } },true);
function gallerySorted(c){ return (c.gallery||[]).slice().sort((a,b)=>a.d<b.d?1:-1); }
function growthSVG(h){
  if(!h||h.length<2) return `<div class="nodata">${tt("O gráfico de crescimento aparece a partir da segunda contagem de pólipos.")}</div>`;
  const W=520,H=150,L=34,R=14,T=12,B=24; const xs=h.map(a=>Date.parse(a.d)); const x0=Math.min(...xs), x1=Math.max(...xs)||x0+1;
  const ys=h.map(a=>a.polyps); const y1=Math.max(...ys)*1.15+1, y0=0;
  const sx=x=>L+(x-x0)/((x1-x0)||1)*(W-L-R), sy=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
  let g=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--line)"/>`;
  const mx=Math.max(...ys); g+=`<line x1="${L}" x2="${W-R}" y1="${sy(mx).toFixed(1)}" y2="${sy(mx).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${L-6}" y="${(sy(mx)+3).toFixed(1)}" text-anchor="end">${mx}</text><text x="${L-6}" y="${H-B+3}" text-anchor="end">0</text>`;
  const pth=h.map((a,i)=>(i?"L":"M")+sx(xs[i]).toFixed(1)+" "+sy(a.polyps).toFixed(1)).join(" ");
  g+=`<path d="${pth} L${sx(xs[xs.length-1]).toFixed(1)} ${H-B} L${sx(xs[0]).toFixed(1)} ${H-B} Z" fill="var(--band)"/><path d="${pth}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
  h.forEach((a,i)=>{ const last=i===h.length-1; g+=`<circle cx="${sx(xs[i]).toFixed(1)}" cy="${sy(a.polyps).toFixed(1)}" r="${last?4.5:2.6}" fill="${last?"var(--accent)":"var(--surface)"}" stroke="var(--accent)" stroke-width="1.6"><title>${tt("{d}: {p} pólipos, {f} mudas",{d:fmtDate(a.d),p:a.polyps,f:a.frags})}</title></circle>`; });
  g+=`<text x="${L}" y="${H-6}">${fmtDate(h[0].d,true)}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${fmtDate(h[h.length-1].d,true)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tt("Pólipos ao longo do tempo")}" style="width:100%;height:auto"><style>text{fill:var(--muted);font:10px var(--mono)}</style>${g}</svg>`;
}
function carMain(c,gal){
  const slides=photosFor(c,S.light);
  let main;
  if(slides.length<1) main=tapPh(photoBox(c,S.light),`data-act="phadd" aria-label="${tt("Enviar foto")}"`);
  else {
    const meta=id=>gal.find(g=>g.id===id)||{};
    const slideHTML=(id,i,cl)=>{ const m=meta(id); return `<div class="slide${cl?" clone":""}"${cl?' aria-hidden="true"':""}><div class="ph"><img data-pid="${esc(id)}" src="${esc(imgURL(id))}" alt="${tt("Foto {i} de {n}",{i:i+1,n:slides.length})}" ${i>1&&!cl?'loading="lazy"':""}>${tagRow(m.d?`<span class="tag">${i===0&&!m.ref?tt("Capa")+" · ":""}${fmtDate(m.d)}${m.frag?" · "+esc((fragById(m.frag)||{}).label||tt("muda")):""}</span>`:(i===0&&!m.ref?`<span class="tag">${tt("Capa")}</span>`:""),m.ref?REF_TAG:"")}</div></div>`; };
    const last=slides.length-1, loop=slides.length>1;
    main=`<div class="carwrap"><div class="car" id="car">${loop?slideHTML(slides[last],last,true):""}${slides.map((id,i)=>slideHTML(id,i,false)).join("")}${loop?slideHTML(slides[0],0,true):""}</div>
      ${slides.length>1?`<button class="carnav prev" type="button" data-act="carprev" aria-label="${tt("Foto anterior")}">‹</button><button class="carnav next" type="button" data-act="carnext" aria-label="${tt("Próxima foto")}">›</button>`:""}</div>
      ${slides.length>1?`<div class="dots" id="cardots">${slides.map((_,i)=>`<span class="${i===0?"on":""}"></span>`).join("")}</div>`:""}`;
  }
  return main; }
function photoCol(c,gal,main){ return `
          ${main}
          <div class="toolbar">${lightSeg()}</div>
          <div class="toolbar edit">
            <button class="btn sm" data-act="cover">${tt("Nova foto")}</button>
            <button class="btn sm ghost" data-act="webtoggle" aria-expanded="${!!S.webOpen}">${tt("Buscar na internet")}</button>
          </div>
          ${S.webOpen?`<div class="edit">${webPanel(c)}</div>`:""}
          <span class="small muted">${tt("Você recorta em 4:3 e escolhe se é luz azul, luz branca ou da internet. As fotos antigas ficam no histórico abaixo.")}</span>
          ${gal.length?`<div><h3 style="margin-bottom:6px">${tt("Histórico de fotos")}</h3><div class="gallery">${gal.map(gp=>`<div class="gthumb"><button class="gpick" data-act="gpick" data-id="${esc(gp.id)}" aria-label="${tt("Ver foto de {d}",{d:fmtDate(gp.d)})}"><img data-pid="${esc(gp.id)}" ${thumbSrc(gp.id)} alt="" loading="lazy"><span>${gp.ref?tt("Internet"):gp.light==="blue"?tt("Az"):tt("Br")} ${fmtDate(gp.d,true)}</span></button><button class="gdel edit" type="button" data-act="gdel" data-id="${esc(gp.id)}" aria-label="${tt("Apagar esta foto")}"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M6 2h4l.6 1H14v1.6H2V3h3.4zM3.4 5.6h9.2l-.7 8.2a1.3 1.3 0 0 1-1.3 1.2H5.4a1.3 1.3 0 0 1-1.3-1.2z" fill="currentColor"/></svg></button></div>`).join("")}</div></div>`:""}
`; }
function modalCoral(){
  const c=S.draft; const t=totals(c); const gal=gallerySorted(c); const K=catOf(c); const PK=hasPolyps(c); const showFrags=K.frags||(c.frags||[]).length>0;
  const main=carMain(c,gal);
  const frags=(c.frags||[]).map((f,i)=>`
    <div class="card frag st-${esc(f.status)}">
      ${tapPh(photoBox(c,S.light,"",f),`data-act="fragpick" data-frag="${esc(f.id)}" aria-label="${tt("Escolher a foto de {nome}",{nome:esc(f.label||"")})}"`)}
      <div class="fbody">
        <div class="row"><input class="lbl" data-ff="label" data-frag="${esc(f.id)}" value="${esc(f.label||(Ucap(K,1)+" "+(i+1)))}" aria-label="${tt("Nome da muda")}">
          ${PK?`<span class="stepper"><button class="edit" data-act="pol" data-frag="${esc(f.id)}" data-d="-1" aria-label="${tt("Menos um pólipo")}">−</button><label class="polw"><input class="num polin" data-ff="polyps" data-frag="${esc(f.id)}" type="number" inputmode="numeric" min="0" step="1" value="${+f.polyps||0}" aria-label="${tt("Pólipos/bocas de {nome}",{nome:esc(f.label||"")})}"><span>${tt("pól.")}</span></label><button class="edit" data-act="pol" data-frag="${esc(f.id)}" data-d="1" aria-label="${tt("Mais um pólipo")}">+</button></span>`:""}</div>
        <div class="row">
          <select data-ff="status" data-frag="${esc(f.id)}" aria-label="${tt("Status da muda")}">${Object.entries(STATUS).filter(([k])=>k!=="disponivel").sort((a,b)=>abc(a[1],b[1])).map(([k,l])=>`<option value="${k}" ${(f.status==="disponivel"?"crescendo":f.status)===k?"selected":""}>${l}</option>`).join("")}</select>
          <input class="price num" data-ff="price" data-frag="${esc(f.id)}" inputmode="decimal" placeholder="${tt("$ pago")}" value="${f.price!=null?esc(String(f.price).replace(".",",")):""}" aria-label="${tt("Valor pago ($)")}">
          <button class="btn sm ghost edit" data-act="fragphoto" data-frag="${esc(f.id)}">${tt("Foto")}</button>
          <button class="btn sm ghost danger edit" data-act="delfrag" data-frag="${esc(f.id)}">${S.confirm["f"+f.id]?tt("Confirmar"):tt("Remover")}</button>
        </div>
        <span class="small muted">${(f.history&&f.history.length)?ttn(f.history.length,"{n} contagem · desde {d}","{n} contagens · desde {d}",{d:fmtDate(f.history[0].d)}):""}${f.photoDate?" · "+tt("foto de {d}",{d:fmtDate(f.photoDate)}):""}</span>${fragTrace(c,f)}
      </div>
    </div>`).join("");
  return `<div class="overlay" data-act="bgclose"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(c.name)}">
    <div class="mhead"><div><h2>${esc(c.name||(S.isNew?tt("Novo habitante"):tt("Sem nome")))}</h2><span class="small muted num">${S.isNew?tt("Ainda não adicionado")+" · ":""}${showFrags?`${K.unit?ttn(t.frags,"{n} clone ativo","{n} clones ativos"):ttn(t.frags,"{n} muda ativa","{n} mudas ativas")}${PK?" · "+ttn(t.polyps,"{n} pólipo","{n} pólipos"):""}${t.avail?" · "+tt("{n} à venda",{n:t.avail}):""}`:esc(K.l)}</span></div>
      <button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody">
      <div class="cols">
        <div class="photo">
          ${photoCol(c,gal,main)}
        </div>
        <div style="display:grid;gap:18px">
          <div class="form">
            <div class="field wide"><label for="cf-name">${tt("Nome")}</label><input id="cf-name" data-cf="name" value="${esc(c.name)}" autocomplete="off" placeholder="${tt("Digite 3 letras para buscar")}"><div class="suggs" id="cf-sugg" hidden></div></div>
            <div class="field"><label for="cf-cat">${tt("Categoria")}</label><select id="cf-cat" data-cf="cat">${CATS.slice().sort((a,b)=>abc(a.l,b.l)).map(k=>`<option value="${k.k}" ${K===k?"selected":""}>${k.l}</option>`).join("")}</select></div>
            ${K.groups.length>1?`<div class="field"><label for="cf-group">${tt("Grupo")}</label><select id="cf-group" data-cf="group">${groupsSorted(K).map(g=>`<option value="${g}" ${c.group===g?"selected":""}>${GROUP_LABEL[g]}</option>`).join("")}</select></div>`:""}
            ${speciesField("cf","data-cf",c.group,c.species||"",S.spOther)}
            ${K.qty?`<div class="field"><label for="cf-qty">${tt("Quantidade")}</label><span class="stepper"><button type="button" class="edit" data-act="qty" data-d="-1" aria-label="${tt("Menos uma unidade")}">−</button><label class="polw"><input id="cf-qty" class="num polin" data-cf="qty" type="number" inputmode="numeric" min="1" step="1" value="${qtyOf(c)}"><span>${tt("un.")}</span></label><button type="button" class="edit" data-act="qty" data-d="1" aria-label="${tt("Mais uma unidade")}">+</button></span></div>`:""}
            
            ${originField(c,S.orOther)}
            ${K.frags?"":`<div class="field"><label for="cf-paid">${K.qty?tt("Valor pago por unidade ($)"):tt("Valor pago ($)")}</label><input id="cf-paid" data-cf="paid" inputmode="decimal" placeholder="${tt("Ex.: 180")}" value="${esc(c.paid||"")}"></div>`}
            <div class="field"><label for="cf-added">${tt("Entrada no aquário")}</label><input id="cf-added" type="date" data-cf="addedAt" value="${esc(c.addedAt||"")}"></div>
            <div class="field"><label for="cf-quar">${tt("Quarentena")}</label><select id="cf-quar" data-cf="quarantine">${Object.entries(QUAR).sort((a,b)=>(a[0]?1:0)-(b[0]?1:0)||abc(a[1],b[1])).map(([k,l])=>`<option value="${k}" ${(c.quarantine||"")===k?"selected":""}>${l}</option>`).join("")}</select></div>
            ${K.dip?`<div class="field"><label for="cf-dip">${tt("Último dip")}</label><input id="cf-dip" type="date" data-cf="dippedAt" value="${esc(c.dippedAt||"")}"></div>`:""}
            <div class="field wide"><label for="cf-notes">${tt("Notas")}</label><textarea id="cf-notes" data-cf="notes" placeholder="${tt("Comportamento, PAR, pragas observadas, vizinhos…")}">${esc(c.notes||"")}</textarea></div>
          </div>
          ${showFrags?`<div class="sec">
            <div class="sechead"><h3>${Ucap(K,2)}</h3><button class="btn sm edit" data-act="addfrag">${K.unit?tt("Adicionar clone"):tt("Adicionar muda")}</button></div>
            <div class="frags">${frags||`<div class="card empty-state small">${K.unit?tt("Nenhum clone."):tt("Nenhuma muda.")}</div>`}</div>
          </div>`:""}
          ${PK?`<div class="sec"><h3>${tt("Crescimento (pólipos/bocas nas mudas ativas)")}</h3><div class="card" style="padding:10px 12px">${growthSVG(c.history)}</div></div>`:""}
          ${S.isNew?"":moveBox(c)}
          ${S.isNew?"":mergeBox(c)}
          ${S.isNew?"":`<div class="toolbar edit" style="justify-content:space-between"><button class="btn sm ghost" data-act="coralLog">${tt("Histórico de alterações")}</button><button class="btn sm ghost danger" data-act="removecoral">${tt("Remover do aquário")}</button></div>`}
        </div>
      </div>
    </div>${saveBar()}</div></div>`;
}
/* mover (v1.71): habitante → Wishlist deste aquário ou outro aquário; item da Wishlist → este aquário ou outro, já como habitante */
function moveBox(c){ const W=!!c.wish; const cur=curTank(); const sorted=S.tanks.slice().sort((a,b)=>abc(a.name,b.name));
  const opts=W?sorted.map(t=>[t.id,t.id===S.tank?tt("{t} (este aquário)",{t:t.name}):t.name]):[["__wish",cur?tt("Wishlist do {t}",{t:cur.name}):tt("Wishlist")]].concat(sorted.filter(t=>t.id!==S.tank).map(t=>[t.id,t.name]));
  if(!opts.length) return "";
  const to=S.moveTo==="__wish"?{id:"__wish",name:tt("Wishlist")}:S.tanks.find(t=>t.id===S.moveTo); const nm=esc(c.name||(W?tt("Este animal"):tt("Este habitante"))), fr=catOf(c).frags, tb=to?`<b>${esc(to.name)}</b>`:"";
  const msg=!to?"":W?(fr?tt("{n} sai da Wishlist e entra em {t} como habitante, com entrada hoje e a primeira muda. Fotos e observações vão junto.",{n:nm,t:tb}):tt("{n} sai da Wishlist e entra em {t} como habitante, com entrada hoje. Fotos e observações vão junto.",{n:nm,t:tb}))
    :to.id==="__wish"?(fr?tt("{n} sai do aquário e volta para a <b>Wishlist</b>. Fotos, mudas, histórico e datas ficam guardados.",{n:nm}):tt("{n} sai do aquário e volta para a <b>Wishlist</b>. Fotos, histórico e datas ficam guardados.",{n:nm}))
    :(fr?tt("{n} vai para {t}, com mudas, fotos e histórico.",{n:nm,t:tb}):tt("{n} vai para {t}, com fotos e histórico.",{n:nm,t:tb}));
  return `<div class="card movebox edit"><div class="field"><label for="cf-move">${W?tt("Mover para o aquário"):tt("Mover para outro aquário ou Wishlist")}</label><select id="cf-move" data-move="1"><option value="">—</option>${opts.map(([v,l])=>`<option value="${esc(v)}" ${S.moveTo===v?"selected":""}>${esc(l)}</option>`).join("")}</select></div>
    ${to?`<span class="small">${msg}</span>
    ${W||to.id==="__wish"?"":`<label class="small chk"><input type="checkbox" id="cf-movetoday" ${S.moveToday?"checked":""}> ${tt("Atualizar a entrada no aquário para hoje")}</label>`}
    <div class="toolbar"><button class="btn primary sm" data-act="domove">${tt("Mover para {t}",{t:esc(to.name)})}</button><button class="btn ghost sm" data-act="cancelmove">${tt("Cancelar")}</button></div>`:""}</div>`; }
function wishToHab(c){ const K=catOf(c); delete c.wish; delete c.priority; const mp=c.maxPrice; delete c.maxPrice; c.addedAt=today(); if(K.dip&&!c.dippedAt) c.dippedAt=today(); c.origin=c.origin||""; newFrags(c); { const v=parseNum(String(mp||"")).v; if(v>0){ if(K.frags&&c.frags&&c.frags[0]) c.frags[0].price=v; else if(!c.paid) c.paid=mp; } } snapHistory(c); return c; }
/* ---------- aglutinar duplicados (v1.52) ---------- */
function genusOf(c){ const s=normTxt(String(c.species||"").replace(/\(.*$/,"")).trim(); if(s&&!/^outr/.test(s)) return s.split(/\s+/)[0]; return normTxt(String(c.name||"")).trim().split(/\s+/)[0]||""; }
function spKey(c){ return normTxt(String(c.species||"").replace(/\(.*$/,"")).trim(); }
function mergeCands(c){ const g=genusOf(c), k=catOf(c).k; if(!g||c.wish) return [];
  const sp=spKey(c);
  return S.corals.filter(x=>x.id!==c.id&&!x.wish&&catOf(x).k===k&&genusOf(x)===g)
    .sort((a,b)=>((spKey(b)===sp)-(spKey(a)===sp))||abc(a.name||"",b.name||"")); }
function ridTime(id){ const n=parseInt(String(id||"").slice(1,-4),36); return isFinite(n)?n:Infinity; }
function olderFirst(a,b){ const x=a.addedAt||"9999", y=b.addedAt||"9999"; return x<y?-1:x>y?1:ridTime(a.id)-ridTime(b.id); }
const TRACE=["addedAt","origin","source","dippedAt"];
function stampTrace(f,o){ for(const k of TRACE) if(f[k]==null&&o[k]) f[k]=o[k]; }
function fragTrace(c,f){ const df=k=>f[k]&&String(f[k]).trim().toLowerCase()!==String(c[k]||"").trim().toLowerCase(); const p=[];
  if(df("addedAt")) p.push(tt("Entrada {d}",{d:fmtDate(f.addedAt)}));
  if(df("origin")||df("source")) p.push([f.origin||c.origin,f.source].filter(Boolean).join(" "));
  if(df("dippedAt")) p.push(tt("Dip {d}",{d:fmtDate(f.dippedAt)}));
  return p.length?`<span class="small muted">${tt("Veio de: {x}",{x:esc(p.join(" · "))})}</span>`:""; }
function mergeBox(c){ if(S.merge) return ""; const n=mergeCands(c).length; if(!n) return "";
  return `<div class="card movebox edit"><div class="field"><label>${tt("Aglutinar duplicados")}</label><span class="small muted">${ttn(n,"{n} outro do mesmo gênero neste aquário. Você vê uma prévia antes de confirmar.","{n} outros do mesmo gênero neste aquário. Você vê uma prévia antes de confirmar.")}</span></div>
    <div class="toolbar"><button class="btn sm" type="button" data-act="mergeopen">${tt("Aglutinar…")}</button></div></div>`; }
function buildMerge(list){ // list[0] = coral de origem (onde a ação foi aberta); os outros entram como mudas novas
  const K=catOf(list[0]); const base=clone(list[0]); delete base.id; const today_=today();
  base.gallery=(base.gallery||[]).slice(); base.cover=Object.assign({},base.cover);
  const coverOf=o=>{ const cv=o.cover||{}; const ph={}; for(const l of ["blue","white"]) if(cv[l]&&(o.gallery||[]).some(g=>g.id===cv[l]&&!g.ref)) ph[l]=cv[l]; return ph; };
  base.frags=(base.frags||[]).map(f=>{ const x=clone(f); stampTrace(x,list[0]); return x; });
  if(base.frags.length===1&&!Object.keys(base.frags[0].photos||{}).length){ const ph=coverOf(list[0]); if(Object.keys(ph).length){ base.frags[0].photos=ph; base.frags[0].photoDate=base.frags[0].photoDate||((base.gallery.find(g=>g.id===Object.values(ph)[0])||{}).d||""); } }
  const gids=new Set(base.gallery.map(g=>g.id));
  const notes=[String(base.notes||"").trim()].filter(Boolean); let qty=qtyOf(list[0]);
  base.merged=(base.merged||[]).slice();
  for(const o of list.slice(1)){
    for(const g of (o.gallery||[])) if(!gids.has(g.id)){ gids.add(g.id); base.gallery.push(clone(g)); }
    for(const l of ["blue","white"]) if(!base.cover[l]&&o.cover&&o.cover[l]) base.cover[l]=o.cover[l];
    const fr=(o.frags||[]).map(f=>clone(f)); const ph=coverOf(o);
    if(fr.length===1&&!Object.keys(fr[0].photos||{}).length&&Object.keys(ph).length){ fr[0].photos=ph; fr[0].photoDate=fr[0].photoDate||(((o.gallery||[]).find(g=>g.id===Object.values(ph)[0])||{}).d||""); }
    for(const f of fr){ stampTrace(f,o); f.label=Ucap(K,1)+" "+(base.frags.length+1); base.frags.push(f); }
    for(const k of ["species","zone","quarantine"]) if(!base[k]&&o[k]) base[k]=o[k];
    const nt=String(o.notes||"").trim(); if(nt&&!notes.includes(nt)) notes.push(nt);
    qty+=qtyOf(o);
    base.merged.push({id:o.id,name:o.name||"",addedAt:o.addedAt||"",at:today_});
  }
  base.notes=notes.join("\n\n"); if(K.qty) base.qty=qty;
  if(K.frags) snapHistory(base); return base; }
function mergeSheet(){ const c0=S.draft; if(!c0) return; if(S.dirty){ toast(tt("Salve ou descarte as alterações antes de aglutinar."),true); return; }
  const me=S.allCorals.find(x=>x.id===c0.id); if(!me) return; const cands=mergeCands(me); if(!cands.length){ toast(tt("Nenhum outro do mesmo gênero neste aquário.")); return; }
  const host=$("#cropper"); const K=catOf(me); const sp=spKey(me); const sel=new Set();
  const close=()=>{ host.innerHTML=""; };
  const thumb=x=>{ const cv=coverFor(x,"blue")||coverFor(x,"white"); return cv?`<img ${thumbSrc(cv.id)} alt="" loading="lazy">`:catIcon(catOf(x).k); };
  const info=x=>{ const g=(x.gallery||[]).length, f=(x.frags||[]).length; return `${tt("Entrada {d}",{d:fmtDate(x.addedAt)})} · ${ttn(g,"{n} foto","{n} fotos")}${K.frags?" · "+(K.unit?ttn(f,"{n} clone","{n} clones"):ttn(f,"{n} muda","{n} mudas")):""}${K.qty?" · "+tt("{n} un.",{n:qtyOf(x)}):""}`; };
  const draw=()=>{ host.innerHTML=`<div class="overlay crop-ov sheet-ov"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Aglutinar duplicados")}">
      <div class="mhead"><h2>${me.name?tt("Aglutinar em {nome}",{nome:esc(me.name)}):tt("Aglutinar neste")}</h2></div><div class="mbody">
      <span class="small muted">${K.frags?(K.unit?tt("Marque os cadastros repetidos. Eles entram neste como clones novos, com as fotos deles."):tt("Marque os cadastros repetidos. Eles entram neste como mudas novas, com as fotos deles.")):tt("Marque os cadastros repetidos. Eles entram neste como um só.")}</span>
      <div class="mglist">${cands.map(x=>`<label class="mgrow"><input type="checkbox" data-mg="${esc(x.id)}" ${sel.has(x.id)?"checked":""}><span class="mgth${(coverFor(x,"blue")||coverFor(x,"white"))?"":" k-"+catOf(x).k}">${thumb(x)}</span><span class="mgtx"><b>${esc(x.name||tt("Sem nome"))}</b><span class="small muted">${spKey(x)===sp?"":esc(x.species||"")+" · "}${info(x)}</span></span></label>`).join("")}</div>
      <div class="toolbar"><button class="btn primary sm" type="button" data-mgo="next" ${sel.size?"":"disabled"}>${sel.size?tt("Ver prévia ({n} em 1)",{n:sel.size+1}):tt("Ver prévia")}</button><button class="btn ghost sm" type="button" data-mgo="no">${tt("Cancelar")}</button></div></div></div></div>`;
    host.querySelectorAll("input[data-mg]").forEach(i=>i.addEventListener("change",e=>{ e.stopPropagation(); if(i.checked) sel.add(i.dataset.mg); else sel.delete(i.dataset.mg); draw(); }));
    host.querySelectorAll("button[data-mgo]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); const a=b.dataset.mgo;
      if(a==="no"){ close(); return; }
      if(a==="next"&&sel.size){ const others=cands.filter(x=>sel.has(x.id)).sort(olderFirst); close();
        S.draft=Object.assign({id:me.id},buildMerge([me,...others])); S.merge={ids:others.map(x=>x.id),names:others.map(x=>x.name||tt("Sem nome"))};
        S.dirty=true; S.confirmClose=false; renderModal(); const ov=$("#modal .overlay"); if(ov){ ov.scrollTop=0; const md=ov.querySelector(":scope>.modal"); if(md) md.scrollTop=0; }
        toast(tt("Prévia: confira e, no fim da ficha, toque em Confirmar ou Desfazer.")); } })); };
  draw(); }
function mergeBar(){ const n=S.merge.ids.length;
  return `<div class="mfoot mgfoot dirty edit" id="savebar"><span class="st">${S.saving?tt("Aglutinando…"):tt("Prévia: {n} em 1. Ação irreversível.",{n:n+1})}</span>
    <button class="btn ghost" data-act="mergeundo" ${S.saving?"disabled":""}>${tt("Desfazer")}</button>
    <button class="btn primary danger-bg" data-act="savecoral" ${S.saving?"disabled":""}>${tt("Confirmar")}</button></div>`; }
function mergeUndo(){ S.merge=null; const fresh=S.draft&&S.allCorals.find(c=>c.id===S.draft.id); if(fresh) S.draft=clone(fresh); S.dirty=false; S.confirmClose=false; renderModal(); toast(tt("Aglutinação desfeita. Nada foi alterado.")); }
async function mergeCommit(){ const m=S.merge; if(!m||!S.draft||S.saving) return; const id=S.draft.id; const c=clone(S.draft); delete c.id; c.updatedAt=new Date().toISOString();
  S.saving=true; updateSaveBar();
  try{ await S.db.doc("corals/"+id).set(c); }
  catch(e){ S.saving=false; updateSaveBar(); toast(errMsg(e)+" "+tt("Nada foi apagado."),true); return; }
  let fail=0; for(const x of m.ids){ try{ await S.db.doc("corals/"+x).delete(); }catch(_){ fail++; } }
  S.merge=null; S.saving=false; S.dirty=false; S.confirmClose=false; renderModal(); render();
  toast(fail?ttn(fail,"Aglutinado, mas {n} cadastro não foi apagado. Apague manualmente.","Aglutinado, mas {n} cadastros não foram apagados. Apague manualmente."):tt("{n} cadastros aglutinados",{n:m.ids.length+1}),!!fail); }
function modalWish(){
  const c=S.draft; const K=catOf(c); const gal=gallerySorted(c);
  return `<div class="overlay" data-act="bgclose"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(c.name||tt("Wishlist"))}">
    <div class="mhead"><div><h2>${esc(c.name||(S.isNew?tt("Novo na Wishlist"):tt("Sem nome")))}</h2><span class="small muted">${S.isNew?tt("Ainda não adicionado")+" · ":""}${tt("Wishlist")} · ${esc(K.l)}</span></div>
      <button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <div class="mbody"><div class="cols">
      <div class="photo">
${photoCol(c,gal,carMain(c,gal))}
      </div>
      <div style="display:grid;gap:18px;align-content:start">
      <div class="form">
        <div class="field wide"><label for="cf-name">${tt("Nome")}</label><input id="cf-name" data-cf="name" value="${esc(c.name)}" autocomplete="off" placeholder="${tt("Digite 3 letras para buscar")}"><div class="suggs" id="cf-sugg" hidden></div></div>
        <div class="field"><label for="cf-cat">${tt("Categoria")}</label><select id="cf-cat" data-cf="cat">${CATS.slice().sort((a,b)=>abc(a.l,b.l)).map(k=>`<option value="${k.k}" ${K===k?"selected":""}>${k.l}</option>`).join("")}</select></div>
        ${K.groups.length>1?`<div class="field"><label for="cf-group">${tt("Grupo")}</label><select id="cf-group" data-cf="group">${groupsSorted(K).map(g=>`<option value="${g}" ${c.group===g?"selected":""}>${GROUP_LABEL[g]}</option>`).join("")}</select></div>`:""}
        ${speciesField("cf","data-cf",c.group,c.species||"",S.spOther)}
        <div class="field"><label for="cf-prio">${tt("Prioridade")}</label><select id="cf-prio" data-cf="priority">${Object.entries(PRIO).map(([k,l])=>`<option value="${k}" ${(c.priority||"media")===k?"selected":""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label for="cf-max">${tt("Valor previsto ($)")}</label><input id="cf-max" data-cf="maxPrice" inputmode="decimal" placeholder="${tt("Ex.: 150")}" value="${esc(c.maxPrice||"")}"></div>
        
        <div class="field wide"><label for="cf-notes">${tt("Observações")}</label><textarea id="cf-notes" data-cf="notes" placeholder="${tt("Onde encontrar, cor desejada, cuidados…")}">${esc(c.notes||"")}</textarea></div>
      </div>
      ${S.isNew?"":moveBox(c)}
      ${S.isNew?"":`<div class="toolbar edit" style="justify-content:space-between"><button class="btn primary" data-act="comprei">${tt("Comprei")}</button><button class="btn sm ghost danger" data-act="delcoral">${S.confirm.coral?tt("Toque de novo para tirar da Wishlist"):tt("Tirar da Wishlist")}</button></div>
      <span class="small muted">${tt("\"Comprei\" leva para a ficha de habitante com a entrada de hoje. Nada muda até você salvar.")}</span>`}
      </div>
    </div></div>${saveBar()}</div></div>`;
}
/* ---------- remover do aquário (v1.71): data.gone={reason:morreu|vendido|doado, at:AAAA-MM-DD}; dados e fotos ficam ---------- */
const GONE={morreu:tt("Morreu"),vendido:tt("Vendido"),doado:tt("Doado")}, GONE_CLS={morreu:"bad",vendido:"ok",doado:"acc"};
function goneSheet(){ const c0=S.draft; if(!c0||!c0.id||S.saving) return; const host=$("#cropper"); const id=c0.id, nm=c0.name||tt("este habitante"); let why="", d=today(), hard=false, busy=false, ht=null;
  const close=()=>{ clearTimeout(ht); host.innerHTML=""; };
  const draw=()=>{ host.innerHTML=`<div class="overlay crop-ov sheet-ov" data-gn="bg"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Remover do aquário")}">
    <div class="mhead"><h2>${tt("Remover do aquário")}</h2></div>
    <div class="mbody"><p style="margin:0">${tt("Por que {nome} saiu do aquário?",{nome:`<b>${esc(nm)}</b>`})}</p>
      <div class="gn-opts" role="radiogroup" aria-label="${tt("Motivo")}">${Object.keys(GONE).map(k=>`<button type="button" class="gn-o gn-${k}" role="radio" aria-checked="${why===k}" data-gn="w" data-w="${k}">${GONE[k]}</button>`).join("")}</div>
      <div class="field"><label for="gn-d">${tt("Data")}</label><input id="gn-d" type="date" value="${esc(d)}" max="${today()}"></div>
      ${S.dirty?`<p class="small" style="margin:0;color:var(--warn)">${tt("As alterações não salvas da ficha serão descartadas.")}</p>`:""}
      <p class="small muted" style="margin:0">${tt("Os dados e as fotos ficam guardados no menu ☰ › Ex-habitantes.")}</p>
      <div class="toolbar"><button class="btn primary danger-bg" type="button" data-gn="go" ${why&&!busy?"":"disabled"}>${busy?tt("Removendo…"):tt("Remover")}</button><button class="btn ghost" type="button" data-gn="no">${tt("Cancelar")}</button></div>
      <div class="gn-hard"><button type="button" class="btn sm ghost danger" data-gn="hard">${hard?tt("Toque de novo para apagar tudo, sem volta"):tt("Cadastro errado? Apagar definitivamente")}</button></div>
    </div></div></div>`;
    const di=host.querySelector("#gn-d"); di.addEventListener("change",()=>{ d=di.value||today(); });
    host.querySelector('[data-gn="bg"]').addEventListener("click",async e=>{ e.stopPropagation(); const a=e.target.closest("[data-gn]"); if(!a||busy) return; const k=a.dataset.gn;
      if(k==="bg"){ if(e.target===a) close(); return; }
      if(k==="no"){ close(); return; }
      if(k==="w"){ why=a.dataset.w; draw(); return; }
      if(k==="hard"){ if(!hard){ hard=true; draw(); ht=setTimeout(()=>{ hard=false; if(host.innerHTML) draw(); },4000); return; }
        busy=true; draw(); try{ await S.db.doc("corals/"+id).delete(); close(); S.dirty=false; closeModalNow(); render(); toast(tt("{nome} apagado definitivamente",{nome:nm})); }catch(err){ busy=false; draw(); toast(errMsg(err),true); } return; }
      if(k==="go"&&why){ const fresh=S.allCorals.find(x=>x.id===id); if(!fresh){ close(); return; }
        busy=true; draw(); const c=clone(fresh); delete c.id; c.gone={reason:why,at:d||today()}; c.updatedAt=new Date().toISOString();
        try{ await S.db.doc("corals/"+id).set(c); close(); await discardCoral(); closeModalNow(); render(); toast(tt("{nome} removido do aquário · {m}",{nome:nm,m:GONE[why]})); }
        catch(err){ busy=false; draw(); toast(errMsg(err),true); } } }); };
  draw(); }
function goneCounts(){ const n={morreu:0,vendido:0,doado:0}; (S.gone||[]).forEach(c=>{ if(n[c.gone.reason]!=null) n[c.gone.reason]++; }); return n; }
function exCard(){ const n=goneCounts(), t=(S.gone||[]).length;
  const txt=t?[ttn(n.morreu,"{n} morreu","{n} morreram"),ttn(n.vendido,"{n} vendido","{n} vendidos"),ttn(n.doado,"{n} doado","{n} doados")].join(" · "):tt("Ninguém saiu do aquário ainda")+".";
  return `<div class="card"><h3>${tt("Ex-habitantes")}</h3><div class="row"><a class="btn" href="#ex">${tt("Ver lista")}${t?` (${t})`:""}</a></div><span class="small muted">${txt}</span></div>`; }
function vEx(){ const n=goneCounts(), all=(S.gone||[]).slice().sort((a,b)=>String(b.gone.at||"").localeCompare(String(a.gone.at||""))||tCmp(a.name||"",b.name||""));
  const f=GONE[S.exF]?S.exF:""; const list=f?all.filter(c=>c.gone.reason===f):all; const multi=S.tanks.length>1;
  const fb=(k,l,c)=>`<button data-act="exf" data-f="${k}" aria-pressed="${f===k}">${l} <span class="n">${c}</span></button>`;
  const rows=list.map(c=>{ const K=catOf(c), G=c.gone, tk=multi?S.tanks.find(t=>t.id===tankOf("corals",c.id)):null;
    const sub=[c.species?esc(c.species.replace(/ \(.*\)$/,"")):esc(GROUP_SHORT[c.group]||K.l), tk&&esc(tk.name)].filter(Boolean).join(" · ");
    return `<a class="card exr" href="#h/${esc(c.id)}" data-act="open" data-id="${esc(c.id)}">${rsAv(c,44)}<span class="exi"><b>${esc(c.name||tt("Sem nome"))}</b><span class="small muted">${sub}</span></span><span class="exs"><span class="chip ${GONE_CLS[G.reason]||"neutral"}">${esc(GONE[G.reason]||tt("Removido"))}</span><span class="small muted num">${G.at?fmtDate(G.at,true):""}</span></span></a>`; }).join("");
  return `<section class="sec">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Ex-habitantes")}</h2></div>
    <div class="filters" role="group" aria-label="${tt("Motivo")}">${fb("",tt("Todos"),all.length)}${fb("morreu",GONE.morreu,n.morreu)}${fb("vendido",GONE.vendido,n.vendido)}${fb("doado",GONE.doado,n.doado)}</div>
    <div class="exl">${rows||`<div class="card empty-state small">${all.length?tt("Nenhum com esse motivo."):tt("Ninguém saiu do aquário ainda. Para tirar um habitante, abra a ficha dele e toque em Remover do aquário.")}</div>`}</div>
  </section>`; }
/* v1.74: com mais de um aquário, Voltar ao aquário pergunta o destino (pré-marca o de origem) */
function pickBackTank(c0,cur){ return new Promise(res=>{ const host=$("#cropper"); let sel=S.tanks.some(t=>t.id===cur)?cur:"";
  const done=v=>{ host.innerHTML=""; res(v); };
  const draw=()=>{ host.innerHTML=`<div class="overlay crop-ov sheet-ov" data-bt="bg"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Voltar para qual aquário?")}">
    <div class="mhead"><h2>${tt("Voltar para qual aquário?")}</h2></div>
    <div class="mbody"><p style="margin:0">${tt("Escolha onde {nome} vai ficar.",{nome:`<b>${esc(c0.name||tt("o habitante"))}</b>`})}</p>
      <div class="bt-list" role="radiogroup" aria-label="${tt("Aquário")}">${S.tanks.map(t=>`<button type="button" class="bt-o" role="radio" aria-checked="${sel===t.id}" data-bt="t" data-id="${esc(t.id)}">${tankThumb(t)}<span class="bt-n">${esc(t.name||tt("Aquário"))}</span>${t.id===cur?`<span class="small muted">${tt("onde estava")}</span>`:""}</button>`).join("")}</div>
      <div class="toolbar"><button class="btn primary" type="button" data-bt="go" ${sel?"":"disabled"}>${tt("Voltar ao aquário")}</button><button class="btn ghost" type="button" data-bt="no">${tt("Cancelar")}</button></div></div></div></div>`;
    host.querySelector('[data-bt="bg"]').addEventListener("click",e=>{ e.stopPropagation(); const a=e.target.closest("[data-bt]"); if(!a) return; const k=a.dataset.bt;
      if(k==="bg"){ if(e.target===a) done(null); return; } if(k==="no"){ done(null); return; }
      if(k==="t"){ sel=a.dataset.id; draw(); return; } if(k==="go"&&sel) done(sel); }); };
  draw(); }); }
function exBox(c){ const G=c.gone;
  return `<div class="card exbox"><b>${G.at?tt("{m} em {d}",{m:esc(GONE[G.reason]||tt("Removido")),d:fmtDate(G.at)}):esc(GONE[G.reason]||tt("Removido"))}</b><span class="small muted">${tt("Não está mais no aquário. Os dados e as fotos continuam guardados.")}</span>
    <div class="toolbar"><button class="btn" data-act="exback" ${S.saving?"disabled":""}>${tt("Voltar ao aquário")}</button><button class="btn sm ghost danger" data-act="exdel">${S.confirm.exdel?tt("Toque de novo para apagar, sem volta"):tt("Apagar definitivamente")}</button></div></div>`; }
function armConfirm(key){ if(S.confirm[key]) return true; S.confirm[key]=true; setTimeout(()=>{ if(S.confirm[key]){ S.confirm[key]=false; if(S.modalKind) renderModal(); } },4000); return false; }

async function pickFile(){ return new Promise(res=>{ const i=document.createElement("input"); i.type="file"; i.accept="image/*"; i.style.display="none"; document.body.appendChild(i);
  i.addEventListener("change",()=>{ res(i.files&&i.files[0]||null); i.remove(); }); i.click(); }); }
async function loadImage(file){
  const url=URL.createObjectURL(file); const img=new Image();
  try{ await new Promise((r,j)=>{ img.onload=r; img.onerror=()=>j(new Error("img")); img.src=url; }); }
  finally{ setTimeout(()=>URL.revokeObjectURL(url),1000); }
  const w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,2400/Math.max(w,h));
  const cv=document.createElement("canvas"); cv.width=Math.round(w*k); cv.height=Math.round(h*k);
  const c=cv.getContext("2d"); c.imageSmoothingQuality="high"; c.drawImage(img,0,0,cv.width,cv.height); return cv;
}
function scaled(src,n){ const o=document.createElement("canvas"); o.width=o.height=n; const c=o.getContext("2d"); c.imageSmoothingQuality="high"; c.drawImage(src,0,0,n,n); return o; }
function compactDataURL(cv){
  for(const [n,q] of [[800,0.8],[800,0.68],[640,0.68],[520,0.6]]){ const d=scaled(cv,Math.min(n,cv.width)).toDataURL("image/jpeg",q); if(d.length<230000) return d; }
  return null;
}
/* v1.187: r = largura/altura do recorte. v1.199: 4:3 em tudo (habitantes, Wishlist e foto do aquário) */
function openCropper(src,r){ r=r>0?r:4/3; return new Promise(resolve=>{
  const host=$("#cropper"); let img=src;
  host.innerHTML=`<div class="overlay crop-ov"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Recortar foto")}">
    <div class="mhead"><h2>${tt("Recortar foto")}</h2><button class="btn" id="cr-cancel" type="button">${tt("Cancelar")}</button></div>
    <div class="mbody">
      <div class="cropbox" style="aspect-ratio:${r===1?"1/1":r.toFixed(4)+"/1"}"><canvas id="cr-cv" aria-label="${r===1?tt("Área de recorte quadrada"):tt("Área de recorte horizontal, proporção 4:3")}"></canvas></div>
      <div class="toolbar"><label for="cr-zoom" class="small muted">${tt("Zoom")}</label><input id="cr-zoom" type="range" min="1" max="5" step="0.01" value="1" style="flex:1;min-width:120px">
        <button class="btn sm" id="cr-rot" type="button">${tt("Girar 90°")}</button></div>
      <span class="small muted">${tt("Arraste a foto para posicionar. Dê zoom com dois dedos ou com o controle.")}</span>
      <div class="toolbar" style="justify-content:flex-end"><button class="btn primary" id="cr-ok" type="button">${tt("Usar esta foto")}</button></div>
    </div></div></div>`;
  const cv=$("#cr-cv"), ctx=cv.getContext("2d"), box=cv.parentElement, zin=$("#cr-zoom");
  const dpr=Math.min(2,window.devicePixelRatio||1); let V=0, VH=0, base=1, z=1, ox=0, oy=0;
  const sz=()=>{ V=box.clientWidth||320; VH=V/r; cv.width=Math.round(V*dpr); cv.height=Math.round(VH*dpr); cv.style.width=V+"px"; cv.style.height=VH+"px"; base=Math.max(V/img.width,VH/img.height); };
  const clamp=()=>{ const s=base*z; ox=Math.min(0,Math.max(V-img.width*s,ox)); oy=Math.min(0,Math.max(VH-img.height*s,oy)); };
  const center=()=>{ const s=base*z; ox=(V-img.width*s)/2; oy=(VH-img.height*s)/2; };
  const draw=()=>{ clamp(); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.fillStyle="#000"; ctx.fillRect(0,0,V,VH); ctx.imageSmoothingQuality="high";
    const s=base*z; ctx.drawImage(img,ox,oy,img.width*s,img.height*s);
    ctx.strokeStyle="rgba(255,255,255,.35)"; ctx.lineWidth=1; ctx.beginPath();
    for(let i=1;i<3;i++){ ctx.moveTo(V*i/3,0); ctx.lineTo(V*i/3,VH); ctx.moveTo(0,VH*i/3); ctx.lineTo(V,VH*i/3); } ctx.stroke(); };
  const zoomAt=(nz,px,py)=>{ nz=Math.min(5,Math.max(1,nz)); const s0=base*z, s1=base*nz; ox=px-(px-ox)*s1/s0; oy=py-(py-oy)*s1/s0; z=nz; zin.value=z; draw(); };
  sz(); center(); draw();
  const pts=new Map(); let pinch=null;
  const pos=e=>{ const r=cv.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; };
  cv.addEventListener("pointerdown",e=>{ try{cv.setPointerCapture(e.pointerId);}catch(_){} pts.set(e.pointerId,pos(e)); pinch=null; });
  cv.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; const prev=pts.get(e.pointerId), cur=pos(e); pts.set(e.pointerId,cur);
    if(pts.size===1){ ox+=cur.x-prev.x; oy+=cur.y-prev.y; draw(); return; }
    const [a,b]=[...pts.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y)||1, mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
    if(pinch){ ox+=mx-pinch.mx; oy+=my-pinch.my; zoomAt(z*d/pinch.d,mx,my); } pinch={d,mx,my}; });
  const up=e=>{ pts.delete(e.pointerId); pinch=null; }; cv.addEventListener("pointerup",up); cv.addEventListener("pointercancel",up);
  cv.addEventListener("wheel",e=>{ e.preventDefault(); const p=pos(e); zoomAt(z*Math.exp(-e.deltaY*0.0015),p.x,p.y); },{passive:false});
  zin.addEventListener("input",()=>zoomAt(+zin.value,V/2,VH/2));
  $("#cr-rot").addEventListener("click",()=>{ const rc=document.createElement("canvas"); rc.width=img.height; rc.height=img.width; const c=rc.getContext("2d"); c.translate(rc.width,0); c.rotate(Math.PI/2); c.drawImage(img,0,0); img=rc; base=Math.max(V/img.width,VH/img.height); z=1; zin.value=1; center(); draw(); });
  const onResize=()=>{ const s=base*z, fx=(V/2-ox)/s, fy=(VH/2-oy)/s; sz(); const s2=base*z; ox=V/2-fx*s2; oy=VH/2-fy*s2; draw(); };
  window.addEventListener("resize",onResize);
  const finish=v=>{ window.removeEventListener("resize",onResize); host.innerHTML=""; resolve(v); };
  $("#cr-cancel").addEventListener("click",()=>finish(null));
  $("#cr-ok").addEventListener("click",()=>{ const s=base*z; const OUT=Math.max(r===1?600:800,Math.min(r===1?1200:1600,Math.round(V/s))); const k=OUT/V;
    const o=document.createElement("canvas"); o.width=OUT; o.height=Math.round(OUT/r); const c=o.getContext("2d"); c.imageSmoothingQuality="high";
    c.drawImage(img,ox*k,oy*k,img.width*s*k,img.height*s*k); finish(o); });
}); }
async function uploadPhoto(r){
  if(!S.sb||!S.session){ toast(tt("Entre na sua conta para enviar fotos."),true); return null; }
  const f=await pickFile(); if(!f) return null;
  let src; try{ src=await loadImage(f); }catch(e){ toast(tt("Formato de imagem não suportado. Use JPG ou PNG."),true); return null; }
  const cv=await openCropper(src,r); if(!cv) return null;
  return uploadCanvas(cv);
}
function addCover(l,id){ A._addcover(l,id); }
function addFragPhoto(l,fid,id){ A._addfrag(l,fid,id); }
/* v1.174: toda foto nova, do aparelho ou de link, pergunta: luz azul, luz branca ou da internet */
function askLight(){ return new Promise(res=>{ const host=$("#cropper");
  host.innerHTML=`<div class="overlay crop-ov sheet-ov"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Tipo da foto")}">
    <div class="mhead"><h2>${tt("Tipo da foto")}</h2></div>
    <div class="mbody"><p>${tt("Essa foto foi tirada sob luz azul ou branca, ou é uma foto da internet?")}</p>
      <div class="toolbar"><button class="btn" type="button" data-l="blue"><span class="dot blue"></span>${tt("Azul")}</button><button class="btn" type="button" data-l="white"><span class="dot white"></span>${tt("Branca")}</button><button class="btn" type="button" data-l="ref"><span class="dot ref"></span>${tt("Da internet")}</button><button class="btn ghost" type="button" data-l="">${tt("Cancelar")}</button></div></div></div></div>`;
  host.querySelectorAll("button[data-l]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); host.innerHTML=""; res(b.dataset.l||null); }));
}); }
/* grava a foto já enviada conforme a escolha: luz azul/branca vira foto real (da muda, se pedida para uma), referência vai para a galeria do habitante */
function placePhoto(l,id,fid,srcUrl){ if(!S.draft) return;
  if(l==="ref"){ addRefPhoto(id,srcUrl||""); if(fid) toast(tt("Foto da internet adicionada ao habitante. A muda continua sem foto real. Toque em Salvar alterações.")); return; }
  const ex=srcUrl?{src:srcUrl}:null;
  if(fid) A._addfrag(l,fid,id,ex); else A._addcover(l,id,ex);
}
function pickFragPhoto(f){ return new Promise(res=>{ const host=$("#cropper"); let conf=null;
  const done=v=>{ host.innerHTML=""; res(v); };
  const draw=()=>{ const gal=gallerySorted(S.draft).filter(g=>!g.ref); if(!gal.length){ done(null); return; } const fr=S.draft.frags||[];
  const users=id=>fr.filter(x=>Object.values(x.photos||{}).includes(id)).map(x=>x.label||"").filter(Boolean);
  const cur=Object.values(f.photos||{});
  host.innerHTML=`<div class="overlay crop-ov sheet-ov"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Foto da muda")}">
    <div class="mhead"><h2>${tt("Foto de {nome}",{nome:esc(f.label||tt("muda"))})}</h2><button class="btn" type="button" data-pk="">${tt("Fechar")}</button></div>
    <div class="mbody"><span class="small muted">${tt("Toque na foto que mostra {nome}. A lixeira apaga a foto do habitante.",{nome:esc(f.label||tt("esta muda"))})}</span>
      <div class="pkgrid">${gal.map(g=>{ const u=users(g.id); return `<div class="pkit"><button type="button" data-pk="${esc(g.id)}" class="${cur.includes(g.id)?"on":""}" aria-label="${g.light==="blue"?tt("Foto de {d}, luz azul",{d:fmtDate(g.d)}):tt("Foto de {d}, luz branca",{d:fmtDate(g.d)})}"><img data-pid="${esc(g.id)}" ${thumbSrc(g.id)} alt="" loading="lazy"><span class="pl"><span class="dot ${g.light}"></span> ${fmtDate(g.d,true)}${u.length?"<br>"+esc(u.join(", ")):""}</span></button><button type="button" class="pkdel ${conf===g.id?"conf":""}" data-del="${esc(g.id)}" aria-label="${tt("Apagar esta foto")}">${conf===g.id?tt("Apagar?"):`<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M6 2h4l.6 1H14v1.6H2V3h3.4zM3.4 5.6h9.2l-.7 8.2a1.3 1.3 0 0 1-1.3 1.2H5.4a1.3 1.3 0 0 1-1.3-1.2z" fill="currentColor"/></svg>`}</button></div>`; }).join("")}</div>
      <div class="toolbar"><button class="btn sm" type="button" data-pk="new">${tt("Enviar nova foto")}</button>${cur.length?`<button class="btn sm ghost" type="button" data-pk="none">${tt("Tirar a foto desta muda")}</button>`:""}</div></div></div></div>`;
  host.querySelectorAll("button[data-pk]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); done(b.dataset.pk||null); }));
  host.querySelectorAll("button[data-del]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); const id=b.dataset.del;
    if(conf!==id){ conf=id; draw(); return; } conf=null; A.gdel({dataset:{id}}); draw(); })); };
  draw();
}); }
/* v1.170: habitante sem foto pergunta antes de onde vem a foto: do aparelho ou link da internet */
function photoSrcAsk(go){
  if(!S.sb||!S.session){ toast(tt("Entre na sua conta para enviar fotos."),true); return; }
  askSheet(tt("Adicionar foto"),`<p class="small muted" style="margin:0">${tt("Envie uma foto do celular ou do computador, ou use o link de uma imagem da internet. Depois do recorte você escolhe: luz azul, luz branca ou da internet.")}</p>`,
    `<button class="btn" type="button" data-ask="dev">${tt("Foto do aparelho")}</button><button class="btn" type="button" data-ask="web">${tt("Link da internet")}</button><button class="btn ghost" type="button" data-ask="no">${tt("Cancelar")}</button>`, k=>go(k));
}
function photoGo(k,fid){ if(k==="dev") photoDevFlow(fid); else if(k==="web") photoWebFlow(fid); }
function photoAskFlow(fid){ if(!S.draft) return; photoSrcAsk(k=>photoGo(k,fid)); }
async function photoDevFlow(fid){
  if(!S.draft) return;
  if(!S.sb||!S.session){ toast(tt("Entre na sua conta para enviar fotos."),true); return; }
  const f=await pickFile(); if(!f) return;
  let src; try{ src=await loadImage(f); }catch(e){ toast(tt("Formato de imagem não suportado. Use JPG ou PNG."),true); return; }
  const cv=await openCropper(src); if(!cv) return;
  const l=await askLight(); if(!l) return;
  const id=await uploadCanvas(cv); if(!id||!S.draft) return;
  placePhoto(l,id,fid,"");
}
/* link da internet: mesmo download do "Buscar na internet" (fetch-image), depois recorte, luz e envio; entra como referência */
function photoWebAsk(c){ return new Promise(res=>{ const host=$("#cropper"); let blob=null, srcUrl="", seq=0, prevURL="", t=null, closed=false;
  const q=((c&&c.name)||"")+" "+((c&&catOf(c).web)||""); const g="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(q.trim());
  host.innerHTML=`<div class="overlay crop-ov sheet-ov" data-pw="bg"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Foto da internet")}">
    <div class="mhead"><h2>${tt("Foto da internet")}</h2><button class="btn" type="button" data-pw="no">${tt("Cancelar")}</button></div>
    <div class="mbody">
      <ol class="small muted" style="margin:0;padding-left:18px;display:grid;gap:2px"><li>${tt("Abra o Google Imagens (já pesquisando o nome).")}</li><li>${tt("Toque e segure a foto escolhida → <b>Copiar endereço da imagem</b> ou <b>Copiar imagem</b>.")}</li><li>${tt("Volte aqui e cole abaixo.")}</li></ol>
      <a class="btn" href="${esc(g)}" target="_blank" rel="noopener">${tt("Abrir Google Imagens: “{q}”",{q:esc(q.trim())})}</a>
      <div class="field"><label for="pw-url">${tt("Link da imagem (ou toque e segure no campo para colar)")}</label>
        <input id="pw-url" type="url" inputmode="url" placeholder="https://…" autocomplete="off"></div>
      <div class="small muted" id="pw-st" role="status">${tt("Cole o link: a imagem é baixada sozinha.")}</div>
      <img id="pw-prev" alt="" style="display:none;max-width:120px;max-height:120px;border-radius:10px">
      <div class="toolbar"><button class="btn primary" type="button" data-pw="ok" disabled>${tt("Continuar")}</button></div>
      <span class="small muted">${tt("Depois do recorte você escolhe se é luz azul, luz branca ou <b>da internet</b>.")}</span>
    </div></div></div>`;
  const inp=host.querySelector("#pw-url"), st=host.querySelector("#pw-st"), im=host.querySelector("#pw-prev"), ok=host.querySelector('[data-pw="ok"]');
  const say=(m,err)=>{ st.textContent=m; st.style.color=err?"var(--bad)":""; };
  const setBlob=(b,u)=>{ blob=b; srcUrl=u||""; try{ if(prevURL) URL.revokeObjectURL(prevURL); prevURL=b?URL.createObjectURL(b):""; }catch(_){ prevURL=""; } im.style.display=prevURL?"block":"none"; if(prevURL) im.src=prevURL; ok.disabled=!b; };
  const done=v=>{ if(closed) return; closed=true; clearTimeout(t); seq++; document.removeEventListener("keydown",onKey,true); host.innerHTML=""; try{ if(prevURL) URL.revokeObjectURL(prevURL); }catch(_){} res(v); };
  const onKey=e=>{ if(e.key==="Escape"){ e.stopImmediatePropagation(); done(null); } else if(e.key==="Enter"&&e.target===inp&&blob){ e.preventDefault(); done({blob,src:srcUrl}); } };
  document.addEventListener("keydown",onKey,true);
  const load=async url=>{ const my=++seq; setBlob(null);
    if(!/^https?:\/\/\S+$/i.test(url)){ say(url?tt("Esse não parece um link (precisa começar com http)."):tt("Cole o link: a imagem é baixada sozinha."),!!url); return; }
    say(tt("Baixando imagem…"));
    try{ const b=await fetchRemote(url); if(my!==seq) return; setBlob(b,url); say(tt("Imagem pronta. Toque em Continuar para recortar.")); }
    catch(err){ if(my!==seq) return; say((err.message||tt("Não consegui baixar a imagem."))+" "+tt("Se não der, toque e segure a foto no Google, escolha Copiar imagem e cole no campo."),true); } };
  inp.addEventListener("input",()=>{ clearTimeout(t); t=setTimeout(()=>load(inp.value.trim()),500); });
  inp.addEventListener("paste",e=>{ const items=[...((e.clipboardData&&e.clipboardData.items)||[])]; const it=items.find(i=>i.type&&i.type.startsWith("image/"));
    if(it){ e.preventDefault(); clearTimeout(t); seq++; setBlob(it.getAsFile(),""); say(tt("Imagem pronta. Toque em Continuar para recortar.")); } });
  host.querySelector('[data-pw="bg"]').addEventListener("click",e=>{ e.stopPropagation(); const a=e.target.closest("[data-pw]"); if(!a) return; const k=a.dataset.pw;
    if(k==="bg"&&e.target!==a) return; if(k==="ok"){ if(blob) done({blob,src:srcUrl}); return; } done(null); });
  setTimeout(()=>{ try{ inp.focus({preventScroll:true}); }catch(_){} },50);
}); }
async function photoWebFlow(fid){
  const c=S.draft; if(!c) return;
  const r=await photoWebAsk(c); if(!r||!S.draft) return;
  let src; try{ src=await loadImage(r.blob); }catch(e){ toast(tt("Formato de imagem não suportado."),true); return; }
  const cv=await openCropper(src); if(!cv) return;
  const l=await askLight(); if(!l) return;
  const id=await uploadCanvas(cv); if(!id||!S.draft) return;
  placePhoto(l,id,fid,r.src||"");
}
async function uploadCanvas(cv){
  toast(tt("Enviando foto…"));
  const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",0.86));
  const uid=S.session&&S.session.user&&S.session.user.id; if(!uid){ toast(tt("Entre na sua conta para enviar fotos."),true); return null; }
  const path=(S.tank&&tankShared(S.tank)?tankOwner(S.tank):uid)+"/p/"+today()+"-"+rid("")+".jpg"; /* convidado: foto vai para a pasta do dono do aquário */
  const {error}=await S.sb.storage.from("photos").upload(path,blob,{contentType:"image/jpeg",cacheControl:"31536000",upsert:false});
  if(error){ toast(errMsg(error),true); return null; }
  await uploadThumb(cv,path);
  if(window.tyUso) tyUso.ev("adicionou_foto");
  return path;
}
/* v1.224: miniatura da foto (THUMB_PX no lado maior). Se falhar, a lista usa a foto inteira; o envio da foto não depende disto. */
async function uploadThumb(cv,path){
  try{ const k=Math.min(1,THUMB_PX/Math.max(cv.width,cv.height)); const t=document.createElement("canvas"); t.width=Math.max(1,Math.round(cv.width*k)); t.height=Math.max(1,Math.round(cv.height*k));
    const c=t.getContext("2d"); c.imageSmoothingQuality="high"; c.drawImage(cv,0,0,t.width,t.height);
    const b=await new Promise(r=>t.toBlob(r,"image/jpeg",0.74)); if(!b) return;
    await S.sb.storage.from("photos").upload(thumbOf(path),b,{contentType:"image/jpeg",cacheControl:"31536000",upsert:false}); }catch(_){ }
}
async function fetchRemote(url){
  const {data:{session}}=await S.sb.auth.getSession(); if(!session) throw new Error(tt("Entre na sua conta."));
  const r=await fetch(SB_URL+"/functions/v1/fetch-image",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+session.access_token},body:JSON.stringify({url})});
  if(!r.ok){ let e={}; try{ e=await r.json(); }catch(_){}
    const m={invalid_url:tt("Esse link não é válido."),blocked_url:tt("Esse endereço não é permitido."),not_an_image:tt("O link não aponta para uma imagem. No Google, use \"Copiar endereço da imagem\"."),too_large:tt("Imagem grande demais (máx. 10 MB)."),fetch_failed:tt("O site da imagem recusou o download. Tente outra foto."),not_owner:tt("Só a conta dona do mudário pode importar.")}[e.error];
    throw new Error(m||tt("Não consegui baixar a imagem."));
  }
  return await r.blob();
}
async function importBlob(blob,srcUrl){
  let src; try{ src=await loadImage(blob); }catch(e){ toast(tt("Formato de imagem não suportado."),true); return; }
  const cv=await openCropper(src); if(!cv) return;
  const l=await askLight(); if(!l) return;
  const id=await uploadCanvas(cv); if(!id) return;
  if(S.modalKind==="newcoral"&&S.nc){ S.webBlob=null;S.webUrl=""; S.webOpen=false; ncPlace(l,id,srcUrl||""); return; }
  if(!S.draft) return;
  S.webBlob=null;S.webUrl=""; S.webOpen=false; placePhoto(l,id,null,srcUrl||"");
}
/* cadastro novo: luz azul/branca ocupa a vaga daquela luz; referência fica só na galeria */
function ncPlace(l,id,srcUrl){ if(!S.nc) return; S.nc.uploads.push(id);
  if(l==="ref"){ S.nc.gallery.push({id,d:today(),ref:true,src:srcUrl||""}); renderModal(); toast(tt("Foto da internet adicionada.")); return; }
  S.nc.cover[l]=id; S.nc.gallery.push(Object.assign({id,light:l,d:today()},srcUrl?{src:srcUrl}:{})); renderModal(); }
/* v1.171: foto de referência entra só na galeria do habitante, sem luz e sem virar capa de uma luz */
function addRefPhoto(id,srcUrl){ const c=S.draft; if(!c) return; (S.newUploads=S.newUploads||[]).push(id); c.gallery=c.gallery||[]; c.gallery.push({id,d:today(),ref:true,src:srcUrl||""}); S.galleryPick=null; S.carTo=id; renderModal(); saveCoral(0); toast(tt("Foto da internet adicionada. Toque em Salvar alterações.")); }
function webPanel(c){
  const q=(c.name||"")+" "+catOf(c).web;
  const g="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(q);
  return `<div class="card webp">
    <h3>${tt("Buscar foto na internet")}</h3>
    <ol class="small muted steps"><li>${tt("Abra o Google Imagens (já pesquisando o nome).")}</li><li>${tt("Toque e segure a foto escolhida → <b>Copiar endereço da imagem</b> ou <b>Copiar imagem</b>.")}</li><li>${tt("Volte aqui e cole abaixo.")}</li></ol>
    <a class="btn" href="${esc(g)}" target="_blank" rel="noopener">${tt("Abrir Google Imagens: “{q}”",{q:esc(q)})}</a>
    <div class="field"><label for="web-url">${tt("Link da imagem (ou toque e segure no campo para colar)")}</label>
      <input id="web-url" type="url" inputmode="url" placeholder="https://…" autocomplete="off" value="${esc(S.webUrl||"")}"></div>
    <div class="small muted" id="web-status" role="status">${S.webBlob?tt("Imagem pronta. Toque em Usar esta foto."):tt("Cole o link: a imagem é baixada sozinha.")}</div><img id="web-prev" alt="" style="display:${S.webBlob?"block":"none"};max-width:120px;max-height:120px;border-radius:10px;margin:4px 0" ${S.webBlob?`src="${S.webPrev||""}"`:""}>
    <div class="row"><button class="btn sm" data-act="webimport">${tt("Usar esta foto")}</button></div>
    <span class="small muted">${tt("Depois do recorte você escolhe se é luz azul, luz branca ou <b>da internet</b>.")}</span>
  </div>`;
}
function webSt(msg,err){ const st=document.getElementById("web-status"); if(st){ st.textContent=msg; st.style.color=err?"var(--bad)":""; } }
function webPrev(blob){ try{ if(S.webPrev) URL.revokeObjectURL(S.webPrev); S.webPrev=blob?URL.createObjectURL(blob):""; }catch(_){ S.webPrev=""; } const im=document.getElementById("web-prev"); if(im){ if(S.webPrev){ im.src=S.webPrev; im.style.display="block"; } else im.style.display="none"; } }
let webSeq=0;
async function webLoadUrl(url){
  const my=++webSeq; S.webBlob=null;S.webUrl=""; webPrev(null);
  if(!/^https?:\/\/\S+$/i.test(url)){ webSt(url?tt("Esse não parece um link (precisa começar com http)."):tt("Cole o link: a imagem é baixada sozinha."),!!url); return; }
  webSt(tt("Baixando imagem…"));
  try{ const blob=await fetchRemote(url); if(my!==webSeq) return; S.webBlob=blob; S.webSrc=url; webPrev(blob); webSt(tt("Imagem pronta. Toque em Usar esta foto.")); }
  catch(err){ if(my!==webSeq) return; webSt((err.message||tt("Não consegui baixar a imagem."))+" "+tt("Se não der, toque e segure a foto no Google, escolha Copiar imagem e cole no campo."),true); }
}
document.addEventListener("input", e=>{ if(e.target&&e.target.id==="web-url"){ S.webUrl=e.target.value; clearTimeout(S.webT); S.webT=setTimeout(()=>webLoadUrl(S.webUrl.trim()),500); } });
document.addEventListener("paste", e=>{
  if(!e.target||e.target.id!=="web-url") return;
  const items=[...((e.clipboardData&&e.clipboardData.items)||[])]; const img=items.find(i=>i.type&&i.type.startsWith("image/"));
  if(img){ e.preventDefault(); S.webBlob=img.getAsFile(); S.webSrc=""; webPrev(S.webBlob); webSt(tt("Imagem pronta. Toque em Usar esta foto.")); }
});
document.addEventListener("error", e=>{ const im=e.target; if(im&&im.tagName==="IMG"&&im.dataset.pid) im.classList.add("broken"); }, true);

/* v1.209: guarda o teste na fila (novo sem internet, ou correção de um que ainda não subiu) */
async function queueTest(id,out,pendE){ const it=pendE?Q.get(id):null; const tank=(it&&it.tank)||S.tank; if(!tank){ toast(tt("Selecione um aquário primeiro."),true); return; }
  const rm=it?it.rm:(S.rmLink||null); S.rmLink=null; S.testPre=null;
  try{ await Q.add(id,tank,out,rm); }catch(e){ toast(tt("Não consegui guardar o teste neste aparelho."),true); return; }
  if(!pendE&&window.tyUso) tyUso.ev("teste_na_fila",Q.canSend()?"rede_falhou":"sem_internet");
  closeModalNow(); if(Q.canSend()){ toast(tt("Teste salvo")); Q.flush(); } else toast(tt("Sem internet: teste guardado. Ele sobe quando a conexão voltar.")); }
/* ---------- Biblioteca de animais (v1.179) ----------
   Todas as espécies da base (SPECIES + especies.js) com foto, busca e filtros; ficha para qualquer espécie, mesmo sem animal cadastrado.
   Botões Wishlist e Aquário abrem o formulário de sempre já preenchido: nada é salvo sem o Salvar dele.
   Entradas: menu ☰ (Conta) > Explorar > Biblioteca de animais e o botão Biblioteca no topo de Habitantes e Wishlist (pronto para ir para um menu ☰ depois: libHref()). */
let LIB=null;
const LIB_PAGE=48;
function libHref(){ return "#biblioteca"; }
function libNameOf(label,sci){ const al=(tspName(spKeyNorm(sci))||(label.match(/\((.*)\)/)||[])[1]||"") /* v1.227: nome no idioma ativo */.split(/,\s*/).map(s=>s.trim()).filter(s=>s&&!/^sp\.?$/i.test(s));
  const pick=al.find(s=>s.length>=4)||""; return {name:pick?pick.charAt(0).toUpperCase()+pick.slice(1):sci, al}; }
function libAll(){ if(LIB) return LIB; const idx=spIndex(); const out=[], seen=new Set();
  for(const g of GROUPS){ for(const s of (SPECIES[g]||[])){ const sci=String(s).replace(/\s*\(.*$/,"").trim(); const key=spKeyNorm(sci); if(!key||/^outr/.test(key)||seen.has(key)) continue; seen.add(key);
      const nm=libNameOf(String(s),sci); out.push({key,label:String(s),sci,name:nm.name,al:nm.al,g,K:GROUP_CAT[g],d:idx[key]||null,txt:normTxt(s+" "+(tspName(key)||"")+" "+(GROUP_LABEL[g]||"")+" "+(typeof SP_NEWNAME!=="undefined"&&SP_NEWNAME[key]||[]).join(" "))}); } }
  LIB=out; return out; }
/* animais dele com essa espécie: habitantes de todos os aquários e Wishlist */
function libMine(it){ const k=it.key; const has=[], wish=[];
  for(const c of (S.allCorals||[])){ if(c.gone) continue; const sp=spKeyNorm(String(c.species||"").replace(/\(.*$/,"")); if(sp!==k) continue; (c.wish?wish:has).push(c); }
  return {has,wish}; }
function spRef(key){ const P=window.SP_PH||{}; const r=P[key]; return r?{f:"img/especies/"+key.replace(/[^a-z0-9]+/g,"-")+".jpg",a:r.a,l:r.l,u:r.u,p:r.p||"",e:!!r.e}:null; }
const IC_LIBHEART=`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${FAV_P}"/></svg>`;
const IC_LIBOK='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const IC_BOOK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>';
/* ---------- Parecidos, apelidos e fontes (biblioteca etapa 3) ----------
   Parecidos: todas as espécies da base que se encaixam, por peso; 4 à vista e o resto em "Ver todos" (v1.201). Alto: mesmo gênero e mesmo grupo do app. Médio: porte adulto a até 30% e mesma dieta e posição
   (nos corais, que não têm porte nem dieta na base, posição e luz). Baixo: temperamento e cuidado, só para dizer o que muda.
   Cada parecido ganha uma frase curta do porquê e do que muda. Parecido só de aparência ("mesma cor") fica de fora. */
const PAR_CACHE={};
function parKeyOf(c){ return spKeyNorm(String((c&&c.species)||"").replace(/\(.*$/,"").replace(/\/.*$/,"")).replace(/ (sp|spp)\.?$/,"").trim(); }
function parFoodEq(a,b){ if(!a||!b) return false; let i=0,u=0; for(let j=0;j<Math.max(a.length,b.length);j++){ const x=!!a[j], y=!!b[j]; if(x&&y) i++; if(x||y) u++; } return u>0&&i/u>=.75; }
function parPosEq(a,b){ if(!a||!b) return false; const aa=a.alt||[], bb=b.alt||[]; return aa.some(x=>bb.includes(x))&&(a.base||"")===(b.base||""); }
function parLt(d){ return d&&d.light?(+d.light[0]||0)+(+d.light[1]||0):null; }
function parCmp(src,it){ const da=src.d||{}, db=it.d, ga=src.key.split(" ")[0];
  const gen=ga===it.key.split(" ")[0], grp=!!src.g&&it.g===src.g;
  const size=da.adult>0&&db.adult>0&&Math.abs(db.adult-da.adult)<=.3*da.adult;
  const coral=!da.adult&&!da.food, lt=parLt(da)!=null&&parLt(da)===parLt(db);
  const dp=coral?parPosEq(da.pos,db.pos)&&lt:parFoodEq(da.food,db.food)&&parPosEq(da.pos,db.pos);
  return {gen,grp,size,dp,coral}; }
function parFind(src){ const ck=src.key+"|"+(src.g||""); if(PAR_CACHE[ck]) return PAR_CACHE[ck];
  const da=src.d||{}, ga=src.key.split(" ")[0], out=[];
  libAll().forEach((it,i)=>{ if(it.key===src.key||it.key===ga||it.K!==src.K||!it.d) return; const r=parCmp(src,it), db=it.d;
    if(!r.gen&&!r.grp&&!(r.dp&&(r.size||r.coral))) return;
    let s=(r.gen?100:0)+(r.grp?60:0)+(r.size?25:0)+(r.dp?20:0);
    if(da.care!=null&&db.care!=null) s-=3*Math.abs(da.care-db.care); if(da.temper!=null&&db.temper!=null) s-=2*Math.abs(da.temper-db.temper);
    if(!it.key.includes(" ")) s-=8;
    out.push({it,s,i,r}); });
  out.sort((a,b)=>b.s-a.s||a.i-b.i);
  /* no máximo 2 de cada gênero de fora, e nunca o gênero sozinho junto de uma espécie dele */
  /* v1.201: mostra todos. Os 4 primeiros seguem a regra antiga (no máximo 2 de cada gênero de fora); o resto vem depois, pela ordem de peso */
  const pick=[], rest=[], per={};
  for(const x of out){ const g=x.it.key.split(" ")[0];
    if(pick.concat(rest).some(y=>y.it.key.split(" ")[0]===g&&(!y.it.key.includes(" ")||!x.it.key.includes(" ")))) continue;
    if(pick.length<4&&(g===ga||(per[g]||0)<2)){ per[g]=(per[g]||0)+1; pick.push(x); } else rest.push(x); }
  return PAR_CACHE[ck]=pick.concat(rest).map(x=>({it:x.it,why:parWhy(src,x.it,x.r)})); }
function parWhy(src,it,r){ const da=src.d||{}, db=it.d, fem=!!(it.K&&it.K.fem);
  const ch=[r.gen?tt("Mesmo gênero"):r.grp?tt("Mesmo grupo"):r.coral?tt("Mesma posição e luz"):r.size&&r.dp?tt("Mesmo porte e dieta"):tt("Mesma dieta e posição")];
  if((r.gen||r.grp)&&r.size) ch.push(tt("mesmo porte"));
  if(da.reef===0&&db.reef===2) ch.push(tt("não é reef safe")); else if(da.reef===0&&db.reef===1) ch.push(tt("cautela com corais")); else if(da.reef>0&&db.reef===0) ch.push(tt("reef safe"));
  if(da.care!=null&&db.care!=null){ if(db.care<da.care) ch.push(tt("mais fácil")); else if(db.care>da.care) ch.push(tt("mais difícil")); else if(da.care===2) ch.push(fem?tt("também avançada"):tt("também avançado")); }
  if(!r.size&&da.adult>0&&db.adult>0) ch.push(db.adult>da.adult?tt("cresce até {n} cm",{n:tNum(db.adult)}):tt("fica em {n} cm",{n:tNum(db.adult)}));
  if(da.temper!=null&&db.temper!=null&&db.temper!==da.temper) ch.push(db.temper>da.temper?(fem?tt("mais agressiva"):tt("mais agressivo")):(fem?tt("menos agressiva"):tt("menos agressivo")));
  const la=parLt(da), lb=parLt(db); if(la!=null&&lb!=null&&la!==lb) ch.push(lb>la?tt("pede mais luz"):tt("pede menos luz"));
  const parts=ch.slice(0,3);
  if(parts.length<3&&db.minL&&da.minL&&db.minL!==da.minL) parts.push(`${tNum(db.minL)} L`);
  return parts.join(", "); }
function parSrc(key,g,K,d){ return key&&!/^outr/.test(key)&&d?{key,g,K,d}:null; }
function parBox(src,tank){ if(!src||S.ro) return ""; const L=parFind(src); if(!L.length) return "";
  return `<div class="card par-card"><h3 class="rs-h">${tank?tt("Parecidos para a Wishlist"):tt("Parecidos")}</h3>
    <details class="par-why"><summary>${tt("Por quê?")}</summary><p class="small muted">${tt("Primeiro entram as espécies do mesmo gênero e do mesmo grupo do app; depois as de porte adulto parecido (até 30% de diferença) com a mesma dieta e a mesma posição no aquário. Temperamento e cuidado só dizem o que muda.")}</p></details>
    <div class="par-list">${L.map(x=>parRow(x,tank)).join("")}</div>
    ${L.length>PAR_TOP?`<button type="button" class="btn sm par-more" data-act="parmore" aria-expanded="false" data-n="${L.length}">${tt("Ver todos ({n})",{n:L.length})}</button>`:""}</div>`; }
const PAR_TOP=4;
function parRow(x,tank){ const it=x.it, m=libMine(it), r=spRef(it.key);
  const ph=r?`<img src="${esc(r.f)}" alt="" loading="lazy">`:`<i class="k-${it.K.k}">${catIcon(it.K.k)}</i>`;
  const k=esc(it.key);
  const b=!tank?"":m.wish.length?`<button type="button" class="btn sm lb-w on" data-act="libwish" data-k="${k}" aria-label="${tt("{nome} já está na Wishlist",{nome:esc(it.name)})}">${IC_LIBOK}${tt("Na Wishlist")}</button>`
    :m.has.length?`<span class="small muted par-has">${tt("No aquário")}</span>`:`<button type="button" class="btn sm lb-w" data-act="libwish" data-k="${k}" aria-label="${tt("Adicionar {nome} à Wishlist",{nome:esc(it.name)})}">${IC_LIBHEART}${tt("Wishlist")}</button>`;
  return `<div class="par-it"><button type="button" class="par-open" data-act="libopen" data-k="${k}" aria-label="${tt("Abrir a ficha de {nome}",{nome:esc(it.name)})}: ${esc(x.why)}"><span class="par-ph">${ph}</span><span class="par-tx"><b>${esc(it.name)}</b>${normTxt(it.name)!==normTxt(it.sci)?`<i>${esc(it.sci)}</i>`:""}<span>${esc(x.why)}</span></span></button>${b}</div>`; }
/* nomes que mudaram no WoRMS (v1.203): entram na busca da biblioteca */
const SP_NEWNAME={"australophyllia wilsoni":["Symphyllia wilsoni"],"acropora loripes":["Acropora rosaria"],"acropora millepora":["Acropora prostrata"],"acropora muricata":["Acropora formosa"],"amphiprion biaculeatus":["Premnas biaculeatus"],"azurina cyanea":["Chromis cyanea"],"azurina multilineata":["Chromis multilineata"],"blastomussa merleti":["Blastomussa merletti"],"briareum":["Pachyclavularia"],"caulastraea":["Caulastrea"],"centropyge loriculus":["Centropyge loricula"],"eques lanceolatus":["Equetus lanceolatus"],"fimbriaphyllia":["Euphyllia"],"fimbriaphyllia ancora":["Euphyllia ancora"],"fimbriaphyllia divisa":["Euphyllia divisa"],"fimbriaphyllia paradivisa":["Euphyllia paradivisa"],"fimbriaphyllia sp.":["Euphyllia sp."],"fimbriaphyllia yaeyamaensis":["Euphyllia yaeyamaensis"],"litophyton":["Nephthea"],"lobophyllia":["Symphyllia"],"lysiosquilla":["Lysiosquillina"],"mirolabrichthys evansi":["Pseudanthias evansi"],"mirolabrichthys tuka":["Pseudanthias tuka"],"nemanthias bicolor":["Pseudanthias bicolor"],"nemanthias dispar":["Pseudanthias dispar"],"ostracion cubicum":["Ostracion cubicus"],"phymanthus crucifer":["Epicystis crucifer"],"pictichromis diadema":["Pseudochromis diadema"],"pictichromis paccagnellae":["Pseudochromis paccagnellae"],"pteropterus antennatus":["Pterois antennata"],"pteropterus radiatus":["Pterois radiata"],"radianthus crispa":["Heteractis crispa"],"radianthus doreensis":["Macrodactyla doreensis"],"radianthus magnifica":["Heteractis magnifica"],"radianthus malu":["Heteractis malu"],"sclerophytum asterolobatum":["Sinularia asterolobata"],"sclerophytum flexibile":["Sinularia flexibilis"],"sinularia brassica":["Sinularia dura"],"trachyphyllia":["Wellsophyllia"],"zebrasoma velifer":["Zebrasoma veliferum"],"zoramia leptacanthus":["Zoramia leptacantha"]}
/* Fontes com link: Wikipédia e, só para peixes, FishBase, montados a partir do nome científico; abrem fora do app */
function srcLinks(sci,K,plain){ const nm=String(sci||"").replace(/\s*\/.*$/,"").trim(), k=spKeyNorm(nm), ok=/^[a-z]+( [a-z-]+)?$/.test(k)&&!/ (sp|spp)\.?$/.test(k)&&!/^outr/.test(k);
  const a=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`, ws=nm.split(/\s+/);
  const fb=ok&&K&&K.k==="peixes"?a(ws.length>1?`https://www.fishbase.se/summary/${encodeURIComponent(ws[0])}-${encodeURIComponent(ws[1])}.html`:`https://www.fishbase.se/identification/SpeciesList.php?genus=${encodeURIComponent(ws[0])}`,"FishBase"):"";
  const wk=ok?a(`https://${LANG}.wikipedia.org/w/index.php?search=${encodeURIComponent(nm)}&go=Ir`,tt("Wikipédia")):"";
  /* TY-038 (v1.258): na ficha da espécie as fontes de cada dado ficam no resumo (spStdSrc); aqui ficam só os links para saber mais */
  if(!plain) return fb||wk?`<p class="small muted rs-src">${tt("Saiba mais: {f}.",{f:[fb,wk].filter(Boolean).join(" · ")})} ${tt("Os links abrem fora do app.")}</p>`:"";
  return `<p class="small muted rs-src">${tt("Fontes: {f}.",{f:[fb,wk,tt("consenso do hobby")].filter(Boolean).join(" · ")})}${fb||wk?" "+tt("Os links abrem fora do app."):""}</p>`; }
/* ---------- Origem no mapa (v1.184, biblioteca etapa 2) ----------
   De onde vem cada espécie: regiões marinhas a partir dos registros do OBIS e do GBIF, gravadas em origens.js (carrega só quando uma ficha abre; o sw.js guarda para usar sem internet).
   Mapa-múndi apagado centrado no Indo-Pacífico, oceano aceso em ciano, pontos pulsando devagar (parados com movimento reduzido). */
const OR_SRC="origens.js?v=1";
let OR_LOADING=null;
function orLoad(){ if(window.SPORIG) return Promise.resolve(true); if(OR_LOADING) return OR_LOADING;
  OR_LOADING=new Promise(res=>{ const s=document.createElement("script"); s.src=OR_SRC; s.onload=()=>{ const O=window.SPORIG; if(O&&O.R&&LANG!=="pt") for(const r of Object.values(O.R)){ r[0]=tsp(r[0]); r[4]=tsp(r[4]); } /* v1.227: regiões no idioma ativo */ res(!!O); }; s.onerror=()=>{ OR_LOADING=null; s.remove(); res(false); }; document.head.appendChild(s); });
  return OR_LOADING; }
function orKey(c){ const sp=spKeyNorm(String((c&&c.species)||"").replace(/\(.*$/,"").replace(/\/.*$/,"")).replace(/ (sp|spp)\.?$/,"").trim(); return /^[a-z]+( [a-z-]+)?$/.test(sp)?sp:""; }
/* espécie primeiro; sem ela, o gênero (Zoanthus, Palythoa, Acropora…), que junta as espécies dele */
function orData(c){ const k=orKey(c), O=window.SPORIG; if(!k||!O) return null; let s=O.s[k], gen="";
  if(!s){ const g=k.split(" ")[0]; if(O.s[g]){ s=O.s[g]; gen=g[0].toUpperCase()+g.slice(1); } } if(!s) return null;
  const regs=s[0].split(",").filter(r=>O.R[r]); const pts=s[1].split(" ").map(p=>p.split(",").map(Number));
  const ocs=[...new Set(regs.map(r=>O.R[r][1]))]; return {k,gen,regs,pts,ocs,n:s[2],src:s[3]}; }
const orOcn=s=>s.replace(/^Oceano /,""); /* a chave tem "Oceano" para não confundir com o temperamento "Pacífico"; em português mostra só o nome */
const OR_OCN={ind:orOcn(tt("Oceano Índico")),pac:orOcn(tt("Oceano Pacífico")),atlw:orOcn(tt("Oceano Atlântico")),atle:orOcn(tt("Oceano Atlântico"))};
function orJoin(a){ if(a.length<2) return a.join(""); try{ return new Intl.ListFormat(LOC,{type:"conjunction"}).format(a); }catch(_){ return a.slice(0,-1).join(", ")+" & "+a[a.length-1]; } }
function orOceans(d){ return orJoin(["ind","pac","atlw","atle"].filter(o=>d.ocs.includes(o)).map(o=>OR_OCN[o]).filter((v,i,a)=>a.indexOf(v)===i)); }
function orLine(d){ const O=window.SPORIG, nm=d.regs.map(r=>O.R[r][0]); const shown=nm.slice(0,3), more=nm.length-shown.length;
  return `${orOceans(d)}: ${more>0?ttn(more,"{lista} e mais {n} região","{lista} e mais {n} regiões",{lista:shown.join(", ")}):orJoin(shown)}.`; }
/* caixa enquadrando os pontos, na proporção pedida, sem sair do mapa */
function orBBox(pts,R,pad){ const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); let x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,y0=Math.min(...ys)-pad,y1=Math.max(...ys)+pad;
  let w=x1-x0,h=y1-y0; if(w/h<R){ const nw=h*R; x0-=(nw-w)/2; w=nw; } else { const nh=w/R; y0-=(nh-h)/2; h=nh; }
  if(w>1000){ w=1000; h=w/R; } if(x0<0) x0=0; if(x0+w>1000) x0=1000-w; if(y0<0) y0=0; if(y0+h>520) y0=Math.max(0,520-h);
  return [x0,y0,w,h].map(n=>Math.round(n)); }
let OR_UID=0;
function orSVG(d,mode,vb,dw){ const O=window.SPORIG, u=vb[2]/(dw||280), id="orG"+(++OR_UID), r=(n)=>+(n*u).toFixed(2);
  const glow=d.pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r(mode==="world"?8:15)}" fill="url(#${id})"/>`).join("");
  const dots=d.pts.map((p,i)=>`<circle class="or-pt" cx="${p[0]}" cy="${p[1]}" r="${r(mode==="world"?1.6:2.3)}"/>`+(i%2?"":`<circle class="or-ring" cx="${p[0]}" cy="${p[1]}" r="${r(3)}" stroke-width="${r(.8)}" style="animation-delay:${(i%5)*.45}s"/>`)).join("");
  let extra="", hits="";
  /* v1.198: cada ponto ganha uma área de toque com o nome da região mais próxima (entre as regiões da espécie); o toque mostra o nome */
  if(mode!=="mini"){ const rn=p=>{ let best="",bd=1e9; d.regs.forEach(rg=>{ const R=O.R[rg]; const dd=Math.hypot(p[0]-R[2],p[1]-R[3]); if(dd<bd){ bd=dd; best=R[0]; } }); return best; };
    hits=d.pts.map(p=>{ const n=rn(p); return n?`<circle class="or-hit" cx="${p[0]}" cy="${p[1]}" r="${r(mode==="world"?7:11)}" data-rg="${esc(n)}"><title>${esc(n)}</title></circle>`:""; }).join(""); }
  if(mode==="world"){ const b=orBBox(d.pts,1.25,70);
    extra=Object.entries(O.OC).map(([k,v])=>`<text class="or-oc${d.ocs.includes(k)?" on":""}" x="${v[1]}" y="${v[2]}" font-size="${r(11.5)}" text-anchor="${v[3]}">${v[0]}</text>`).join("")
      +`<rect class="or-box2" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="${r(4)}" stroke-width="${r(1)}"/>`; }
  if(mode==="zoom"){ /* um nome curto por região (até 5): fica do lado de fora do grupo de pontos, dentro do quadro, sem encostar em outro nome */
    const cx=vb[0]+vb[2]/2, cy=vb[1]+vb[3]/2, fs=r(12), H=fs*1.35, L=[];
    d.regs.slice(0,5).forEach(rg=>{ const R=O.R[rg]; let best=null,bd=1e9; d.pts.forEach(p=>{ const dd=Math.hypot(p[0]-R[2],p[1]-R[3]); if(dd<bd){ bd=dd; best=p; } }); if(!best) return;
      const nm=R[4]||R[0], tw=nm.length*fs*.56, right=best[0]>=cx; let x=best[0]+(right?r(16):-r(16)), y=best[1]+(best[1]>=cy?r(14):-r(10));
      x=right?Math.min(x,vb[0]+vb[2]-tw-r(4)):Math.max(x,vb[0]+tw+r(4)); y=Math.min(Math.max(y,vb[1]+H),vb[1]+vb[3]-r(5));
      L.push({p:best,nm,x,y,right,tw}); });
    for(let it=0;it<40;it++){ let moved=false; for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a=L[i],b=L[j];
      const ax0=a.right?a.x:a.x-a.tw, bx0=b.right?b.x:b.x-b.tw; if(ax0<bx0+b.tw&&bx0<ax0+a.tw&&Math.abs(a.y-b.y)<H){ const dy=(H-Math.abs(a.y-b.y))/2+.5; if(a.y<=b.y){ a.y-=dy; b.y+=dy; } else { a.y+=dy; b.y-=dy; } moved=true; } }
      L.forEach(l=>{ l.y=Math.min(Math.max(l.y,vb[1]+H),vb[1]+vb[3]-r(5)); }); if(!moved) break; }
    extra=L.map(l=>`<line class="or-lead" x1="${l.p[0]}" y1="${l.p[1]}" x2="${(l.right?l.x-r(2):l.x+r(2)).toFixed(1)}" y2="${(l.y-fs*.35).toFixed(1)}" stroke-width="${r(.7)}"/><text class="or-pl" x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" font-size="${fs}" stroke-width="${r(2.6)}" text-anchor="${l.right?"start":"end"}">${esc(l.nm)}</text>`).join(""); }
  return `<defs><radialGradient id="${id}"><stop offset="0" class="or-gs" stop-opacity=".5"/><stop offset="1" class="or-gs" stop-opacity="0"/></radialGradient></defs><path class="or-land" d="${O.land}"/><g>${glow}</g>${dots}${extra}${hits}<g class="or-tipg"></g>`; }
/* caixa "De onde vem" da ficha (biblioteca e animal do aquário) */
function orBox(c){ if(!orKey(c)) return "";
  if(!window.SPORIG){ orLoad().then(ok=>{ const el=document.querySelector('#modal [data-orwait]'); if(el) el.outerHTML=ok?orBox(c):""; }); return `<div class="card or-card" data-orwait><h3 class="rs-h">${tt("De onde vem")}</h3>${tyLoader(tt("Carregando o mapa…"),44)}</div>`; }
  const d=orData(c); if(!d) return orKey(c).includes(" ")?`<div class="card or-card"><h3 class="rs-h">${tt("De onde vem")}</h3><p class="small muted">${tt("Ainda sem registros de onde esta espécie vive na natureza.")}</p></div>`:"";
  const vb=orBBox(d.pts,1.6,60);
  return `<div class="card or-card"><div class="or-h"><h3 class="rs-h">${tt("De onde vem")}</h3><button type="button" class="rs-mapbtn" data-act="orabrir" data-sp="${esc(c.species||"")}" data-nm="${esc(c.name||"")}" data-g="${esc(c.group||"")}">${rsI("map")}${tt("Abrir mapa")}</button></div>
    <button type="button" class="or-mini" data-act="orabrir" data-sp="${esc(c.species||"")}" data-nm="${esc(c.name||"")}" data-g="${esc(c.group||"")}" aria-label="${tt("Abrir o mapa de origem")}"><svg viewBox="${vb.join(" ")}" role="img" aria-label="${tt("Mapa com as regiões onde vive")}">${orSVG(d,"mini",vb)}</svg></button>
    <p class="small or-line">${esc(orLine(d))}</p>${d.gen?`<p class="small muted">${tt("Mapa do gênero {g}, juntando as espécies dele.",{g:esc(d.gen)})}</p>`:""}</div>`; }
const OR_ORIG=[tt("Os do comércio vêm de criação em cativeiro"),tt("Vêm de criação e da natureza"),tt("Quase todos vêm da natureza")];
/* infográfico em tela cheia */
function orOpen(sp,name,g){ const c={species:sp,name,group:g}; const d=orData(c); if(!d) return; orClose();
  const O=window.SPORIG, info=spInfo(c), leg=legOf(c), oi=info&&info.lvl==="sp"&&info.d.origin!=null?OR_ORIG[info.d.origin]:"";
  const dw=Math.min(window.innerWidth-24,736)-26, zb=orBBox(d.pts,dw>500?2.2:1.25,70*(dw>500?1:.8)), wv=[0,70,1000,360];
  const facts=[leg?`<div class="or-f legal"><i></i><span><small>${tt("Alerta legal")}</small>${esc((leg.k==="proibido"?tt("Proibido no Brasil."):tt("Espécie invasora no Brasil."))+" ")}${esc(tsp(leg.t))}</span></div>`:"",
    `<div class="or-f"><i></i><span><small>${d.ocs.length>1&&new Set(d.ocs.map(o=>OR_OCN[o])).size>1?tt("Oceanos"):tt("Oceano")}</small>${esc(orOceans(d))}</span></div>`,
    `<div class="or-f"><i></i><span><small>${tt("Onde já foi vista")}</small>${esc(orJoin(d.regs.map(r=>O.R[r][0])))}</span></div>`,
    oi?`<div class="or-f mut"><i></i><span><small>${tt("Nos aquários")}</small>${esc(oi)}</span></div>`:""].join("");
  const nm=name||sp.replace(/ \(.*$/,"");
  const el=document.createElement("div"); el.id="ormap"; el.innerHTML=`<div class="or-ov" data-or="x"></div><div class="modal or-m" role="dialog" aria-modal="true" aria-label="${tt("De onde vem {nome}",{nome:esc(nm)})}">
    <div class="mhead"><div style="min-width:0"><h2>${g&&catOf(c).fem?tt("De onde vem a {nome}",{nome:esc(nm)}):tt("De onde vem o {nome}",{nome:esc(nm)})}</h2><span class="small muted"><i>${esc(sp.replace(/ \(.*$/,""))}</i></span></div><button class="btn" data-or="x" aria-label="${tt("Fechar mapa")}">${tt("Fechar")}</button></div>
    <div class="mbody"><div class="or-cap">${tt("No mapa-múndi")}</div><div class="or-mapw"><svg viewBox="${wv.join(" ")}" role="img" aria-label="${tt("Mapa-múndi com {o} e a área de ocorrência destacados",{o:esc(orOceans(d))})}">${orSVG(d,"world",[0,70,1000,360],dw)}</svg></div>
      <div class="or-cap">${tt("De perto")}</div><div class="or-mapw"><svg viewBox="${zb.join(" ")}" role="img" aria-label="${tt("Mapa aproximado com os lugares onde vive")}">${orSVG(d,"zoom",zb,dw)}</svg></div>
      <div class="or-facts">${facts}</div>
      <p class="small muted or-src">${d.gen?tt("Mapa do gênero {g}, juntando as espécies dele.",{g:esc(d.gen)})+" ":""}${tt("Regiões a partir de {n} registros na natureza ({f}).",{n:tNum(d.n),f:esc(orJoin(d.src.split("+")))})} ${d.gen?tt("O mapa mostra onde o gênero vive, não de onde veio o seu animal."):tt("O mapa mostra onde a espécie vive, não de onde veio o seu animal.")}</p></div></div>`;
  document.body.appendChild(el); el.addEventListener("click",e=>{ if(e.target.closest('[data-or="x"]')){ orClose(); return; } const h=e.target.closest(".or-hit"); orTip(h,el); }); const b=el.querySelector('.btn[data-or="x"]'); if(b) b.focus(); }
/* v1.198: nome do lugar ao tocar num ponto; some ao tocar fora ou em outro mapa */
function orTip(h,root){ root.querySelectorAll(".or-tipg").forEach(g=>g.innerHTML=""); if(!h) return; const svg=h.ownerSVGElement, g=svg&&svg.querySelector(".or-tipg"); if(!g) return;
  const vb=svg.viewBox.baseVal, u=vb.width/(svg.clientWidth||vb.width), fs=13*u, nm=h.dataset.rg, cx=+h.getAttribute("cx"), cy=+h.getAttribute("cy");
  const tw=nm.length*fs*.56+fs*1.2, th=fs*1.9; let x=Math.min(Math.max(cx-tw/2,vb.x+2*u),vb.x+vb.width-tw-2*u), y=cy-th-9*u; if(y<vb.y+2*u) y=cy+9*u;
  g.innerHTML=`<circle class="or-sel" cx="${cx}" cy="${cy}" r="${(6*u).toFixed(2)}" stroke-width="${(1.6*u).toFixed(2)}"/><rect class="or-tipb" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tw.toFixed(1)}" height="${th.toFixed(1)}" rx="${(th/2).toFixed(1)}"/><text class="or-tipt" x="${(x+tw/2).toFixed(1)}" y="${(y+th/2+fs*.36).toFixed(1)}" font-size="${fs.toFixed(2)}" text-anchor="middle">${esc(nm)}</text>`; }
function orClose(){ const el=document.getElementById("ormap"); if(el) el.remove(); }
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&document.getElementById("ormap")){ e.stopImmediatePropagation(); orClose(); } },true);
Object.assign(A,{ orabrir(el){ const sp=el.dataset.sp, nm=el.dataset.nm, g=el.dataset.g; orLoad().then(ok=>{ if(ok) orOpen(sp,nm,g); else toast(tt("Não deu para abrir o mapa agora. Confira a internet."),true); }); } });
OFF_OK.add("orabrir"); RO_OK.add("orabrir");
