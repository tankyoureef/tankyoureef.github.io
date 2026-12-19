"use strict";
const SB_URL="https://dkypcjxvtvgsbdovlkpk.supabase.co";
const SB_KEY="sb_publishable_8I4n91ShSDsf6HRzq2R1Gg_D599BYlW";
const APP_VERSION="v1.261-teste";
const MAINV=["painel","parametros","habitantes","wishlist"]; /* v1.181: telas principais (ficam atrás do menu ☰) */
i18nDom(); /* v1.226: textos fixos do index.html no idioma escolhido (js/idioma.js) */
function fail(msg){ const b=document.getElementById("banner"); if(b){ b.classList.remove("loading"); b.textContent=(msg+" ["+APP_VERSION+"]"); } const r=document.getElementById("retry"); if(r) r.hidden=false; }
window.addEventListener("error",e=>{ if(e.target&&e.target.tagName) return; fail(tt("Algo deu errado no app. Toque em Tentar de novo. Detalhe: {m}",{m:e.message||tt("desconhecido")})); });
window.addEventListener("unhandledrejection",e=>{ const m=(e.reason&&e.reason.message)||String(e.reason||""); if(/Failed to fetch|NetworkError|Load failed/i.test(m)) fail(tt("Sem conexão com o Tank You. Confira a internet e toque em Tentar de novo.")); else fail(tt("Algo deu errado no app. Toque em Tentar de novo. Detalhe: {m}",{m})); });
/* v1.233 (TY-007): unidades escolhidas pela pessoa, independentes do idioma e do país.
   O banco guarda sempre °C, densidade (SG) e litros; a conversão acontece só na tela e nos campos.
   Preferência em user_metadata.units = {t:"c"|"f", v:"l"|"gal", s:"sg"|"ppt"}, com cópia no aparelho (ty-units) para o link compartilhado e o modo sem internet. */
const UDEF={t:"c",v:"l",s:"sg"}, GAL_L=3.785411784;
let _uK=0, _uV=null;
function uMeta(){ try{ return (typeof S!=="undefined"&&S&&S.session&&S.session.user&&S.session.user.user_metadata)||{}; }catch(e){ return {}; } }
/* v1.250 · TY-002 beta: o link do app com ?beta marca o convite neste aparelho (ty-beta-inv) e, no cadastro, na conta (user_metadata.beta_inv).
   Quem aceita o beta (user_metadata.beta.ok) tem ty-beta=1 no aparelho, que o uso.js manda junto nas estatísticas. Telas e missões em js/beta.js. */
(function(){ try{ const u=new URL(location.href); if(u.searchParams.has("beta")){ localStorage.setItem("ty-beta-inv","1"); u.searchParams.delete("beta"); history.replaceState(null,"",u.pathname+u.search+u.hash); } }catch(e){} })();
function betaInvLocal(){ try{ return localStorage.getItem("ty-beta-inv")==="1"; }catch(e){ return false; } }
function betaOn(){ if(typeof S==="undefined"||!S.session||S.ro) return false; const b=uMeta().beta, on=!!(b&&b.ok);
  try{ if(on) localStorage.setItem("ty-beta","1"); else localStorage.removeItem("ty-beta"); }catch(e){} return on; }
/* v1.251: o app todo está em beta (pedido do Álvaro, 18/12). Toda conta responde ao consentimento uma vez; quem cuida do app (usage_admin) fica de fora,
   a não ser que abra o link com ?beta para testar. Sem a resposta do usage_admin ainda (ty-uso-adm vazio), espera. */
function betaAsk(){ if(typeof S==="undefined"||!S.session||S.ro) return false; const b=uMeta().beta; if(b&&b.ok) return false;
  if(betaInvLocal()||uMeta().beta_inv) return true; let adm=null; try{ adm=localStorage.getItem("ty-uso-adm"); }catch(e){} return adm==="0"; }
/* v1.253: tour "Conhecer o app" obrigatório uma vez para quem está no beta (user_metadata.beta.tour guarda a data) */
function betaTour(){ if(!betaOn()||S.tour||S.betaTourGo||(S.onb&&S.onb.tid)) return; const b=uMeta().beta||{}; if(b.tour) return;
  S.betaTourGo=1; odNeed("tour").then(()=>requestAnimationFrame(()=>{ S.betaTourGo=0; if(!S.tour&&!S.modalKind&&!S.askOpen) tourStart({must:true}); }),()=>{ S.betaTourGo=0; }); }
window.tyTourDone=()=>{ if(window.tyUso) tyUso.ev("beta_tour_concluiu"); metaSave({beta:Object.assign({},uMeta().beta||{},{tour:today()})}); };
function betaCardHTML(){ if(!betaOn()) return ""; setTimeout(betaTour,0); if(odOk("beta")) return tyBeta.card(); odNeed("beta").then(()=>{ if(S.view==="painel") render(); },()=>{}); return ""; }
function uPref(){ const m=uMeta().units||null; if(_uV&&_uK===m) return _uV;
  let o=m; if(!o){ try{ o=JSON.parse(localStorage.getItem("ty-units")||"null"); }catch(e){} }
  o=Object.assign({},UDEF,o||{}); if(o.t!=="f") o.t="c"; if(o.v!=="gal") o.v="l"; if(o.s!=="ppt") o.s="sg"; _uK=m; _uV=o; return o; }
function uLocal(u){ try{ localStorage.setItem("ty-units",JSON.stringify(u)); }catch(e){} _uV=null; }
/* sugestão para quem ainda não escolheu: pela região do aparelho, nunca pelo idioma */
function uGuess(){ const r=String((navigator.languages&&navigator.languages[0])||navigator.language||"").split("-")[1]||""; return /^(US|LR|MM)$/i.test(r)?{t:"f",v:"gal",s:"sg"}:Object.assign({},UDEF); }
const UCV={temp:{to:c=>c*9/5+32,from:f=>(f-32)*5/9,u:"°F",d:1,r:2}, sg:{to:s=>(s-1)*1325.8,from:p=>1+p/1325.8,u:"ppt",d:1,r:4}};
function ucv(k){ const u=uPref(); return k==="temp"&&u.t==="f"?UCV.temp:k==="sg"&&u.s==="ppt"?UCV.sg:null; }
function dv(p,v){ const c=ucv(p.k); return c&&v!=null&&v!==""?c.to(+v):v; }
function dd(p){ const c=ucv(p.k); return c?c.d:p.d; }
function fmtP(p,v){ return v==null||v===""?"—":fmt(dv(p,v),dd(p)); }
function fmtTP(p,v){ return fmtT(dv(p,v),dd(p)); }
function fromP(p,x){ const c=ucv(p.k); return c&&x!=null&&x!==""?+c.from(+x).toFixed(c.r):x; }
/* valor de um campo de texto, já na unidade da pessoa */
function inP(p,v){ if(v==null||v==="") return ""; const c=ucv(p.k); return String(c?+c.to(+v).toFixed(c.d):v).replace(".",DEC); }
/* volume: guardado em litros, mostrado em litros ou galões americanos */
function vU(){ return uPref().v; }
function volN(L){ return L==null||L===""?null:(vU()==="gal"?+L/GAL_L:+L); }
function volTxt(L,d){ if(L==null||L===""||!(+L>0)) return ""; const n=volN(L); return tNum(+n.toFixed(d==null?1:d))+" "+(vU()==="gal"?"gal":"L"); }
function volIn(L){ if(L==null||L==="") return ""; const n=volN(L); return String(+n.toFixed(vU()==="gal"?2:1)).replace(".",DEC); }
function volFrom(x){ return x==null?x:(vU()==="gal"?+(x*GAL_L).toFixed(1):x); }
const PARAMS = [
  {k:"temp", l:tt("Temperatura"), get u(){ return ucv("temp")?"°F":"°C"; }, d:1, ok:[25,26], w:[24.5,26.5], get alvo(){ return alvoTxt(this,25,26); }},
  {k:"sg",   l:tt("Salinidade"),  get u(){ return ucv("sg")?"ppt":""; }, d:3, ok:[1.025,1.026], w:[1.024,1.027], get alvo(){ return alvoTxt(this,1.025,1.026); }},
  {k:"ph",   l:"pH",          u:"",    d:2, ok:[7.9,8.4],     w:[7.8,8.5],   alvo:fmt(7.9,1)+"–"+fmt(8.4,1)},
  {k:"kh",   l:"KH",          u:"dKH", d:1, ok:[8,9],         w:[7.5,9.5],   alvo:fmt(8.5,1)+" ± "+fmt(0.5,1)},
  {k:"ca",   l:tt("Cálcio"),      u:"ppm", d:0, ok:[400,440],     w:[380,460],   alvo:"400–440"},
  {k:"mg",   l:tt("Magnésio"),    u:"ppm", d:0, ok:[1300,1400],   w:[1250,1450], alvo:fmt(1300,0)+"–"+fmt(1400,0)},
  {k:"no3",  l:tt("Nitrato"),     u:"ppm", d:1, ok:[5,15],        w:[1,25],      alvo:"5–15"},
  {k:"po4",  l:tt("Fosfato"),     u:"ppm", d:2, ok:[0.03,0.10],   w:[0.01,0.20], alvo:fmt(0.03,2)+"–"+fmt(0.10,2)},
  {k:"nh3",  l:tt("Amônia"),      u:"ppm", d:2, ok:[0,0.02],      w:[0,0.1],     alvo:"0"},
  {k:"no2",  l:tt("Nitrito"),     u:"ppm", d:2, ok:[0,0.05],      w:[0,0.2],     alvo:"0"},
];
/* Alvos por aquário (v1.95): tanks.data.targets = {k:[mín,máx]} (só o que difere do padrão acima) e tanks.data.ttype = predefinição ("reef","lps"...,"custom"). Sem targets = padrão do código. A faixa de atenção (w) acompanha o alvo: mesma folga do padrão, limitada à largura da faixa. */
function fmtT(v,d){ let t=fmt(v,d); const i=t.lastIndexOf(DEC); if(d<3&&i>=0){ const f=t.slice(i+1).replace(/0+$/,""); t=t.slice(0,i)+(f?DEC+f:""); } return t; }
function alvoTxt(p,lo,hi){ const c=ucv(p.k), u=p.k==="temp"?" "+(c?c.u:"°C"):c?" "+c.u:"", f=v=>fmtTP(p,v); if(lo===hi) return f(lo)+u; if(lo===0&&(p.k==="nh3"||p.k==="no2")) return tt("até {v}",{v:f(hi)}); return f(lo)+"–"+f(hi)+u; }
function effParam(p,tg){ const o=tg&&tg[p.k]; if(!Array.isArray(o)||!(+o[0]<+o[1])) return p; const lo=+o[0], hi=+o[1];
  if(Math.abs(lo-p.ok[0])<1e-9&&Math.abs(hi-p.ok[1])<1e-9) return p;
  const span=hi-lo, m0=Math.min(p.ok[0]-p.w[0],span), m1=Math.min(p.w[1]-p.ok[1],span), r=x=>+x.toFixed(6);
  return Object.assign({},p,{ok:[lo,hi],w:[Math.max(0,r(lo-m0)),r(hi+m1)],alvo:alvoTxt(p,lo,hi),custom:true}); }
/* ---------- parâmetros próprios por aquário (v1.182) ----------
   tanks.data.params = {custom:[{k:"x_sr",l:"Estrôncio",s:"Sr",u:"mg/L",d:2,ok:[mín,máx]|null}], order:[chaves], hidden:[chaves]}.
   Os 10 fixos podem ser ocultados e reordenados, nunca apagados nem renomeados. Valores ficam em tests.data[chave] (e qual[chave] para < >).
   Sem faixa: o app só registra e desenha (status "none", "Sem alvo"), nunca entra em "Precisa de atenção". Com faixa: margem de atenção de 25% da largura. */
function pCfg(t){ const c=(t&&t.params)||{}; return {custom:Array.isArray(c.custom)?c.custom.filter(x=>x&&x.k&&x.l):[], order:Array.isArray(c.order)?c.order.slice():[], hidden:Array.isArray(c.hidden)?c.hidden.slice():[]}; }
function cpOk(c){ return Array.isArray(c.ok)&&c.ok.length===2&&c.ok[0]!=null&&c.ok[1]!=null&&isFinite(+c.ok[0])&&isFinite(+c.ok[1])&&+c.ok[0]<=+c.ok[1]?[+c.ok[0],+c.ok[1]]:null; }
function cpEff(c){ const d=Number.isInteger(+c.d)&&+c.d>=0&&+c.d<=4?+c.d:2, ok=cpOk(c); let w=null;
  if(ok){ const span=ok[1]-ok[0], m=span>0?span*0.25:(Math.abs(ok[1])*0.1||Math.pow(10,-d)), r=x=>+x.toFixed(8); w=[Math.max(0,r(ok[0]-m)),r(ok[1]+m)]; }
  const alvo=ok?(ok[0]===ok[1]?fmtT(ok[0],d):ok[0]===0?tt("até {v}",{v:fmtT(ok[1],d)}):fmtT(ok[0],d)+"–"+fmtT(ok[1],d)):tt("sem alvo");
  return {k:c.k,l:c.l,s:c.s||"",u:c.u||"",d,ok,w,alvo,mine:true}; }
const tankNow=()=>S.tanks&&S.tank?S.tanks.find(x=>x.id===S.tank)||null:null;
/* todos os parâmetros do aquário, na ordem dele; os ocultos vêm com hid:true */
function allP(t){ if(t===undefined) t=tankNow(); const cfg=pCfg(t), tg=t&&t.targets;
  let L=PARAMS.map(p=>effParam(p,tg)).concat(cfg.custom.map(cpEff));
  if(cfg.order.length){ const pos=new Map(cfg.order.map((k,i)=>[k,i])), at=(p,i)=>pos.has(p.k)?pos.get(p.k):1e4+i; L=L.map((p,i)=>({p,o:at(p,i)})).sort((a,b)=>a.o-b.o).map(x=>x.p); }
  const hid=new Set(cfg.hidden); return L.map(p=>hid.has(p.k)?Object.assign({},p,{hid:true}):p); }
/* os visíveis (teste, gráficos, tabela, Painel, lembretes) */
function PE(){ return allP().filter(p=>!p.hid); }
function pFind(k){ const p=allP().find(x=>x.k===k); if(p) return p; const e=ELEM.find(x=>"x_"+x.s.toLowerCase()===k); return e?{k,l:e.l,u:e.u,d:e.d}:null; }
/*ICP-BEGIN*/
/* v1.182: parâmetros próprios e leitura de laudo ICP.
   ELEM: elementos que o app conhece (símbolo, nome, nomes em outras línguas sem acento, unidade e casas padrão). Unidade padrão segue o costume dos laudos: macro em mg/L, traço em µg/L. */
const ELEM=[
 ["Sr",tt("Estrôncio"),"mg/L",2,"strontium|estroncio"],["B",tt("Boro"),"mg/L",2,"boron|bor|boro"],["K",tt("Potássio"),"mg/L",0,"potassium|kalium|potasio|potassio"],
 ["I",tt("Iodo"),"µg/L",0,"iodine|iodide|iod|jod|yodo|iodo"],["Br",tt("Bromo"),"mg/L",0,"bromine|bromide|brom|bromid|bromo"],["F",tt("Flúor"),"mg/L",2,"fluoride|fluorine|fluor|fluorid"],
 ["Li",tt("Lítio"),"µg/L",0,"lithium|litio"],["Ba",tt("Bário"),"µg/L",0,"barium|bario"],["Mo",tt("Molibdênio"),"µg/L",1,"molybdenum|molybdan|molybdaen|molibdeno|molibdenio"],
 ["Zn",tt("Zinco"),"µg/L",1,"zinc|zink|zinco"],["Fe",tt("Ferro"),"µg/L",1,"iron|eisen|hierro|ferro"],["Mn",tt("Manganês"),"µg/L",1,"manganese|mangan|manganeso|manganes"],
 ["Cu",tt("Cobre"),"µg/L",1,"copper|kupfer|cobre"],["Ni",tt("Níquel"),"µg/L",1,"nickel|niquel"],["V",tt("Vanádio"),"µg/L",1,"vanadium|vanadio"],
 ["Co",tt("Cobalto"),"µg/L",1,"cobalt|cobalto"],["Cr",tt("Cromo"),"µg/L",1,"chromium|chrom|cromo"],["Se",tt("Selênio"),"µg/L",1,"selenium|selen|selenio"],
 ["Al",tt("Alumínio"),"µg/L",1,"aluminium|aluminum|aluminio"],["Sn",tt("Estanho"),"µg/L",1,"tin|zinn|estano|estanho"],["Si",tt("Silício"),"µg/L",0,"silicon|silicium|silizium|silicio|silicate|silikat|silicato"],
 ["P",tt("Fósforo"),"µg/L",0,"phosphorus|phosphor|fosforo"],["S",tt("Enxofre"),"mg/L",0,"sulfur|sulphur|schwefel|azufre|sulfate|sulfat|enxofre"],["Na",tt("Sódio"),"mg/L",0,"sodium|natrium|sodio"],
 ["Cl",tt("Cloro"),"mg/L",0,"chloride|chlorine|chlorid|cloro|cloreto"],["Be",tt("Berílio"),"µg/L",1,"beryllium|berilio"],["Sb",tt("Antimônio"),"µg/L",1,"antimony|antimon|antimonio"],
 ["As",tt("Arsênio"),"µg/L",1,"arsenic|arsen|arsenico|arsenio"],["Bi",tt("Bismuto"),"µg/L",1,"bismuth|wismut|bismuto"],["Pb",tt("Chumbo"),"µg/L",1,"lead|blei|plomo|chumbo"],
 ["Cd",tt("Cádmio"),"µg/L",1,"cadmium|cadmio"],["Cs",tt("Césio"),"µg/L",1,"caesium|cesium|casium|caesium|cesio"],["Ga",tt("Gálio"),"µg/L",1,"gallium|galio"],
 ["In",tt("Índio"),"µg/L",1,"indium|indio"],["La",tt("Lantânio"),"µg/L",1,"lanthanum|lanthan|lantano|lantanio"],["Hg",tt("Mercúrio"),"µg/L",1,"mercury|quecksilber|mercurio"],
 ["Sc",tt("Escândio"),"µg/L",1,"scandium|escandio"],["Ag",tt("Prata"),"µg/L",1,"silver|silber|plata|prata"],["Te",tt("Telúrio"),"µg/L",1,"tellurium|tellur|telurio"],
 ["Ti",tt("Titânio"),"µg/L",1,"titanium|titan|titanio"],["W",tt("Tungstênio"),"µg/L",1,"tungsten|wolfram|tungsteno|tungstenio"],["Rb",tt("Rubídio"),"µg/L",1,"rubidium|rubidio"],
 ["Tl",tt("Tálio"),"µg/L",1,"thallium|talio"],["Zr",tt("Zircônio"),"µg/L",1,"zirconium|zirkonium|circonio|zirconio"],["Ce",tt("Cério"),"µg/L",1,"cerium|cerio"]
].map(([s,l,u,d,n])=>({s,l,u,d,n:n.split("|")}));
/* linhas do laudo que viram os parâmetros que o app já tem */
const ICP_FIX=[{s:"Ca",k:"ca",n:["calcium","kalzium","calcio"]},{s:"Mg",k:"mg",n:["magnesium","magnesio"]},{s:"PO4",k:"po4",n:["phosphate","phosphat","fosfato","orthophosphat"]},
 {s:"NO3",k:"no3",n:["nitrate","nitrat","nitrato"]},{s:"KH",k:"kh",n:["alkalinity","alkalinitat","alcalinidade","alcalinidad","karbonathaerte","karbonatharte","kh"]},
 {s:"Sal",k:"sg",n:["salinity","salinitat","salinidade","salinidad","salzgehalt"]},{s:"pH",k:"ph",n:["ph"]}];
const icpNorm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const icpEl=s=>ELEM.find(e=>e.s===s)||null;
/* número do laudo: "445.00", "9,14", "19788", "1.340" (milhar, só em macroelementos com 3 casas) */
function icpNum(t,big){ t=String(t).replace(/\s/g,""); if(/^\d{1,3}(\.\d{3})+$/.test(t)&&big) t=t.replace(/\./g,""); else if(/^\d{1,3}(,\d{3})+\.\d+$/.test(t)) t=t.replace(/,/g,""); else if(t.indexOf(",")>=0&&t.indexOf(".")<0) t=t.replace(",","."); else if(t.indexOf(",")>=0) t=t.replace(/\./g,"").replace(",","."); const v=Number(t); return isNaN(v)?null:v; }
const ICP_U=/(µg\/l|μg\/l|ug\/l|mg\/l|ppm|ppb|psu|ppt|‰|°?\s?dkh|mmol\/l|meq\/l)/i;
function icpUnit(u){ u=icpNorm(u).replace(/\s/g,"").replace("μ","µ"); if(/^(µ|u)g\/l$/.test(u)||u==="ppb") return "µg/L"; if(u==="mg/l"||u==="ppm") return "mg/L"; if(u==="psu"||u==="ppt"||u==="‰") return "PSU"; if(/dkh$/.test(u)) return "dKH"; if(u==="mmol/l") return "mmol/L"; if(u==="meq/l") return "meq/L"; return u; }
/* acha o elemento no rótulo da linha: "(Sr) Estrôncio", "Strontium Sr", "Sr Strontium", "Estrôncio" */
function icpWho(lab){ const raw=String(lab).trim(); let m=raw.match(/^\(\s*([A-Za-z0-9]{1,4})\s*\)/)||raw.match(/\(\s*([A-Z][a-z]?|PO4|NO3)\s*\)/);
  const bySym=s=>{ const f=ICP_FIX.find(x=>x.s.toLowerCase()===s.toLowerCase()); if(f) return {fix:f}; const e=icpEl(s); return e?{el:e}:null; };
  if(m){ const r=bySym(m[1]); if(r) return r; }
  const n=" "+icpNorm(raw).replace(/[^a-z0-9]+/g," ")+" ";
  let best=null, bl=0; const tryN=(names,r)=>names.forEach(x=>{ if(x.length>bl&&n.indexOf(" "+x+" ")>=0){ best=r; bl=x.length; } });
  ICP_FIX.forEach(f=>tryN(f.n,{fix:f})); ELEM.forEach(e=>tryN(e.n.concat(icpNorm(e.l)),{el:e}));
  if(best) return best;
  const toks=raw.split(/[\s()]+/).filter(Boolean); for(const t of toks){ const r=/^[A-Z][a-z]?$/.test(t)||/^(PO4|NO3)$/.test(t)?bySym(t):null; if(r) return r; }
  return null; }
const ICP_BIG=new Set(["Na","Cl","Mg","S","K","Ca"]);
/* uma linha de texto vira {s, name, v, q, u, ref, nd}; null se não for linha de medição */
function icpLine(line){ const L=String(line).replace(/μ/g,"µ").replace(/\s+/g," ").trim(); if(!L) return null;
  const m=L.match(new RegExp("^(.*?[A-Za-zÀ-ÿ)].*?)\\s+(n\\.\\s?d\\.?|nd|n\\.\\s?n\\.|<\\s*[\\d.,]+|>\\s*[\\d.,]+|\\d[\\d.,]*)\\s*"+ICP_U.source+"(.*)$","i")); if(!m) return null;
  const who=icpWho(m[1]); if(!who) return null; const s=who.fix?who.fix.s:who.el.s, big=ICP_BIG.has(s);
  const u=icpUnit(m[3]); let v=null, q="", nd=false; const tv=m[2].trim();
  if(/^n/i.test(tv)){ nd=true; const lim=m[4].match(/<\s*([\d.,]+)/); if(lim){ v=icpNum(lim[1],big); q="<"; } }
  else { if(/^[<>]/.test(tv)) q=tv[0]; v=icpNum(tv.replace(/^[<>]\s*/,""),big); }
  let ref=null, rest=m[4]; const r2=rest.match(/(\d[\d.,]*)\s*[-–]\s*(\d[\d.,]*)/); if(r2){ const a=icpNum(r2[1],big), b=icpNum(r2[2],big); if(a!=null&&b!=null&&a<b) ref=[a,b]; }
  let refTxt=""; const rt=rest.match(/^\s*((?:\d[\d.,]*\s*[-–]\s*)?\d[\d.,]*)\s*(µg\/l|ug\/l|mg\/l|ppm|ppb|psu)?/i); if(rt) refTxt=rt[1].replace(/\s+/g," ");
  return {s, name:who.fix?(who.fix.s==="Sal"?tt("Salinidade"):who.fix.s):who.el.l, v, q, u, ref, refTxt, nd, fix:who.fix?who.fix.k:null}; }
const ICP_MES={jan:1,january:1,janeiro:1,januar:1,enero:1,feb:2,february:2,fevereiro:2,februar:2,febrero:2,mar:3,march:3,marco:3,marz:3,marzo:3,apr:4,april:4,abril:4,may:5,maio:5,mai:5,mayo:5,jun:6,june:6,junho:6,juni:6,junio:6,jul:7,july:7,julho:7,juli:7,julio:7,aug:8,august:8,agosto:8,sep:9,sept:9,september:9,setembro:9,septiembre:9,oct:10,october:10,outubro:10,oktober:10,octubre:10,nov:11,november:11,novembro:11,noviembre:11,dec:12,december:12,dezembro:12,dezember:12,diciembre:12};
function icpDate(txt){ const t=icpNorm(txt); const p=n=>String(n).padStart(2,"0");
  let m=t.match(/\b([a-z]{3,10})\.?\s+(\d{1,2}),?\s+(20\d\d)\b/); if(m&&ICP_MES[m[1]]) return `${m[3]}-${p(ICP_MES[m[1]])}-${p(m[2])}`;
  m=t.match(/\b(\d{1,2})\.?\s+(?:de\s+)?([a-z]{3,10})\.?\s+(?:de\s+)?(20\d\d)\b/); if(m&&ICP_MES[m[2]]) return `${m[3]}-${p(ICP_MES[m[2]])}-${p(m[1])}`;
  m=t.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b/); if(m&&+m[2]<=12) return `${m[3]}-${p(m[2])}-${p(m[1])}`;
  m=t.match(/\b(20\d\d)-(\d{2})-(\d{2})\b/); if(m) return `${m[1]}-${m[2]}-${m[3]}`; return null; }
function icpLab(txt){ const t=icpNorm(txt); const L=[["triton","Triton"],["fauna marin","Fauna Marin"],["oceamo","Oceamo"],["aquaforest","Aquaforest"],["tropic marin","Tropic Marin"],["red sea","Red Sea"],["ati ","ATI"],["ati-","ATI"],["icp-analysis","ATI"]]; const f=L.find(x=>t.indexOf(x[0])>=0); return f?f[1]:""; }
/* texto inteiro do laudo (linhas) → {lab, date, rows}. Uma linha por elemento: a primeira que aparece. */
function icpParse(lines){ const txt=lines.join("\n"); const rows=[], seen=new Set();
  for(const ln of lines){ const r=icpLine(ln); if(!r||seen.has(r.s)) continue; seen.add(r.s); rows.push(r); }
  return {lab:icpLab(txt), date:icpDate(txt), rows}; }
/* converte o valor do laudo para a unidade do parâmetro do app; null se não dá */
function icpConv(v,from,to){ if(v==null) return null; const T=String(to||"").toLowerCase().replace("μ","µ"), F=from;
  const mg=x=>x==="mg/l"||x==="ppm", ug=x=>x==="µg/l"||x==="ug/l"||x==="ppb";
  if(F==="mg/L"){ if(mg(T)) return v; if(ug(T)) return v*1000; } if(F==="µg/L"){ if(ug(T)) return v; if(mg(T)) return v/1000; }
  if(T==="dkh"){ if(F==="dKH") return v; if(F==="mmol/L"||F==="meq/L") return v*2.8; }
  return null; }
/*ICP-END*/
const PD=(()=>{ const o={}; PARAMS.forEach(p=>o[p.k]=p.ok.slice()); return o; })();
/* Referências comuns do hobby (consenso de reefers, não norma). Só as faixas que mudam; o resto vem do padrão. */
const TG_PRESETS=[
 {k:"reef",l:tt("Tanque misto"),d:tt("Corais variados (SPS, LPS e moles) com peixes."),v:{temp:[25,26.5],ph:[8,8.4],kh:[7.5,9],ca:[400,450],no3:[2,10],po4:[0.03,0.1]}},
 {k:"lps",l:tt("Tanque de LPS"),d:tt("Euphyllia, favias, acantastreias e afins: toleram um pouco mais de nutrientes."),v:{temp:[25,26.5],sg:[1.024,1.026],ph:[8,8.4],kh:[7,9],ca:[380,450],mg:[1250,1400],no3:[3,15],po4:[0.03,0.15]}},
 {k:"sps",l:tt("Tanque de SPS"),d:tt("Acroporas e afins: parâmetros estáveis e nutrientes baixos."),v:{ph:[8.1,8.4],kh:[7,8.5],ca:[420,450],mg:[1350,1450],no3:[1,5],po4:[0.01,0.05]}},
 {k:"softs",l:tt("Tanque de softs"),d:tt("Zoas, cogumelos e corais moles: aceitam mais nutrientes e variação."),v:{temp:[24,27],sg:[1.024,1.026],ph:[8,8.4],kh:[7,10],ca:[380,450],mg:[1250,1400],no3:[5,20],po4:[0.05,0.2]}},
 {k:"fish",l:tt("Só peixes"),d:tt("Sem corais exigentes (FOWLR): salinidade e nutrientes mais folgados."),v:{temp:[24,27],sg:[1.022,1.026],ph:[8,8.4],kh:[7,12],ca:[380,450],mg:[1250,1400],no3:[0,30],po4:[0,0.3]}},
 {k:"macro",l:tt("Macroalgas"),d:tt("Chaeto, caulerpa, ulva: as algas precisam de nitrato e fosfato."),v:{temp:[24,27],sg:[1.024,1.026],ph:[8,8.4],kh:[7,9],ca:[380,450],mg:[1300,1400],no3:[5,20],po4:[0.05,0.2]}},
];
function tgResolve(pr){ const o={}; PARAMS.forEach(p=>{ o[p.k]=(pr.v[p.k]||p.ok).slice(); }); return o; }
function tgName(t){ if(!t||!t.ttype) return tt("Padrão do app"); if(t.ttype==="custom") return tt("Pessoal"); const x=TG_PRESETS.find(p=>p.k===t.ttype); return x?x.l:tt("Pessoal"); }
/* dias desde um teste: conta só a data (calendário local), vira à meia-noite local */
function daysSince(iso){ if(!iso) return null; return Math.round((Date.parse(today())-Date.parse(iso))/864e5); }
function agoTxt(iso){ const n=daysSince(iso); if(n==null||n<0) return ""; if(n===0) return tt("hoje"); if(n===1) return tt("ontem"); return tt("{n} dias atrás",{n:tNum(n)}); }
function agoLine(iso){ const a=agoTxt(iso); return `<span class="ago" title="${tt("Último teste")}">${fmtDate(iso)}${a?" · "+a:""}</span>`; }
/* Categorias da aba Habitantes. Para criar outra, acrescente um item aqui e os grupos dela em GROUP_LABEL, GROUP_SHORT e SPECIES.
   frags: tem mudas. polyps: conta pólipos. luz: mostra zona de iluminação. dip: mostra último dip. fem: artigo feminino. */
const CATS = [
  {k:"corais", l:tt("Corais"),        one:tt("coral"),        addMsg:tt("Coral adicionado"), delMsg:tt("Coral apagado"), fem:false, frags:true,  polyps:true,  luz:true, dip:true,  web:tt("coral"),              groups:["zoa","mush","soft","lps","sps","gorg","nps","outros"]},
  {k:"peixes", l:tt("Peixes"),        one:tt("peixe"),        addMsg:tt("Peixe adicionado"), delMsg:tt("Peixe apagado"), fem:false, qty:true, frags:false, polyps:false, luz:false, dip:false, web:tt("peixe marinho"),      groups:["palhaco","cirurgiao","gobi","bodiao","donzela","anthias","pseudo","cardinal","dragonete","anjo","anjogrande","borboleta","baiacu","gatilho","leao","cavalo","gaviao","moreia","peixe_outros"]},
  {k:"invert", l:tt("Invertebrados"), one:tt("invertebrado"), addMsg:tt("Invertebrado adicionado"), delMsg:tt("Invertebrado apagado"), fem:false, qty:true, frags:false, polyps:false, luz:true, dip:false, web:tt("invertebrado marinho"), groups:["camarao","caranguejo","caramujo","ourico","estrela","pepino","molusco","inv_outros"]},
  {k:"anem",   l:tt("Anêmonas"),      one:tt("anêmona"),      unit:[tt("clone"),tt("clones")], addMsg:tt("Anêmona adicionada"), delMsg:tt("Anêmona apagada"), fem:true,  frags:true,  polyps:false, luz:true, dip:false, web:tt("anêmona marinha"),    groups:["anemona"]},
  {k:"alga",   l:tt("Macroalgas"),    one:tt("macroalga"),    addMsg:tt("Macroalga adicionada"), delMsg:tt("Macroalga apagada"), fem:true,  frags:true,  polyps:false, luz:true, dip:true,  web:tt("macroalga marinha"),  groups:["macroalga"]},
];
const GROUP_CAT = {}; CATS.forEach(k=>k.groups.forEach(g=>GROUP_CAT[g]=k));
function catOf(c){ return GROUP_CAT[(c&&c.group)||""]||CATS[0]; }
/* Pólipos/bocas só fazem sentido em corais de pólipo contável: LPS, softs (zoas, palys, cogumelos) e não fotossintetizantes.
   SPS, gorgônias e LPS incrustantes/meandroides (chalice, Leptastrea…) não mostram. O valor salvo em frags[].polyps nunca é apagado. */
const NO_POLYP_GROUPS=new Set(["sps","gorg"]);
const NO_POLYP_GENERA=new Set(["echinophyllia","echinopora","mycedium","oxypora","pectinia","merulina","turbinaria","galaxea","leptastrea","cyphastrea","platygyra","leptoria","montastrea","hydnophora","pavona","psammocora","porites","montipora","acropora","chalice"]);
function hasPolyps(c){ if(!catOf(c).polyps) return false; if(NO_POLYP_GROUPS.has((c&&c.group)||"")) return false; return !NO_POLYP_GENERA.has(genusOf(c)); }
function U(K,n){ const u=K.unit||[tt("muda"),tt("mudas")]; return n===1?u[0]:u[1]; }
function Ucap(K,n){ const w=U(K,n); return w.charAt(0).toUpperCase()+w.slice(1); }
function catByKey(k){ return CATS.find(x=>x.k===k)||CATS[0]; }
function capWord(k){ return k.one.charAt(0).toUpperCase()+k.one.slice(1); }
const GROUPS = CATS.flatMap(k=>k.groups);
const GROUP_LABEL = {zoa:tt("Zoantídeos (zoas e palys)"),mush:tt("Cogumelos (corallimorphs)"),soft:tt("Softs (corais moles)"),lps:"LPS",sps:"SPS",gorg:tt("Gorgônias"),nps:tt("Não fotossintéticos (NPS)"),outros:tt("Outros"),
  palhaco:tt("Palhaços"),cirurgiao:tt("Cirurgiões (tangs)"),gobi:tt("Gobies e blênios"),bodiao:tt("Bodiões (wrasses)"),donzela:tt("Donzelas e chromis"),anthias:tt("Anthias"),pseudo:tt("Gramma e dottybacks"),cardinal:tt("Cardinais"),dragonete:tt("Mandarins e dragonetes"),anjo:tt("Anjos-anões"),anjogrande:tt("Anjos grandes"),borboleta:tt("Peixes-borboleta"),baiacu:tt("Baiacus e peixes-cofre"),gatilho:tt("Peixes-porco (gatilhos e peixes-lima)"),leao:tt("Peixes-leão e escorpiões"),cavalo:tt("Cavalos-marinhos e pipefish"),gaviao:tt("Peixes-gavião (hawkfish)"),moreia:tt("Moreias e enguias"),peixe_outros:tt("Outros peixes"),
  camarao:tt("Camarões"),caranguejo:tt("Caranguejos e ermitões"),caramujo:tt("Caramujos"),ourico:tt("Ouriços"),estrela:tt("Estrelas e ofiúros"),pepino:tt("Pepinos-do-mar"),molusco:tt("Tridacnas e moluscos"),inv_outros:tt("Outros invertebrados"),
  anemona:tt("Anêmonas"),macroalga:tt("Macroalgas")};
const GROUP_SHORT = {zoa:tt("Zoantídeo"),mush:tt("Cogumelo"),soft:tt("Soft"),lps:"LPS",sps:"SPS",gorg:tt("Gorgônia"),nps:"NPS",outros:tt("Outro"),
  palhaco:tt("Palhaço"),cirurgiao:tt("Cirurgião"),gobi:tt("Goby/blênio"),bodiao:tt("Bodião"),donzela:tt("Donzela"),anthias:tt("Anthias"),pseudo:tt("Gramma/dottyback"),cardinal:tt("Cardinal"),dragonete:tt("Mandarim"),anjo:tt("Anjo-anão"),anjogrande:tt("Anjo"),borboleta:tt("Borboleta"),baiacu:tt("Baiacu"),gatilho:tt("Peixe-porco"),leao:tt("Peixe-leão"),cavalo:tt("Cavalo/pipefish"),gaviao:tt("Peixe-gavião"),moreia:tt("Moreia"),peixe_outros:tt("Outro"),
  camarao:tt("Camarão"),caranguejo:tt("Caranguejo"),caramujo:tt("Caramujo"),ourico:tt("Ouriço"),estrela:tt("Estrela"),pepino:tt("Pepino"),molusco:tt("Molusco"),inv_outros:tt("Outro"),
  anemona:tt("Anêmona"),macroalga:tt("Macroalga")};
const SPECIES = {
  zoa:["Zoanthus", "Palythoa", "Protopalythoa", "Isaurus", "Epizoanthus"],
  mush:["Discosoma (mushroom)", "Discosoma neglecta", "Rhodactis", "Rhodactis inchoata (hairy mushroom)", "Ricordea florida", "Ricordea yuma", "Amplexidiscus fenestrafer (elephant ear)", "Actinodiscus"],
  soft:["Sarcophyton (toadstool leather, couro)", "Sarcophyton glaucum (toadstool leather)", "Sarcophyton elegans (yellow leather)", "Sinularia (finger leather)", "Sclerophytum flexibile (finger leather)", "Sinularia brassica (cabbage leather)", "Sclerophytum asterolobatum (leather)", "Lobophytum (devil's hand leather)", "Cladiella (colt leather)", "Klyxum (colt leather)", "Rhytisma (encrusting leather)", "Capnella (kenya tree)", "Litophyton", "Lemnalia", "Paralemnalia", "Xenia", "Heteroxenia (xenia pulsante)", "Anthelia", "Cespitularia", "Sympodium", "Clavularia (cloves)", "Briareum (GSP)", "Erythropodium", "Studeriotes", "Tubipora"],
  lps:["Euphyllia (torch)", "Fimbriaphyllia (hammer, frogspawn)", "Fimbriaphyllia ancora (hammer)", "Euphyllia glabrescens (torch)", "Fimbriaphyllia divisa (frogspawn)", "Fimbriaphyllia paradivisa (frogspawn)", "Fimbriaphyllia yaeyamaensis (frogspawn yaeyamaensis, octospawn)", "Fimbriaphyllia sp. (frammer, frogspawn x hammer)", "Duncanopsammia (duncan)", "Acanthastrea (acan)", "Acanthastrea echinata (acan echinata)", "Micromussa (acan lord)", "Micromussa amakusensis (micro amakusensis)", "Micromussa multipunctata (micro multipunctata)", "Homophyllia", "Homophyllia bowerbanki (acan bowerbanki)", "Homophyllia australis (acan australis)", "Blastomussa (blasto)", "Blastomussa merleti (blasto)", "Blastomussa wellsi (blasto)", "Dipsastraea / Favia", "Favites", "Goniastrea", "Platygyra (brain)", "Leptoria", "Australophyllia wilsoni (wilsoni, aussie wilsoni)", "Caulastraea (trumpet, candy cane)", "Fungia (plate)", "Heliofungia (plate de tentáculo longo)", "Ctenactis", "Herpolitha", "Polyphyllia", "Sandalolitha", "Lobophyllia (lobo)", "Trachyphyllia (trachy)", "Catalaphyllia (elegance)", "Cynarina", "Scolymia (scoly)", "Echinophyllia", "Echinopora", "Mycedium", "Oxypora", "Pectinia", "Merulina", "Turbinaria", "Galaxea", "Plerogyra (bubble)", "Physogyra", "Goniopora", "Alveopora", "Moseleya", "Leptastrea", "Cyphastrea"],
  sps:["Acropora", "Acropora millepora", "Acropora tenuis", "Acropora valida", "Acropora microclados", "Acropora tortuosa", "Acropora echinata", "Acropora nana", "Acropora granulosa", "Acropora loripes", "Acropora gemmifera", "Acropora humilis", "Acropora yongei", "Acropora muricata", "Acropora hyacinthus (tabular)", "Acropora cytherea (tabular)", "Acropora latistella", "Acropora abrotanoides", "Acropora digitifera", "Acropora kimbeensis", "Acropora lokani", "Acropora spathulata", "Acropora suharsonoi", "Acropora sarmentosa", "Acropora carduus", "Acropora aspera", "Acropora secale", "Acropora subulata", "Montipora", "Montipora capricornis (monti cap)", "Montipora danae", "Montipora undata", "Montipora setosa", "Montipora digitata", "Montipora confusa", "Montipora spongodes", "Montipora foliosa", "Montipora hispida", "Montipora tuberculosa", "Montipora monasteriata", "Montipora efflorescens", "Montipora aequituberculata", "Montipora verrucosa", "Montipora nodosa", "Stylophora (stylo)", "Stylophora pistillata (stylo)", "Pocillopora", "Pocillopora damicornis", "Pocillopora verrucosa", "Pocillopora meandrina", "Seriatopora (birdsnest)", "Seriatopora hystrix (birdsnest)", "Seriatopora caliendrum (birdsnest)", "Porites", "Porites cylindrica", "Anacropora", "Anacropora forbesi", "Hydnophora", "Hydnophora rigida", "Psammocora", "Pavona", "Pavona cactus", "Pavona decussata", "Leptoseris", "Astreopora", "Isopora", "Stylocoeniella"],
  gorg:["Antillogorgia", "Pterogorgia", "Eunicea", "Plexaura", "Muricea", "Diodogorgia", "Rumphella", "Menella"],
  nps:["Tubastraea (coral-sol)", "Dendronephthya", "Scleronephthya", "Chironephthya", "Balanophyllia"],
  outros:[],
  palhaco:["Amphiprion ocellaris (palhaço-ocellaris)", "Amphiprion percula (palhaço-percula)", "Amphiprion clarkii (palhaço-clarkii)", "Amphiprion frenatus (palhaço-tomate)", "Amphiprion melanopus (palhaço-canela)", "Amphiprion ephippium (palhaço-sela-vermelha)", "Amphiprion sebae (palhaço-sebae)", "Amphiprion polymnus (palhaço-sela)", "Amphiprion perideraion (palhaço-rosa)", "Amphiprion sandaracinos (palhaço-laranja)", "Amphiprion nigripes (palhaço-das-maldivas)", "Amphiprion biaculeatus (palhaço-marrom)", "Amphiprion akallopisos (palhaço-skunk, skunk clownfish)"],
  cirurgiao:["Zebrasoma flavescens (yellow tang)", "Zebrasoma scopas (scopas tang)", "Zebrasoma xanthurum (purple tang)", "Zebrasoma velifer (sailfin tang)", "Zebrasoma desjardinii (desjardini tang)", "Paracanthurus hepatus (blue tang, cirurgião-patela)", "Acanthurus leucosternon (powder blue)", "Acanthurus japonicus (japonicus tang)", "Acanthurus coeruleus (blue tang atlântico, cirurgião-azul)", "Acanthurus chirurgus (cirurgião-doutor)", "Acanthurus bahianus (cirurgião-barbeiro)", "Acanthurus lineatus (clown tang)", "Acanthurus sohal (sohal tang)", "Acanthurus pyroferus (chocolate tang)", "Acanthurus nigricans (gold rim tang)", "Naso lituratus (naso tang)", "Ctenochaetus (kole tang)", "Zebrasoma gemmatum (gem tang)", "Zebrasoma rostratum (black longnose tang)", "Acanthurus achilles (achilles tang)", "Acanthurus olivaceus (orange shoulder tang)", "Acanthurus triostegus (convict tang)", "Acanthurus nigrofuscus (brown tang)", "Ctenochaetus strigosus (kole tang)", "Ctenochaetus tominiensis (tomini tang)", "Ctenochaetus hawaiiensis (chevron tang)", "Ctenochaetus truncatus (gold ring tang)", "Ctenochaetus binotatus (twospot tang)", "Ctenochaetus striatus (striped bristletooth)", "Naso elegans (naso elegans)", "Naso vlamingii (vlamingi tang)", "Naso unicornis (unicornfish)", "Prionurus laticlavius (razor tang)"],
  gobi:["Elacatinus", "Elacatinus oceanops (neon goby)", "Valenciennea", "Valenciennea strigata (goby cabeça dourada)", "Valenciennea puellaris (sleeper laranja)", "Amblyeleotris", "Amblyeleotris randalli (randalli goby)", "Cryptocentrus cinctus (yellow watchman, goby amarelo)", "Stonogobiops nematodes (hi-fin goby)", "Koumansetta rainfordi (rainford goby)", "Signigobius biocellatus (signal goby)", "Nemateleotris magnifica (firefish)", "Nemateleotris decora (firefish roxo)", "Ptereleotris (dartfish)", "Gobiodon", "Gobiodon okinawae (goby yellow coral, clown goby)", "Ecsenius", "Ecsenius bicolor (blenny bicolor)", "Ecsenius midas (midas blenny)", "Salarias fasciatus (lawnmower blenny)", "Meiacanthus", "Meiacanthus grammistes (fang blenny listrado)", "Ophioblennius atlanticus (macaquinho)", "Cryptocentrus leptocephalus (pink spotted watchman)", "Amblyeleotris wheeleri (wheeler goby)", "Amblyeleotris guttata (spotted prawn goby)", "Stonogobiops yasha (yasha goby)", "Lotilia graciliosa (white ray goby)", "Valenciennea sexguttata (sleeper pintado azul)", "Amblygobius phalaena (banded goby)", "Elacatinus figaro (neon goby brasileiro)", "Elacatinus evelynae (sharknose goby)", "Elacatinus puncticulatus (red head goby)", "Gobiodon citrinus (clown goby amarelo)", "Gobiodon histrio (green coral goby, clown goby verde)", "Coryphopterus personatus (masked goby)", "Ptereleotris zebra (zebra dartfish)", "Ptereleotris evides (scissortail dartfish)", "Nemateleotris helfrichi (firefish helfrichi)", "Ecsenius stigmatura (tailspot blenny)", "Ecsenius gravieri (mimic blenny)", "Salarias ramosus (starry blenny)", "Atrosalarias fuscus (blenny preto)", "Meiacanthus oualanensis (canary blenny)", "Meiacanthus atrodorsalis (forktail blenny)", "Scartella cristata (blenny de crista)", "Emblemaria pandionis (sailfin blenny)", "Pholidichthys leucotaenia (gobi-engenheiro, engineer goby)", "Ophioblennius trinitatis (macaquinho, redlip blenny)"],
  bodiao:["Halichoeres", "Halichoeres chrysus (wrasse amarelo, yellow coris)", "Halichoeres melanurus (wrasse tailspot, hoeven's wrasse)", "Cirrhilabrus (fairy wrasse)", "Paracheilinus (flasher wrasse)", "Pseudocheilinus hexataenia (six line, bodião-seis-listras)", "Thalassoma lunare (lunare, moon wrasse)", "Coris gaimard (coris gaimard, yellowtail coris)", "Anampses", "Macropharyngodon (leopard wrasse)", "Bodianus (hogfish)", "Wetmorella (possum wrasse)", "Labroides dimidiatus (bodião limpador, cleaner wrasse)", "Cirrhilabrus solorensis (fairy wrasse solorensis, red head solon)", "Cirrhilabrus scottorum (fairy wrasse scott's)", "Cirrhilabrus lubbocki (fairy wrasse lubbock's)", "Paracheilinus carpenteri (flasher wrasse carpenter's)", "Paracheilinus mccoskeri (flasher wrasse mccosker's)", "Pseudocheilinus octotaenia (eight line, bodião-oito-listras)", "Halichoeres ornatissimus (wrasse ornatissimus, christmas wrasse)", "Thalassoma bifasciatum (cabeça-azul, bluehead wrasse)", "Thalassoma noronhanum (bodião-de-noronha, noronha wrasse)", "Bodianus rufus (spanish hogfish)", "Bodianus pulchellus (spotfin hogfish)", "Macropharyngodon meleagris (leopard wrasse)", "Novaculichthys taeniourus (dragon wrasse, rockmover)", "Gomphosus varius (bird wrasse)"],
  donzela:["Chromis viridis (chromis verde, green chromis)", "Azurina cyanea (chromis azul, blue chromis)", "Chrysiptera parasema (donzela-azul-de-cauda-amarela, yellowtail blue damsel)", "Chrysiptera cyanea (donzela-azul, blue devil)", "Chrysiptera hemicyanea (donzela azul e amarela, azure damsel)", "Chrysiptera taupou (donzela-taupou, south seas devil)", "Chrysiptera springeri (donzela-springeri, springer's damsel)", "Dascyllus", "Dascyllus aruanus (dominó-listrado, humbug damsel)", "Dascyllus trimaculatus (dominó, domino damsel)", "Dascyllus melanurus (dominó-de-cauda-preta, blacktail humbug)", "Pomacentrus alleni (donzela-alleni, allen's damsel)", "Neoglyphidodon oxyodon (donzela-neon, blue velvet damsel)", "Abudefduf saxatilis (sargentinho, sergeant major)", "Microspathodon chrysurus (donzela-de-cauda-amarela, jewel damsel)", "Azurina multilineata (chromis marrom, brown chromis)"],
  anthias:["Pseudanthias squamipinnis (anthias-lira, lyretail anthias)", "Nemanthias dispar (anthias-dispar, dispar anthias)", "Nemanthias bicolor (anthias-bicolor, bicolor anthias)", "Mirolabrichthys evansi (anthias-evansi, yellowback anthias)", "Pseudanthias pleurotaenia (anthias-quadrado, square spot anthias)", "Serranocirrhitus latus (anthias-sunburst, sunburst anthias)", "Mirolabrichthys tuka (anthias-roxo, purple queen anthias)"],
  pseudo:["Gramma loreto (royal gramma, grama-real)", "Gramma brasiliensis (grama-brasileiro, brazilian gramma)", "Pseudochromis fridmani (fridmani, orchid dottyback)", "Pseudochromis aldabraensis (neon dottyback)", "Pictichromis paccagnellae (royal dottyback, dottyback-bicolor)", "Pseudochromis springeri (springeri, springer's dottyback)", "Pictichromis porphyrea (magenta dottyback, dottyback-magenta)", "Pseudochromis sankeyi (sankey dottyback)", "Pictichromis diadema (diadem dottyback)"],
  cardinal:["Pterapogon kauderni (cardinal-de-banggai, banggai cardinal)", "Sphaeramia nematoptera (cardinal-pijama, pajama cardinal)", "Zoramia leptacanthus (threadfin cardinal)", "Ostorhinchus cyanosoma (cardinal listrado, orange-lined cardinal)", "Apogon maculatus (cardinal-vermelho, flamefish)"],
  dragonete:["Synchiropus splendidus (mandarim, mandarin)", "Synchiropus picturatus (mandarim pintado, spotted mandarin)", "Synchiropus ocellatus (scooter)"],
  anjo:["Centropyge loriculus (flame angel, anjo-chama)", "Centropyge bispinosa (coral beauty, anjo-coral)", "Centropyge argi (cherub, anjo-querubim)", "Centropyge acanthops (anjo africano, african flameback)", "Centropyge bicolor (anjo bicolor, bicolor angel)", "Centropyge eibli (anjo-eibli, eibli angel)", "Centropyge ferrugata (anjo-ferrugem, rusty angel)", "Centropyge heraldi (anjo-amarelo, herald's angel)", "Centropyge potteri (anjo-potteri, potter's angel)", "Centropyge vrolikii (anjo-pérola, pearlscale angel)", "Centropyge flavissima (anjo-limão, lemonpeel angel)", "Centropyge aurantonotus (anjo-flameback, flameback angel)"],
  anjogrande:["Pomacanthus imperator (anjo-imperador, emperor angel)", "Pomacanthus navarchus (anjo-majestoso, majestic angel)", "Pomacanthus paru (paru, anjo-francês, french angel)", "Pomacanthus arcuatus (frade, gray angel)", "Holacanthus ciliaris (anjo-rainha, queen angel)", "Holacanthus tricolor (tricolor, anjo-tricolor, rock beauty)", "Genicanthus (anjo-lira, swallowtail angel)", "Pomacanthus semicirculatus (anjo-koran, koran angel)", "Pomacanthus annularis (anjo-anelado, blue ring angel)", "Pomacanthus xanthometopon (anjo-cara-azul, blueface angel)", "Pomacanthus maculosus (anjo-maculosus, yellowbar angel)", "Genicanthus lamarck (anjo-lamarck, lamarck's angel)"],
  borboleta:["Chaetodon striatus (peixe-borboleta, banded butterflyfish)", "Chaetodon ocellatus (borboleta-ocelada, spotfin butterflyfish)", "Chaetodon auriga (borboleta-auriga, threadfin butterflyfish)", "Chelmon rostratus (copperband, borboleta-bico-de-cobre)", "Forcipiger flavissimus (borboleta bicuda, longnose butterflyfish)", "Heniochus acuminatus (peixe-bandeira, heniochus, bannerfish)", "Chaetodon lunula (borboleta-guaxinim, raccoon butterflyfish)", "Chaetodon kleinii (borboleta-klein, klein's butterflyfish)", "Chaetodon sedentarius (borboleta-de-recife, reef butterflyfish)", "Prognathodes brasiliensis (borboleta-brasileira, brazilian butterflyfish)", "Heniochus diphreutes (peixe-bandeira, schooling bannerfish)"],
  baiacu:["Canthigaster valentini (baiacu-valentini, valentini puffer)", "Arothron (baiacu, puffer)", "Diodon (baiacu-de-espinho, porcupine puffer)", "Ostracion cubicum (peixe-cofre, yellow boxfish)", "Acanthostracion (peixe-vaca, cowfish)", "Canthigaster rostrata (baiacu-de-nariz-afilado, sharpnose puffer)", "Canthigaster solandri (baiacu-pintado, spotted sharpnose puffer)", "Arothron hispidus (baiacu-de-pintas-brancas, white-spotted puffer)", "Arothron nigropunctatus (baiacu cara-de-cachorro, dogface puffer)", "Arothron meleagris (guineafowl puffer)", "Diodon holocanthus (baiacu-de-espinho, porcupine puffer)", "Diodon hystrix (baiacu-de-espinho, spot-fin porcupinefish)", "Lactoria cornuta (peixe-vaca-chifrudo, longhorn cowfish)", "Ostracion meleagris (peixe-cofre-pintado, spotted boxfish)", "Acanthostracion quadricornis (peixe-vaca, scrawled cowfish)", "Lactophrys trigonus (baiacu-cofre, trunkfish)"],
  gatilho:["Rhinecanthus aculeatus (picasso, picasso trigger)", "Odonus niger (niger, niger trigger)", "Balistoides conspicillum (clown trigger, gatilho-palhaço)", "Xanthichthys", "Balistapus undulatus (gatilho-ondulado, undulate trigger)", "Xanthichthys auromarginatus (bluechin trigger)", "Melichthys niger (cangulo-preto, black durgon)", "Melichthys vidua (pinktail trigger)", "Balistes vetula (cangulo-rei, queen trigger)", "Rhinecanthus assasi (picasso-árabe, assasi trigger)", "Acreichthys tomentosus (peixe-lima come-aiptasia, aiptasia eating filefish)", "Oxymonacanthus longirostris (peixe-lima de pintas laranja, orange spotted filefish)"],
  leao:["Pterois volitans (peixe-leão, lionfish)", "Dendrochirus (peixe-leão-anão, dwarf lionfish)", "Pteropterus radiatus (peixe-leão-radiata, radiata lionfish)", "Pteropterus antennatus (peixe-leão-antennata, antennata lionfish)", "Dendrochirus zebra (peixe-leão-zebra, zebra dwarf lionfish)", "Taenianotus triacanthus (peixe-folha, leaf scorpionfish)", "Scorpaena plumieri (peixe-escorpião, mangangá, spotted scorpionfish)"],
  cavalo:["Hippocampus reidi (cavalo-marinho, longsnout seahorse)", "Hippocampus erectus (cavalo-marinho, lined seahorse)", "Doryrhamphus excisus (blue striped pipefish, peixe-cachimbo-azul)", "Doryrhamphus janssi (janss pipefish)", "Dunckerocampus dactyliophorus (banded pipefish)", "Hippocampus kuda (cavalo-marinho, yellow seahorse)"],
  gaviao:["Oxycirrhites typus (longnose hawkfish, peixe-gavião-bicudo)", "Neocirrhites armatus (flame hawkfish, peixe-gavião-vermelho)", "Cirrhitichthys (peixe-gavião, hawkfish)", "Cirrhitichthys falco (falco hawkfish)", "Paracirrhites arcatus (arc-eye hawkfish)", "Paracirrhites forsteri (freckled hawkfish)", "Amblycirrhitus pinos (redspotted hawkfish)"],
  moreia:["Gymnothorax (moreia, moray eel)", "Echidna nebulosa (moreia-floco-de-neve, snowflake moray)", "Gymnomuraena zebra (moreia-zebra, zebra moray)", "Gymnothorax funebris (moreia-verde, green moray)", "Gymnothorax moringa (moreia-pintada, spotted moray)", "Rhinomuraena quaesita (moreia-fita, ribbon eel)", "Heteroconger (enguia-de-jardim, garden eel)"],
  peixe_outros:["Siganus vulpinus (foxface, peixe-coelho)", "Opistognathus aurifrons (jawfish, yellowhead jawfish)", "Zanclus cornutus (ídolo-mouro, ídolo-mourisco, moorish idol)", "Siganus unimaculatus (foxface de uma mancha, onespot foxface)", "Calloplesiops altivelis (marine betta, comet)", "Opistognathus rosenblatti (jawfish azul, blue spotted jawfish)", "Holocentrus adscensionis (jaguareçá, squirrelfish)", "Myripristis jacobus (soldado, blackbar soldierfish)", "Platax (peixe-morcego, batfish)", "Cephalopholis miniata (garoupa-miniata, coral grouper)", "Liopropoma rubre (peppermint basslet)", "Eques lanceolatus (jackknife fish)", "Pareques acuminatus (high hat)", "Antennarius (peixe-sapo, frogfish)"],
  camarao:["Lysmata amboinensis (cleaner, camarão-limpador, skunk cleaner shrimp)", "Lysmata debelius (fire shrimp, camarão-sangue, blood red shrimp)", "Lysmata wurdemanni (peppermint, camarão-bailarino)", "Lysmata boggessi (peppermint)", "Lysmata ankeri (peppermint)", "Stenopus hispidus (stenopus, camarão-boxeador, coral banded shrimp)", "Stenopus scutellatus (stenopus gold, golden coral banded shrimp)", "Stenopus tenuirostris (stenopus blue, blue boxer shrimp)", "Ancylomenes pedersoni (camarão-pederson, pederson cleaner shrimp)", "Periclimenes yucatanicus (camarão-anêmona, spotted cleaner shrimp)", "Thor amboinensis (sexy shrimp, camarão-sexy)", "Hymenocera picta (camarão-arlequim, harlequin shrimp)", "Saron marmoratus (camarão-mármore, marble shrimp)", "Rhynchocinetes durbanensis (camarão-camelo, camel shrimp)", "Gnathophyllum americanum (camarão-abelha, bumblebee shrimp)", "Alpheus (camarão-pistola, pistol shrimp)", "Lysmata grabhami (cleaner atlântico, atlantic cleaner shrimp)"],
  caranguejo:["Clibanarius tricolor (paguro pata azul, blue leg hermit)", "Calcinus", "Calcinus laevimanus (paguro zebra, zebra hermit)", "Paguristes", "Paguristes cadenati (paguro pata vermelha, scarlet hermit)", "Mithraculus sculptus (caranguejo-esmeralda, emerald crab)", "Maguimithrax spinosissimus (caranguejo-rei, king crab)", "Stenorhynchus seticornis (caranguejo-aranha, caranguejo-flecha, arrow crab)", "Lybia tessellata (caranguejo pom-pom, boxer crab)", "Trapezia (caranguejo-do-coral, guard crab)", "Percnon gibbesi (sally lightfoot)", "Neopetrolisthes (caranguejo-porcelana, porcelain crab)", "Clibanarius sp. (paguro pata amarela, yellow leg hermit)", "Calcinus elegans (paguro elegans, electric blue hermit)", "Camposcia retusa (caranguejo-decorador, decorator crab)"],
  caramujo:["Trochus", "Turbo", "Tectus", "Cerithium", "Nassarius", "Astraea", "Strombus", "Conomurex luhuanus", "Nerita", "Stomatella", "Haliotis (abalone)", "Cypraea (cauri)", "Tegula"],
  ourico:["Mespilia globulus (ouriço tuxedo, tuxedo urchin)", "Tripneustes (ouriço-coletor, collector urchin)", "Echinometra", "Echinometra lucunter (ouriço-preto, rock boring urchin)", "Lytechinus variegatus (ouriço-verde, variegated urchin)", "Eucidaris tribuloides (ouriço-lápis, pencil urchin)", "Diadema (ouriço-de-espinho-longo, long spine urchin)", "Salmacis"],
  estrela:["Fromia", "Linckia", "Linckia laevigata (estrela-azul, blue linckia)", "Archaster", "Archaster typicus (sand sifting, estrela-da-areia)", "Protoreaster nodosus (estrela-chocolate, chocolate chip star)", "Echinaster", "Ofiúro", "Ophiarachna incrassata (ofiúro-verde, green brittle star)", "Ophioderma (ofiúro)", "Ophiolepis superba (ofiúro-listrado, banded brittle star)"],
  pepino:["Holothuria", "Holothuria atra (pepino-preto, black sea cucumber)", "Holothuria grisea (pepino-cinza, grey sea cucumber)", "Holothuria edulis (pepino rosa e preto, pink and black sea cucumber)", "Holothuria hilla (pepino-tigre, tiger tail sea cucumber)", "Holothuria leucospilota (pepino-preto-comprido, white threads sea cucumber)", "Holothuria floridana (florida sea cucumber)", "Holothuria mexicana (donkey dung sea cucumber)", "Isostichopus badionotus (pepino chocolate chip, chocolate chip sea cucumber)", "Stichopus chloronotus (pepino verde, greenfish)", "Stichopus herrmanni (curryfish)", "Bohadschia argus (pepino-leopardo, leopard sea cucumber)", "Actinopyga agassizii (five-toothed sea cucumber)", "Thelenota ananas (pepino-abacaxi, prickly redfish)", "Afrocucumis africana (pepino-preto-anão, dwarf black sea cucumber)", "Pentacta anceps (pepino-cacto, cactus sea cucumber)", "Pseudocolochirus", "Pseudocolochirus violaceus (maçã-do-mar, sea apple)", "Colochirus robustus (pepino-amarelo, yellow sea cucumber)", "Colochirus quadrangularis (pepino-espinhoso-vermelho, thorny sea cucumber)", "Synapta", "Euapta lappa (pepino-serpente, medusa worm)", "Synaptula lamperti (pepino-esponja, sponge sea cucumber)"],
  molusco:["Tridacna maxima", "Tridacna crocea", "Tridacna squamosa", "Tridacna derasa", "Hippopus hippopus", "Ctenoides scaber (flame scallop, vieira-de-fogo)"],
  inv_outros:["Esponja", "Verme espanador (Sabellidae)", "Sabellastarte spectabilis (feather duster havaiano)", "Sabellastarte magnifica (feather duster gigante)", "Bispira (feather duster social)", "Protula (coconut, coco worm)", "Spirobranchus (christmas tree, árvore-de-natal)", "Tunicado", "Berghia (nudibrânquio, come aiptasia)", "Elysia crispata (lesma-alface, lettuce sea slug)", "Aplysia (lebre-do-mar, sea hare)", "Lysiosquilla (tamarutaca, mantis shrimp)", "Octopus (polvo)", "Copépodes", "Anfípodes", "Cassiopea (medusa-invertida, upside down jellyfish)"],
  anemona:["Entacmaea quadricolor (BTA, BBT, anêmona-bolha)", "Radianthus magnifica (magnifica, ritteri)", "Radianthus crispa (sebae)", "Heteractis aurora (aurora, beaded anemone)", "Radianthus malu (malu, delicate anemone)", "Stichodactyla gigantea (carpet)", "Stichodactyla haddoni (carpet)", "Stichodactyla mertensii (carpet)", "Cryptodendrum adhaesivum (anêmona-pizza, pizza anemone)", "Radianthus doreensis (LTA)", "Phymanthus (rock flower, flor-de-rocha)", "Phymanthus crucifer (rock flower, flor-de-rocha)", "Condylactis gigantea (condylactis, condy, anêmona-gigante)", "Bartholomea annulata (curlicue, anêmona-saca-rolha)", "Cerianthus (anêmona-tubo, tube anemone)"],
  macroalga:["Chaetomorpha (chaeto, spaghetti algae)", "Caulerpa", "Caulerpa prolifera", "Caulerpa racemosa (caulerpa uva, sea grapes)", "Caulerpa taxifolia", "Caulerpa serrulata", "Halimeda", "Gracilaria", "Agardhiella", "Ulva (alface-do-mar, sea lettuce)", "Botryocladia (botryo, red grape algae)", "Halymenia (dragon's breath, bafo-de-dragão)", "Codium", "Sargassum", "Padina", "Penicillus (pincel, shaving brush)", "Udotea (leque, mermaid's fan)", "Rhipocephalus", "Acetabularia", "Galaxaura"]
};
const OLD_GROUP = {Zoanthus:["zoa","Zoanthus"],Palythoa:["zoa","Palythoa"],Mushroom:["mush",""],Ricordea:["mush","Ricordea florida"],Soft:["soft",""],LPS:["lps",""]};
const SPECIES_OLD = {"Australophyllia": "Australophyllia wilsoni (wilsoni, aussie wilsoni)", "Symphyllia wilsoni": "Australophyllia wilsoni (wilsoni, aussie wilsoni)", "Ofiúro (serpente)": "Ofiúro", "Ophioderma": "Ophioderma (ofiúro)", "Euphyllia yaeyamaensis (frogspawn yaeyamaensis)": "Fimbriaphyllia yaeyamaensis (frogspawn yaeyamaensis, octospawn)", "Amplexidiscus": "Amplexidiscus fenestrafer (elephant ear)", "Sarcophyton (toadstool)": "Sarcophyton (toadstool leather, couro)", "Clavularia (clove polyps)": "Clavularia (cloves)", "Fungia / plate": "Fungia (plate)", "Trachyphyllia (open brain)": "Trachyphyllia (trachy)", "Tubastraea (sun coral)": "Tubastraea (coral-sol)", "Premnas biaculeatus (maroon)": "Amphiprion biaculeatus (palhaço-marrom)", "Paracanthurus hepatus (blue tang)": "Paracanthurus hepatus (blue tang, cirurgião-patela)", "Ctenochaetus (kole)": "Ctenochaetus (kole tang)", "Salarias fasciatus (lawnmower)": "Salarias fasciatus (lawnmower blenny)", "Cirrhilabrus (fairy)": "Cirrhilabrus (fairy wrasse)", "Paracheilinus (flasher)": "Paracheilinus (flasher wrasse)", "Pterapogon kauderni (Banggai)": "Pterapogon kauderni (cardinal-de-banggai, banggai cardinal)", "Centropyge loricula (flame)": "Centropyge loriculus (flame angel, anjo-chama)", "Lysmata debelius (fire shrimp)": "Lysmata debelius (fire shrimp, camarão-sangue, blood red shrimp)", "Lysmata wurdemanni (peppermint)": "Lysmata wurdemanni (peppermint, camarão-bailarino)", "Entacmaea quadricolor (BTA)": "Entacmaea quadricolor (BTA, BBT, anêmona-bolha)", "Halymenia (dragon's breath)": "Halymenia (dragon's breath, bafo-de-dragão)", "Amphiprion ocellaris": "Amphiprion ocellaris (palhaço-ocellaris)", "Amphiprion percula": "Amphiprion percula (palhaço-percula)", "Amphiprion clarkii": "Amphiprion clarkii (palhaço-clarkii)", "Amphiprion frenatus": "Amphiprion frenatus (palhaço-tomate)", "Amphiprion melanopus": "Amphiprion melanopus (palhaço-canela)", "Zebrasoma xanthurum": "Zebrasoma xanthurum (purple tang)", "Zebrasoma veliferum": "Zebrasoma velifer (sailfin tang)", "Acanthurus leucosternon": "Acanthurus leucosternon (powder blue)", "Pseudocheilinus hexataenia": "Pseudocheilinus hexataenia (six line, bodião-seis-listras)", "Sphaeramia nematoptera (pijama)": "Sphaeramia nematoptera (cardinal-pijama, pajama cardinal)", "Synchiropus splendidus": "Synchiropus splendidus (mandarim, mandarin)", "Synchiropus picturatus": "Synchiropus picturatus (mandarim pintado, spotted mandarin)", "Lysmata amboinensis (limpador)": "Lysmata amboinensis (cleaner, camarão-limpador, skunk cleaner shrimp)", "Stenopus hispidus": "Stenopus hispidus (stenopus, camarão-boxeador, coral banded shrimp)", "Clibanarius tricolor": "Clibanarius tricolor (paguro pata azul, blue leg hermit)", "Mespilia globulus": "Mespilia globulus (ouriço tuxedo, tuxedo urchin)", "Heteractis magnifica": "Radianthus magnifica (magnifica, ritteri)", "Heteractis crispa": "Radianthus crispa (sebae)", "Stichodactyla gigantea": "Stichodactyla gigantea (carpet)", "Stichodactyla haddoni": "Stichodactyla haddoni (carpet)", "Macrodactyla doreensis": "Radianthus doreensis (LTA)", "Chaetomorpha": "Chaetomorpha (chaeto, spaghetti algae)", "Ulva": "Ulva (alface-do-mar, sea lettuce)", "Botryocladia": "Botryocladia (botryo, red grape algae)", "Sarcophyton (coral-couro)": "Sarcophyton (toadstool leather, couro)", "Sinularia dura (orelha-de-elefante)": "Sinularia brassica (cabbage leather)", "Cladiella (couve-flor)": "Cladiella (colt leather)", "Capnella (árvore-do-quênia)": "Capnella (kenya tree)", "Heteroxenia (xênia-pulsante)": "Heteroxenia (xenia pulsante)", "Clavularia (pólipo-cravo)": "Clavularia (cloves)", "Briareum (pólipo-estrela-verde)": "Briareum (GSP)", "Pachyclavularia (pólipo-estrela)": "Briareum (GSP)", "Erythropodium (pólipo-de-couro)": "Erythropodium", "Tubipora (coral-órgão)": "Tubipora", "Euphyllia (tocha, martelo, ovas)": "Euphyllia (torch)", "Euphyllia ancora (martelo)": "Fimbriaphyllia ancora (hammer)", "Euphyllia glabrescens (tocha)": "Euphyllia glabrescens (torch)", "Euphyllia divisa (ovas)": "Fimbriaphyllia divisa (frogspawn)", "Euphyllia paradivisa": "Fimbriaphyllia paradivisa (frogspawn)", "Micromussa (acan)": "Micromussa (acan lord)", "Platygyra (coral-cérebro)": "Platygyra (brain)", "Caulastrea (coral-trompete)": "Caulastraea (trumpet, candy cane)", "Fungia (coral-prato)": "Fungia (plate)", "Heliofungia (fungia-de-tentáculos)": "Heliofungia (plate de tentáculo longo)", "Trachyphyllia (cérebro-aberto)": "Trachyphyllia (trachy)", "Catalaphyllia (coral-elegância)": "Catalaphyllia (elegance)", "Plerogyra (coral-bolha)": "Plerogyra (bubble)", "Physogyra (coral-pérola)": "Physogyra", "Goniopora (flor-de-vaso)": "Goniopora", "Montipora capricornis (montipora-placa)": "Montipora capricornis (monti cap)", "Seriatopora (ninho-de-pássaro)": "Seriatopora (birdsnest)", "Rhodactis inchoata (cogumelo-peludo)": "Rhodactis inchoata (hairy mushroom)", "Amplexidiscus fenestrafer (cogumelo-elefante)": "Amplexidiscus fenestrafer (elephant ear)", "Discosoma": "Discosoma (mushroom)", "Acanthastrea": "Acanthastrea (acan)", "Blastomussa": "Blastomussa (blasto)", "Lobophyllia": "Lobophyllia (lobo)", "Scolymia": "Scolymia (scoly)", "Stylophora": "Stylophora (stylo)", "Entacmaea quadricolor (anêmona-bolha)": "Entacmaea quadricolor (BTA, BBT, anêmona-bolha)", "Heteractis magnifica (anêmona-magnífica)": "Radianthus magnifica (magnifica, ritteri)", "Heteractis crispa (anêmona-sebae)": "Radianthus crispa (sebae)", "Stichodactyla gigantea (anêmona-tapete)": "Stichodactyla gigantea (carpet)", "Stichodactyla haddoni (anêmona-tapete)": "Stichodactyla haddoni (carpet)", "Stichodactyla mertensii": "Stichodactyla mertensii (carpet)", "Macrodactyla doreensis (anêmona-de-tentáculos-longos)": "Radianthus doreensis (LTA)", "Phymanthus (anêmona-flor-de-rocha)": "Phymanthus (rock flower, flor-de-rocha)", "Epicystis crucifer (anêmona-flor-de-rocha)": "Phymanthus crucifer (rock flower, flor-de-rocha)", "Bartholomea annulata (anêmona-saca-rolha)": "Bartholomea annulata (curlicue, anêmona-saca-rolha)", "Zebrasoma flavescens (cirurgião-amarelo)": "Zebrasoma flavescens (yellow tang)", "Zebrasoma scopas (cirurgião-marrom)": "Zebrasoma scopas (scopas tang)", "Zebrasoma xanthurum (cirurgião-roxo)": "Zebrasoma xanthurum (purple tang)", "Zebrasoma veliferum (cirurgião-vela)": "Zebrasoma velifer (sailfin tang)", "Acanthurus leucosternon (cirurgião-pó-azul)": "Acanthurus leucosternon (powder blue)", "Acanthurus lineatus (cirurgião-palhaço)": "Acanthurus lineatus (clown tang)", "Acanthurus pyroferus (cirurgião-chocolate)": "Acanthurus pyroferus (chocolate tang)", "Naso lituratus (cirurgião-unicórnio)": "Naso lituratus (naso tang)", "Ctenochaetus (cirurgião-kole)": "Ctenochaetus (kole tang)", "Elacatinus oceanops (gobi-neon)": "Elacatinus oceanops (neon goby)", "Cryptocentrus cinctus (gobi-amarelo)": "Cryptocentrus cinctus (yellow watchman, goby amarelo)", "Signigobius biocellatus (gobi-sinalizador)": "Signigobius biocellatus (signal goby)", "Valenciennea strigata (gobi-cabeça-dourada)": "Valenciennea strigata (goby cabeça dourada)", "Nemateleotris magnifica (peixe-fogo)": "Nemateleotris magnifica (firefish)", "Nemateleotris decora (peixe-fogo-roxo)": "Nemateleotris decora (firefish roxo)", "Gobiodon okinawae (gobi-amarelo-do-coral)": "Gobiodon okinawae (goby yellow coral, clown goby)", "Salarias fasciatus (blênio-comedor-de-algas)": "Salarias fasciatus (lawnmower blenny)", "Ecsenius bicolor (blênio-bicolor)": "Ecsenius bicolor (blenny bicolor)", "Ecsenius midas (blênio-midas)": "Ecsenius midas (midas blenny)", "Cirrhilabrus (bodião-fada)": "Cirrhilabrus (fairy wrasse)", "Paracheilinus (bodião-flasher)": "Paracheilinus (flasher wrasse)", "Pseudocheilinus hexataenia (bodião-seis-listras)": "Pseudocheilinus hexataenia (six line, bodião-seis-listras)", "Halichoeres chrysus (bodião-amarelo)": "Halichoeres chrysus (wrasse amarelo, yellow coris)", "Thalassoma lunare (bodião-lua)": "Thalassoma lunare (lunare, moon wrasse)", "Labroides dimidiatus (bodião-limpador)": "Labroides dimidiatus (bodião limpador, cleaner wrasse)", "Chromis cyanea (chromis-azul)": "Azurina cyanea (chromis azul, blue chromis)", "Pseudochromis paccagnellae (dottyback-bicolor)": "Pictichromis paccagnellae (royal dottyback, dottyback-bicolor)", "Pictichromis porphyrea (dottyback-magenta)": "Pictichromis porphyrea (magenta dottyback, dottyback-magenta)", "Ostorhinchus cyanosoma (cardinal-de-listras-laranja)": "Ostorhinchus cyanosoma (cardinal listrado, orange-lined cardinal)", "Centropyge loricula (anjo-chama)": "Centropyge loriculus (flame angel, anjo-chama)", "Centropyge argi (anjo-querubim)": "Centropyge argi (cherub, anjo-querubim)", "Centropyge acanthops (anjo-africano)": "Centropyge acanthops (anjo africano, african flameback)", "Centropyge bicolor (anjo-bicolor)": "Centropyge bicolor (anjo bicolor, bicolor angel)", "Chelmon rostratus (borboleta-bico-de-cobre)": "Chelmon rostratus (copperband, borboleta-bico-de-cobre)", "Forcipiger flavissimus (borboleta-bicuda)": "Forcipiger flavissimus (borboleta bicuda, longnose butterflyfish)", "Siganus vulpinus (peixe-raposa)": "Siganus vulpinus (foxface, peixe-coelho)", "Opistognathus aurifrons (peixe-mandíbula)": "Opistognathus aurifrons (jawfish, yellowhead jawfish)", "Oxycirrhites typus (gavião-de-nariz-longo)": "Oxycirrhites typus (longnose hawkfish, peixe-gavião-bicudo)", "Neocirrhites armatus (gavião-vermelho)": "Neocirrhites armatus (flame hawkfish, peixe-gavião-vermelho)", "Cirrhitichthys (peixe-gavião)": "Cirrhitichthys (peixe-gavião, hawkfish)", "Rhinecanthus aculeatus (peixe-porco-picasso)": "Rhinecanthus aculeatus (picasso, picasso trigger)", "Odonus niger (peixe-porco-azul)": "Odonus niger (niger, niger trigger)", "Balistoides conspicillum (peixe-porco-palhaço)": "Balistoides conspicillum (clown trigger, gatilho-palhaço)", "Pterois volitans (peixe-leão)": "Pterois volitans (peixe-leão, lionfish)", "Stenopus hispidus (camarão-boxeador)": "Stenopus hispidus (stenopus, camarão-boxeador, coral banded shrimp)", "Stenopus tenuirostris (stenopus-azul)": "Stenopus tenuirostris (stenopus blue, blue boxer shrimp)", "Stenopus scutellatus (stenopus-gold)": "Stenopus scutellatus (stenopus gold, golden coral banded shrimp)", "Thor amboinensis (camarão-sexy)": "Thor amboinensis (sexy shrimp, camarão-sexy)", "Hymenocera picta (camarão-arlequim)": "Hymenocera picta (camarão-arlequim, harlequin shrimp)", "Rhynchocinetes durbanensis (camarão-camelo)": "Rhynchocinetes durbanensis (camarão-camelo, camel shrimp)", "Lysmata debelius (camarão-sangue)": "Lysmata debelius (fire shrimp, camarão-sangue, blood red shrimp)", "Lysmata amboinensis (camarão-limpador)": "Lysmata amboinensis (cleaner, camarão-limpador, skunk cleaner shrimp)", "Lybia tessellata (caranguejo-boxeador)": "Lybia tessellata (caranguejo pom-pom, boxer crab)", "Neopetrolisthes (caranguejo-porcelana)": "Neopetrolisthes (caranguejo-porcelana, porcelain crab)", "Mithraculus sculptus (caranguejo-esmeralda)": "Mithraculus sculptus (caranguejo-esmeralda, emerald crab)", "Spirobranchus (verme-árvore-de-natal)": "Spirobranchus (christmas tree, árvore-de-natal)", "Ctenoides scaber (vieira-flamejante)": "Ctenoides scaber (flame scallop, vieira-de-fogo)", "Berghia (nudibrânquio-come-aiptasia)": "Berghia (nudibrânquio, come aiptasia)", "Caulerpa racemosa (uva-do-mar)": "Caulerpa racemosa (caulerpa uva, sea grapes)", "Botryocladia (uva-vermelha)": "Botryocladia (botryo, red grape algae)", "Penicillus (pincel-de-netuno)": "Penicillus (pincel, shaving brush)", "Acetabularia (guarda-chuva-de-sereia)": "Acetabularia", "Sarcophyton (toadstool, couro)": "Sarcophyton (toadstool leather, couro)", "Sinularia": "Sinularia (finger leather)", "Sinularia dura (cabbage)": "Sinularia brassica (cabbage leather)", "Lobophytum": "Lobophytum (devil's hand leather)", "Cladiella (colt)": "Cladiella (colt leather)", "Klyxum": "Klyxum (colt leather)", "Sarcophyton elegans": "Sarcophyton elegans (yellow leather)", "Caulastrea (candy cane)": "Caulastraea (trumpet, candy cane)", "Goniopora (flowerpot)": "Goniopora", "Cynarina (cynarina)": "Cynarina", "Physogyra (pearl bubble)": "Physogyra", "Hydnophora rigida (horn coral)": "Hydnophora rigida", "Tubipora (organ pipe)": "Tubipora", "Mespilia globulus (ouriço-bola)": "Mespilia globulus (ouriço tuxedo, tuxedo urchin)", "Fungia": "Fungia (plate)", "Heliofungia": "Heliofungia (plate de tentáculo longo)", "Cryptocentrus cinctus (goby amarelo)": "Cryptocentrus cinctus (yellow watchman, goby amarelo)", "Valenciennea puellaris": "Valenciennea puellaris (sleeper laranja)", "Amblyeleotris randalli": "Amblyeleotris randalli (randalli goby)", "Stonogobiops nematodes": "Stonogobiops nematodes (hi-fin goby)", "Koumansetta rainfordi": "Koumansetta rainfordi (rainford goby)", "Meiacanthus grammistes": "Meiacanthus grammistes (fang blenny listrado)", "Ptereleotris": "Ptereleotris (dartfish)", "Zebrasoma desjardinii": "Zebrasoma desjardinii (desjardini tang)", "Paracanthurus hepatus (cirurgião-patela)": "Paracanthurus hepatus (blue tang, cirurgião-patela)", "Acanthurus japonicus": "Acanthurus japonicus (japonicus tang)", "Acanthurus coeruleus (cirurgião-azul)": "Acanthurus coeruleus (blue tang atlântico, cirurgião-azul)", "Acanthurus chirurgus": "Acanthurus chirurgus (cirurgião-doutor)", "Acanthurus bahianus": "Acanthurus bahianus (cirurgião-barbeiro)", "Acanthurus sohal": "Acanthurus sohal (sohal tang)", "Acanthurus nigricans": "Acanthurus nigricans (gold rim tang)", "Gobiodon okinawae (clown goby)": "Gobiodon okinawae (goby yellow coral, clown goby)", "Gobiodon histrio (clown goby verde)": "Gobiodon histrio (green coral goby, clown goby verde)", "Archaster typicus (estrela-da-areia)": "Archaster typicus (sand sifting, estrela-da-areia)", "Entacmaea quadricolor (BTA, anêmona-bolha)": "Entacmaea quadricolor (BTA, BBT, anêmona-bolha)", "Synchiropus splendidus (mandarim)": "Synchiropus splendidus (mandarim, mandarin)", "Synchiropus picturatus (mandarim-pintado)": "Synchiropus picturatus (mandarim pintado, spotted mandarin)", "Synchiropus ocellatus": "Synchiropus ocellatus (scooter)", "Clibanarius tricolor (ermitão-pata-azul)": "Clibanarius tricolor (paguro pata azul, blue leg hermit)", "Calcinus laevimanus (ermitão-zebra)": "Calcinus laevimanus (paguro zebra, zebra hermit)", "Paguristes cadenati (ermitão-pata-vermelha)": "Paguristes cadenati (paguro pata vermelha, scarlet hermit)", "Chromis viridis": "Chromis viridis (chromis verde, green chromis)", "Chromis cyanea (chromis azul)": "Azurina cyanea (chromis azul, blue chromis)", "Chrysiptera parasema": "Chrysiptera parasema (donzela-azul-de-cauda-amarela, yellowtail blue damsel)", "Chrysiptera cyanea": "Chrysiptera cyanea (donzela-azul, blue devil)", "Chrysiptera hemicyanea": "Chrysiptera hemicyanea (donzela azul e amarela, azure damsel)", "Chrysiptera taupou": "Chrysiptera taupou (donzela-taupou, south seas devil)", "Chrysiptera springeri": "Chrysiptera springeri (donzela-springeri, springer's damsel)", "Dascyllus aruanus (dominó-listrado)": "Dascyllus aruanus (dominó-listrado, humbug damsel)", "Dascyllus trimaculatus (dominó)": "Dascyllus trimaculatus (dominó, domino damsel)", "Dascyllus melanurus": "Dascyllus melanurus (dominó-de-cauda-preta, blacktail humbug)", "Pomacentrus alleni": "Pomacentrus alleni (donzela-alleni, allen's damsel)", "Neoglyphidodon oxyodon": "Neoglyphidodon oxyodon (donzela-neon, blue velvet damsel)", "Abudefduf saxatilis (sargentinho)": "Abudefduf saxatilis (sargentinho, sergeant major)", "Microspathodon chrysurus (donzela-de-cauda-amarela)": "Microspathodon chrysurus (donzela-de-cauda-amarela, jewel damsel)", "Pseudanthias squamipinnis": "Pseudanthias squamipinnis (anthias-lira, lyretail anthias)", "Pseudanthias dispar": "Nemanthias dispar (anthias-dispar, dispar anthias)", "Pseudanthias bicolor": "Nemanthias bicolor (anthias-bicolor, bicolor anthias)", "Pseudanthias evansi": "Mirolabrichthys evansi (anthias-evansi, yellowback anthias)", "Pseudanthias pleurotaenia": "Pseudanthias pleurotaenia (anthias-quadrado, square spot anthias)", "Serranocirrhitus latus": "Serranocirrhitus latus (anthias-sunburst, sunburst anthias)", "Gramma loreto": "Gramma loreto (royal gramma, grama-real)", "Gramma brasiliensis": "Gramma brasiliensis (grama-brasileiro, brazilian gramma)", "Pseudochromis fridmani": "Pseudochromis fridmani (fridmani, orchid dottyback)", "Pseudochromis aldabraensis": "Pseudochromis aldabraensis (neon dottyback)", "Pseudochromis springeri": "Pseudochromis springeri (springeri, springer's dottyback)", "Pseudochromis paccagnellae (royal dottyback)": "Pictichromis paccagnellae (royal dottyback, dottyback-bicolor)", "Pictichromis porphyrea (magenta dottyback)": "Pictichromis porphyrea (magenta dottyback, dottyback-magenta)", "Pterapogon kauderni (cardinal-de-banggai)": "Pterapogon kauderni (cardinal-de-banggai, banggai cardinal)", "Sphaeramia nematoptera (cardinal-pijama)": "Sphaeramia nematoptera (cardinal-pijama, pajama cardinal)", "Zoramia leptacantha": "Zoramia leptacanthus (threadfin cardinal)", "Ostorhinchus cyanosoma (cardinal listrado)": "Ostorhinchus cyanosoma (cardinal listrado, orange-lined cardinal)", "Centropyge loricula (flame angel)": "Centropyge loriculus (flame angel, anjo-chama)", "Centropyge bispinosa": "Centropyge bispinosa (coral beauty, anjo-coral)", "Centropyge argi (cherub)": "Centropyge argi (cherub, anjo-querubim)", "Centropyge acanthops (anjo africano)": "Centropyge acanthops (anjo africano, african flameback)", "Centropyge bicolor (anjo bicolor)": "Centropyge bicolor (anjo bicolor, bicolor angel)", "Centropyge eibli": "Centropyge eibli (anjo-eibli, eibli angel)", "Centropyge ferrugata": "Centropyge ferrugata (anjo-ferrugem, rusty angel)", "Centropyge heraldi": "Centropyge heraldi (anjo-amarelo, herald's angel)", "Centropyge potteri": "Centropyge potteri (anjo-potteri, potter's angel)", "Centropyge vrolikii": "Centropyge vrolikii (anjo-pérola, pearlscale angel)", "Pomacanthus imperator (anjo-imperador)": "Pomacanthus imperator (anjo-imperador, emperor angel)", "Pomacanthus navarchus": "Pomacanthus navarchus (anjo-majestoso, majestic angel)", "Pomacanthus paru (paru)": "Pomacanthus paru (paru, anjo-francês, french angel)", "Pomacanthus arcuatus (frade)": "Pomacanthus arcuatus (frade, gray angel)", "Holacanthus ciliaris (anjo-rainha)": "Holacanthus ciliaris (anjo-rainha, queen angel)", "Holacanthus tricolor (tricolor)": "Holacanthus tricolor (tricolor, anjo-tricolor, rock beauty)", "Genicanthus": "Genicanthus (anjo-lira, swallowtail angel)", "Chaetodon striatus (peixe-borboleta)": "Chaetodon striatus (peixe-borboleta, banded butterflyfish)", "Chaetodon ocellatus": "Chaetodon ocellatus (borboleta-ocelada, spotfin butterflyfish)", "Chaetodon auriga": "Chaetodon auriga (borboleta-auriga, threadfin butterflyfish)", "Chelmon rostratus (copperband)": "Chelmon rostratus (copperband, borboleta-bico-de-cobre)", "Forcipiger flavissimus (borboleta bicuda)": "Forcipiger flavissimus (borboleta bicuda, longnose butterflyfish)", "Heniochus acuminatus (peixe-bandeira)": "Heniochus acuminatus (peixe-bandeira, heniochus, bannerfish)", "Canthigaster valentini (baiacu-valentini)": "Canthigaster valentini (baiacu-valentini, valentini puffer)", "Arothron": "Arothron (baiacu, puffer)", "Diodon (baiacu-de-espinho)": "Diodon (baiacu-de-espinho, porcupine puffer)", "Ostracion cubicus (peixe-cofre)": "Ostracion cubicum (peixe-cofre, yellow boxfish)", "Acanthostracion (peixe-vaca)": "Acanthostracion (peixe-vaca, cowfish)", "Rhinecanthus aculeatus (picasso)": "Rhinecanthus aculeatus (picasso, picasso trigger)", "Odonus niger (niger)": "Odonus niger (niger, niger trigger)", "Balistoides conspicillum (clown trigger)": "Balistoides conspicillum (clown trigger, gatilho-palhaço)", "Halichoeres chrysus (wrasse amarelo)": "Halichoeres chrysus (wrasse amarelo, yellow coris)", "Halichoeres melanurus": "Halichoeres melanurus (wrasse tailspot, hoeven's wrasse)", "Pseudocheilinus hexataenia (six line)": "Pseudocheilinus hexataenia (six line, bodião-seis-listras)", "Thalassoma lunare (lunare)": "Thalassoma lunare (lunare, moon wrasse)", "Coris gaimard": "Coris gaimard (coris gaimard, yellowtail coris)", "Macropharyngodon": "Macropharyngodon (leopard wrasse)", "Bodianus": "Bodianus (hogfish)", "Wetmorella": "Wetmorella (possum wrasse)", "Labroides dimidiatus (bodião limpador)": "Labroides dimidiatus (bodião limpador, cleaner wrasse)", "Siganus vulpinus (foxface)": "Siganus vulpinus (foxface, peixe-coelho)", "Dendrochirus (peixe-leão-anão)": "Dendrochirus (peixe-leão-anão, dwarf lionfish)", "Hippocampus reidi (cavalo-marinho)": "Hippocampus reidi (cavalo-marinho, longsnout seahorse)", "Hippocampus erectus (cavalo-marinho)": "Hippocampus erectus (cavalo-marinho, lined seahorse)", "Opistognathus aurifrons (jawfish)": "Opistognathus aurifrons (jawfish, yellowhead jawfish)", "Oxycirrhites typus (longnose hawkfish)": "Oxycirrhites typus (longnose hawkfish, peixe-gavião-bicudo)", "Neocirrhites armatus (flame hawkfish)": "Neocirrhites armatus (flame hawkfish, peixe-gavião-vermelho)", "Cirrhitichthys (hawkfish)": "Cirrhitichthys (peixe-gavião, hawkfish)", "Gymnothorax (moreia)": "Gymnothorax (moreia, moray eel)", "Doryrhamphus excisus (blue striped pipefish)": "Doryrhamphus excisus (blue striped pipefish, peixe-cachimbo-azul)", "Lysmata amboinensis (cleaner, camarão-limpador)": "Lysmata amboinensis (cleaner, camarão-limpador, skunk cleaner shrimp)", "Lysmata debelius (fire shrimp, camarão-sangue)": "Lysmata debelius (fire shrimp, camarão-sangue, blood red shrimp)", "Lysmata wurdemanni (camarão-bailarino)": "Lysmata wurdemanni (peppermint, camarão-bailarino)", "Lysmata boggessi": "Lysmata boggessi (peppermint)", "Lysmata ankeri": "Lysmata ankeri (peppermint)", "Stenopus hispidus (stenopus)": "Stenopus hispidus (stenopus, camarão-boxeador, coral banded shrimp)", "Stenopus scutellatus (stenopus gold)": "Stenopus scutellatus (stenopus gold, golden coral banded shrimp)", "Stenopus tenuirostris (stenopus blue)": "Stenopus tenuirostris (stenopus blue, blue boxer shrimp)", "Ancylomenes pedersoni": "Ancylomenes pedersoni (camarão-pederson, pederson cleaner shrimp)", "Periclimenes yucatanicus (camarão-anêmona)": "Periclimenes yucatanicus (camarão-anêmona, spotted cleaner shrimp)", "Thor amboinensis (sexy shrimp)": "Thor amboinensis (sexy shrimp, camarão-sexy)", "Hymenocera picta (harlequin)": "Hymenocera picta (camarão-arlequim, harlequin shrimp)", "Saron marmoratus (camarão-mármore)": "Saron marmoratus (camarão-mármore, marble shrimp)", "Rhynchocinetes durbanensis (camel shrimp)": "Rhynchocinetes durbanensis (camarão-camelo, camel shrimp)", "Gnathophyllum americanum (camarão-abelha)": "Gnathophyllum americanum (camarão-abelha, bumblebee shrimp)", "Alpheus (camarão-pistola)": "Alpheus (camarão-pistola, pistol shrimp)", "Clibanarius tricolor (paguro pata azul)": "Clibanarius tricolor (paguro pata azul, blue leg hermit)", "Calcinus laevimanus (paguro zebra)": "Calcinus laevimanus (paguro zebra, zebra hermit)", "Paguristes cadenati (paguro pata vermelha)": "Paguristes cadenati (paguro pata vermelha, scarlet hermit)", "Clibanarius sp. (paguro pata amarela)": "Clibanarius sp. (paguro pata amarela, yellow leg hermit)", "Mithraculus sculptus (esmeralda)": "Mithraculus sculptus (caranguejo-esmeralda, emerald crab)", "Maguimithrax spinosissimus (caranguejo-rei)": "Maguimithrax spinosissimus (caranguejo-rei, king crab)", "Stenorhynchus seticornis (caranguejo-flecha)": "Stenorhynchus seticornis (caranguejo-aranha, caranguejo-flecha, arrow crab)", "Lybia tessellata (pom-pom)": "Lybia tessellata (caranguejo pom-pom, boxer crab)", "Trapezia (caranguejo-do-coral)": "Trapezia (caranguejo-do-coral, guard crab)", "Percnon gibbesi": "Percnon gibbesi (sally lightfoot)", "Neopetrolisthes (porcelana)": "Neopetrolisthes (caranguejo-porcelana, porcelain crab)", "Mespilia globulus (ouriço tuxedo)": "Mespilia globulus (ouriço tuxedo, tuxedo urchin)", "Tripneustes": "Tripneustes (ouriço-coletor, collector urchin)", "Diadema": "Diadema (ouriço-de-espinho-longo, long spine urchin)", "Echinometra lucunter (ouriço-preto)": "Echinometra lucunter (ouriço-preto, rock boring urchin)", "Lytechinus variegatus (ouriço-verde)": "Lytechinus variegatus (ouriço-verde, variegated urchin)", "Eucidaris tribuloides (ouriço-lápis)": "Eucidaris tribuloides (ouriço-lápis, pencil urchin)", "Linckia laevigata (estrela-azul)": "Linckia laevigata (estrela-azul, blue linckia)", "Protoreaster nodosus (estrela-chocolate)": "Protoreaster nodosus (estrela-chocolate, chocolate chip star)", "Ophiarachna incrassata (ofiúro-verde)": "Ophiarachna incrassata (ofiúro-verde, green brittle star)", "Ophiolepis superba (ofiúro-listrado)": "Ophiolepis superba (ofiúro-listrado, banded brittle star)", "Holothuria atra (pepino-preto)": "Holothuria atra (pepino-preto, black sea cucumber)", "Holothuria grisea (pepino-cinza)": "Holothuria grisea (pepino-cinza, grey sea cucumber)", "Holothuria edulis (pepino rosa e preto)": "Holothuria edulis (pepino rosa e preto, pink and black sea cucumber)", "Holothuria hilla (pepino-tigre)": "Holothuria hilla (pepino-tigre, tiger tail sea cucumber)", "Holothuria leucospilota (pepino de pintas brancas)": "Holothuria leucospilota (pepino-preto-comprido, white threads sea cucumber)", "Holothuria floridana (pepino da Flórida)": "Holothuria floridana (florida sea cucumber)", "Holothuria mexicana (donkey dung)": "Holothuria mexicana (donkey dung sea cucumber)", "Isostichopus badionotus (chocolate chip)": "Isostichopus badionotus (pepino chocolate chip, chocolate chip sea cucumber)", "Stichopus chloronotus (pepino verde)": "Stichopus chloronotus (pepino verde, greenfish)", "Stichopus herrmanni (pepino curry)": "Stichopus herrmanni (curryfish)", "Bohadschia argus (pepino-leopardo)": "Bohadschia argus (pepino-leopardo, leopard sea cucumber)", "Actinopyga agassizii (pepino cinco dentes)": "Actinopyga agassizii (five-toothed sea cucumber)", "Thelenota ananas (pepino-abacaxi)": "Thelenota ananas (pepino-abacaxi, prickly redfish)", "Afrocucumis africana (pepino-preto-anão)": "Afrocucumis africana (pepino-preto-anão, dwarf black sea cucumber)", "Pentacta anceps (pepino-cacto)": "Pentacta anceps (pepino-cacto, cactus sea cucumber)", "Pseudocolochirus violaceus (sea apple)": "Pseudocolochirus violaceus (maçã-do-mar, sea apple)", "Colochirus robustus (pepino-amarelo)": "Colochirus robustus (pepino-amarelo, yellow sea cucumber)", "Colochirus quadrangularis (pepino de espinhos vermelho)": "Colochirus quadrangularis (pepino-espinhoso-vermelho, thorny sea cucumber)", "Euapta lappa (pepino-serpente)": "Euapta lappa (pepino-serpente, medusa worm)", "Synaptula lamperti (pepino-esponja)": "Synaptula lamperti (pepino-esponja, sponge sea cucumber)", "Ctenoides scaber (flame scallop)": "Ctenoides scaber (flame scallop, vieira-de-fogo)", "Lysiosquillina (tamarutaca)": "Lysiosquilla (tamarutaca, mantis shrimp)", "Elysia crispata (lesma-alface)": "Elysia crispata (lesma-alface, lettuce sea slug)", "Aplysia (lebre-do-mar)": "Aplysia (lebre-do-mar, sea hare)", "Spirobranchus (christmas tree)": "Spirobranchus (christmas tree, árvore-de-natal)", "Heteractis magnifica (magnifica)": "Radianthus magnifica (magnifica, ritteri)", "Heteractis aurora": "Heteractis aurora (aurora, beaded anemone)", "Heteractis malu": "Radianthus malu (malu, delicate anemone)", "Cryptodendrum adhaesivum": "Cryptodendrum adhaesivum (anêmona-pizza, pizza anemone)", "Condylactis gigantea": "Condylactis gigantea (condylactis, condy, anêmona-gigante)", "Bartholomea annulata (curlicue)": "Bartholomea annulata (curlicue, anêmona-saca-rolha)", "Cerianthus (anêmona-tubo)": "Cerianthus (anêmona-tubo, tube anemone)", "Phymanthus (rock flower)": "Phymanthus (rock flower, flor-de-rocha)", "Epicystis crucifer (rock flower)": "Phymanthus crucifer (rock flower, flor-de-rocha)", "Halymenia (bafo-de-dragão)": "Halymenia (dragon's breath, bafo-de-dragão)", "Caulerpa racemosa (caulerpa uva)": "Caulerpa racemosa (caulerpa uva, sea grapes)", "Ulva (alface-do-mar)": "Ulva (alface-do-mar, sea lettuce)", "Botryocladia (botryo)": "Botryocladia (botryo, red grape algae)", "Penicillus (pincel)": "Penicillus (pincel, shaving brush)", "Udotea (leque)": "Udotea (leque, mermaid's fan)", "Chaetomorpha (chaeto)": "Chaetomorpha (chaeto, spaghetti algae)", "Euphyllia ancora (hammer)": "Fimbriaphyllia ancora (hammer)", "Euphyllia divisa (frogspawn)": "Fimbriaphyllia divisa (frogspawn)", "Euphyllia paradivisa (frogspawn)": "Fimbriaphyllia paradivisa (frogspawn)", "Euphyllia yaeyamaensis (frogspawn yaeyamaensis, octospawn)": "Fimbriaphyllia yaeyamaensis (frogspawn yaeyamaensis, octospawn)", "Euphyllia sp. (frammer, frogspawn x hammer)": "Fimbriaphyllia sp. (frammer, frogspawn x hammer)", "Sinularia flexibilis (finger leather)": "Sclerophytum flexibile (finger leather)", "Sinularia asterolobata (leather)": "Sclerophytum asterolobatum (leather)", "Sinularia dura (cabbage leather)": "Sinularia brassica (cabbage leather)", "Acropora formosa": "Acropora muricata", "Blastomussa merletti (blasto)": "Blastomussa merleti (blasto)", "Caulastrea (trumpet, candy cane)": "Caulastraea (trumpet, candy cane)", "Heteractis magnifica (magnifica, ritteri)": "Radianthus magnifica (magnifica, ritteri)", "Heteractis crispa (sebae)": "Radianthus crispa (sebae)", "Heteractis malu (malu, delicate anemone)": "Radianthus malu (malu, delicate anemone)", "Macrodactyla doreensis (LTA)": "Radianthus doreensis (LTA)", "Epicystis crucifer (rock flower, flor-de-rocha)": "Phymanthus crucifer (rock flower, flor-de-rocha)", "Premnas biaculeatus (palhaço-marrom)": "Amphiprion biaculeatus (palhaço-marrom)", "Zebrasoma veliferum (sailfin tang)": "Zebrasoma velifer (sailfin tang)", "Chromis cyanea (chromis azul, blue chromis)": "Azurina cyanea (chromis azul, blue chromis)", "Chromis multilineata (chromis marrom, brown chromis)": "Azurina multilineata (chromis marrom, brown chromis)", "Pseudanthias dispar (anthias-dispar, dispar anthias)": "Nemanthias dispar (anthias-dispar, dispar anthias)", "Pseudanthias bicolor (anthias-bicolor, bicolor anthias)": "Nemanthias bicolor (anthias-bicolor, bicolor anthias)", "Pseudanthias evansi (anthias-evansi, yellowback anthias)": "Mirolabrichthys evansi (anthias-evansi, yellowback anthias)", "Pseudanthias tuka (anthias-roxo, purple queen anthias)": "Mirolabrichthys tuka (anthias-roxo, purple queen anthias)", "Pseudochromis paccagnellae (royal dottyback, dottyback-bicolor)": "Pictichromis paccagnellae (royal dottyback, dottyback-bicolor)", "Pseudochromis diadema (diadem dottyback)": "Pictichromis diadema (diadem dottyback)", "Zoramia leptacantha (threadfin cardinal)": "Zoramia leptacanthus (threadfin cardinal)", "Centropyge loricula (flame angel, anjo-chama)": "Centropyge loriculus (flame angel, anjo-chama)", "Ostracion cubicus (peixe-cofre, yellow boxfish)": "Ostracion cubicum (peixe-cofre, yellow boxfish)", "Pterois radiata (peixe-leão-radiata, radiata lionfish)": "Pteropterus radiatus (peixe-leão-radiata, radiata lionfish)", "Pterois antennata (peixe-leão-antennata, antennata lionfish)": "Pteropterus antennatus (peixe-leão-antennata, antennata lionfish)", "Equetus lanceolatus (jackknife fish)": "Eques lanceolatus (jackknife fish)", "Lysiosquillina (tamarutaca, mantis shrimp)": "Lysiosquilla (tamarutaca, mantis shrimp)", "Nephthea": "Litophyton", "Pachyclavularia (star polyps)": "Briareum (GSP)", "Symphyllia": "Lobophyllia (lobo)", "Wellsophyllia": "Trachyphyllia (trachy)", "Acropora prostrata": "Acropora millepora", "Acropora rosaria": "Acropora loripes", "Euphyllia (torch, hammer, frogspawn)": "Euphyllia (torch)"};
/* espécie do catálogo cadastrada num grupo "Outros" passa a aparecer no grupo certo (v1.73) */
let SP_GROUP=null; function spGroupOf(sp){ if(!SP_GROUP){ SP_GROUP={}; for(const g in SPECIES) SPECIES[g].forEach(x=>SP_GROUP[x]=g); } return SP_GROUP[sp]; }
function normCoral(c){ if(SPECIES_OLD[c.species]) c=Object.assign({},c,{species:SPECIES_OLD[c.species]}); { const gg=spGroupOf(c.species); if(gg&&gg!==c.group&&/outros$/.test(c.group||"")) c=Object.assign({},c,{group:gg}); } if(OLD_GROUP[c.group]){ const [g,sp]=OLD_GROUP[c.group]; c=Object.assign({},c,{group:g,species:c.species||sp}); } if(!GROUP_LABEL[c.group]) c=Object.assign({},c,{group:"outros"}); return c; }
function speciesField(prefix,attr,group,species,otherOpen){
  const list=(SPECIES[group]||[]).slice().sort(abc); const inList=list.includes(species); const other=otherOpen||(!!species&&!inList);
  return `<div class="field"><label for="${prefix}-sp">${tt("Espécie / gênero")}</label>
    <select id="${prefix}-sp" ${attr}="speciesSel"><option value="" ${!species&&!other?"selected":""}>${tt("— escolher —")}</option>${list.map(x=>`<option value="${esc(x)}" ${x===species?"selected":""}>${esc(spShow(x))}</option>`).join("")}<option value="__other" ${other?"selected":""}>${tt("Outra…")}</option></select>
    ${other?`<input id="${prefix}-sp-other" ${attr}="species" value="${esc(inList?"":species||"")}" placeholder="${tt("Digite a espécie ou gênero")}" style="margin-top:6px"><div id="${prefix}-sp-sug" class="small muted" style="margin-top:4px">${spSugHTML(species,prefix)}</div>`:""}</div>`;
}
const STATUS = {matriz:tt("Matriz"), crescendo:tt("Crescendo"), disponivel:tt("Disponível"), reservado:tt("Reservado"), vendido:tt("Vendido"), perdido:tt("Perdido")};
const INACTIVE = new Set(["vendido","perdido"]);
/* Zona de iluminação. As chaves antigas (centro/meio/periferia) continuam salvas no banco; só o rótulo mudou. */
/* Listas suspensas em ordem alfabética; "Outros" sempre por último. */
const abc=(a,b)=>tCmp(a,b);
const isOther=g=>/outros$/.test(g);
function groupsSorted(K){ return K.groups.slice().sort((a,b)=>(isOther(a)-isOther(b))||abc(GROUP_LABEL[a],GROUP_LABEL[b])); }
const ORIGINS = ["Display","Loja","Leilão","Troca","Hobbista"];
/* v1.226: ORIGINS é o valor salvo no banco; ORIGIN_L é o nome mostrado no idioma ativo (originL serve para qualquer origem salva) */
const ORIGIN_L={Display:tt("Display"),Loja:tt("Loja"),"Leilão":tt("Leilão"),Troca:tt("Troca"),Hobbista:tt("Hobbista")};
function originL(o){ const h=ORIGINS.find(x=>x.toLowerCase()===String(o||"").trim().toLowerCase()); return h?ORIGIN_L[h]:String(o||""); }
const QUAR = {"":"—", loja:tt("Feita pela loja"), casa:tt("Feita em casa"), nenhuma:tt("Sem quarentena")};
function originField(c,otherOpen){ const o=String(c.origin||"").trim(); const hit=ORIGINS.find(x=>x.toLowerCase()===o.toLowerCase()); const other=otherOpen||(!!o&&!hit);
  return `<div class="field"><label for="cf-origin">${tt("Origem")}</label><select id="cf-origin" data-cf="originSel"><option value="" ${!o&&!other?"selected":""}>—</option>${ORIGINS.slice().sort((a,b)=>abc(ORIGIN_L[a],ORIGIN_L[b])).map(x=>`<option value="${x}" ${x===hit&&!other?"selected":""}>${ORIGIN_L[x]}</option>`).join("")}<option value="__other" ${other?"selected":""}>${tt("Outros")}</option></select>
    ${other?`<input id="cf-origin-other" data-cf="origin" value="${esc(hit?"":o)}" placeholder="${tt("Digite a origem")}" style="margin-top:6px">`:""}</div>
    ${!other&&SRC_ORIG[hit]?`<div class="field"><label for="cf-src">${tt("{c} (opcional)",{c:SRC_ORIG[hit]})}</label><input id="cf-src" data-cf="source" value="${esc(c.source||"")}" autocomplete="off" placeholder="${tt("Escolha ou digite")}"><div class="suggs" id="cf-srcsugg" hidden></div></div>`:""}`; }
const SRC_ORIG={Loja:tt("Nome da loja"),Hobbista:tt("Nome do hobbista"),"Leilão":tt("Nome do leilão"),Troca:tt("Troca com"),Display:tt("Aquário de origem")};
const SRC_CHIP={loja:tt("Loja"),hobbista:tt("Hobbista"),"leilão":tt("Leilão"),troca:tt("Troca com"),display:tt("Aquário")};
function originChip(c){ const o=String(c.origin||"").trim(); if(!o) return ""; const src=String(c.source||"").trim(); const l=SRC_CHIP[o.toLowerCase()]||o;
  return `<span class="chip neutral" title="${tt("Origem")}">${esc(src?`${l}: ${src}`:l)}</span>`; }
function srcNames(orig){ const m=new Map(); if(String(orig).trim().toLowerCase()==="display") (S.tanks||[]).forEach(t=>{ const v=String(t.name||"").trim(); if(v&&t.id!==S.tank) m.set(normTxt(v),v); }); S.allCorals.forEach(c=>{ const v=String(c.source||"").trim(); if(v&&String(c.origin||"").trim().toLowerCase()===String(orig).trim().toLowerCase()){ const k=normTxt(v); if(!m.has(k)) m.set(k,v); } }); return [...m.values()].sort(abc); }
function updateSrcSugg(){ const b=$("#cf-srcsugg"), i=$("#cf-src"); if(!b||!i||!S.draft) return; const q=normTxt(i.value).trim();
  const all=srcNames(S.draft.origin||""); const exact=q&&all.some(v=>normTxt(v)===q); const list=!q||exact?all:all.filter(v=>normTxt(v).includes(q));
  b.innerHTML=list.slice(0,q?8:30).map(v=>`<div class="srow"><button type="button" class="sugg" data-act="srcpick" data-v="${esc(v)}"><span>${esc(v)}</span></button><button type="button" class="sx" data-act="srcdel" data-v="${esc(v)}" aria-label="${tt("Remover {n} das sugestões",{n:esc(v)})}">×</button></div>`).join(""); b.hidden=!list.length; }
document.addEventListener("focusin",e=>{ if(e.target&&e.target.id==="cf-src") updateSrcSugg(); });
document.addEventListener("focusout",e=>{ if(e.target&&e.target.id==="cf-src") setTimeout(()=>{ const b=$("#cf-srcsugg"), i=$("#cf-src"); if(b&&document.activeElement!==i){ b.hidden=true; } },250); });
function srcDelSheet(name){ if(!S.draft) return; const host=$("#cropper"); const orig=String(S.draft.origin||""); const k=normTxt(String(name).trim());
  const used=S.allCorals.filter(c=>String(c.origin||"").trim().toLowerCase()===orig.trim().toLowerCase()&&normTxt(String(c.source||"").trim())===k);
  const others=srcNames(orig).filter(v=>normTxt(v)!==k); const n=used.length;
  const names=used.slice(0,6).map(c=>esc(c.name||tt("Sem nome"))).join(", ")+(n>6?" "+tt("e mais {n}",{n:n-6}):"");
  const close=()=>{ host.innerHTML=""; };
  host.innerHTML=`<div class="overlay crop-ov sheet-ov"><div class="modal narrow sheet" role="dialog" aria-modal="true" aria-label="${tt("Remover nome")}">
    <div class="mhead"><h2>${tt("Remover “{n}”?",{n:esc(name)})}</h2></div>
    <div class="mbody">${n?`<p class="small">${ttn(n,"Usado em {n} habitante: {l}.","Usado em {n} habitantes: {l}.",{l:names})}</p>
      <div class="field"><label for="sd-to">${tt("Trocar por")}</label><select id="sd-to"><option value="">${tt("Deixar sem nome")}</option>${others.map(v=>`<option>${esc(v)}</option>`).join("")}</select></div>
      <p class="small muted">${tt(n===1?"A ficha desse habitante será atualizada na hora.":"As fichas desses habitantes serão atualizadas na hora.")}</p>`:`<p class="small muted">${tt("Nenhum habitante salvo usa esse nome. Ele sai da lista.")}</p>`}
      <div class="toolbar"><button class="btn primary sm danger-bg" type="button" data-sd="go">${tt("Remover")}</button><button class="btn ghost sm" type="button" data-sd="no">${tt("Cancelar")}</button></div></div></div></div>`;
  host.querySelector('[data-sd="no"]').addEventListener("click",e=>{ e.stopPropagation(); close(); });
  host.querySelector('[data-sd="go"]').addEventListener("click",async e=>{ e.stopPropagation(); const btn=e.currentTarget; if(btn.disabled) return; btn.disabled=true;
    const sel=$("#sd-to"); const to=sel?sel.value:""; let ok=0;
    try{ for(const c of used){ const d=clone(c); delete d.id; d.source=to; d.updatedAt=new Date().toISOString(); await S.db.doc("corals/"+c.id).set(d); ok++; } }
    catch(err){ toast(errMsg(err)+(ok?" "+tt("({ok} de {n} atualizados)",{ok,n}):""),true); close(); return; }
    if(S.draft&&normTxt(String(S.draft.source||"").trim())===k){ S.draft.source=to; const i=$("#cf-src"); if(i) i.value=to; }
    close(); updateSrcSugg(); const b=$("#cf-srcsugg"); if(b&&document.activeElement!==$("#cf-src")) b.hidden=true;
    toast(n?(to?ttn(n,"Trocado por “{to}” em {n} habitante","Trocado por “{to}” em {n} habitantes",{to}):ttn(n,"Nome removido de {n} habitante","Nome removido de {n} habitantes")):tt("Removido das sugestões")); }); }
const ZONES = {"":"—", centro:tt("Alta"), meio:tt("Média"), periferia:tt("Baixa")};

/* v1.161: link de compartilhamento (?s=TOKEN) abre um aquário só para ver, sem login */
const RO_TOKEN=(()=>{ try{ return new URLSearchParams(location.search).get("s"); }catch(e){ return null; } })();
const S = {
  ro:RO_TOKEN!==null, share:null,
  view:"painel", tests:[], corals:[], allTests:[], allCorals:[], tanks:[], tanksLoaded:false, tank:(()=>{ if(RO_TOKEN!==null) return ""; try{ return localStorage.getItem("ty-tank")||""; }catch(e){ return ""; } })(), light:"blue", group:"", q:"",
  loaded:{t:false,c:false}, db:null, assets:null, canEdit:true,
  draft:null, galleryPick:null, modalKind:null, editTest:null, confirm:{}
};

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const rid = p => p + Date.now().toString(36) + (window.crypto&&crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join("").slice(0,10) : Math.random().toString(36).slice(2,10));
/* v1.256: hora de agora no formato do idioma (pt 20h30, es 20:30, en 8:30 PM), para já vir preenchida no registro */
function nowTime(){ const d=new Date(), h=d.getHours(), m=String(d.getMinutes()).padStart(2,"0"); if(LANG==="en") return (h%12||12)+":"+m+" "+(h<12?"AM":"PM"); return String(h).padStart(2,"0")+(LANG==="pt"?"h":":")+m; }
function today(){ const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function fmtDate(iso, short){ if(!iso) return "—"; return tDate(iso,short); }
/* "Dia N" só com a data exata do início da ciclagem (TY-008: com só o mês ou "não sei", o app não inventa um dia) */
function dayN(iso){ const t=curTank()||{}, st=t.startedAt; if(!st||!iso||(t.startedPrec&&t.startedPrec!=="d")||!/^\d{4}-\d{2}-\d{2}$/.test(st)) return null; return Math.round((Date.parse(iso)-Date.parse(st))/864e5); }
function fmt(v,d){ if(v==null||v==="") return "—"; return Number(v).toLocaleString(LOC,{minimumFractionDigits:d,maximumFractionDigits:d}); }
function fmtV(p,t){ const v=t[p.k]; if(v==null) return "—"; const q=(t.qual||{})[p.k]; return (q||"")+fmtP(p,v); }
function parseNum(s){ s=String(s??"").trim(); if(!s) return {v:null}; let q=""; if(/^[<>]/.test(s)){ q=s[0]; s=s.slice(1).trim(); }
  if(DEC!=="."&&/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,""); else if(DEC==="."&&/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s=s.replace(/,/g,""); /* v1.229: em inglês a vírgula separa o milhar ("1,300" = 1300) */ s=s.replace(",","."); const v=Number(s); return isNaN(v)?{v:null,bad:true}:{v,q}; }
function minutes(t){ const m=String(t||"").match(/(\d{1,2})\s*[h:]\s*(\d{2})?/i); if(!m) return 0; let h=+m[1]; if(/\d\s*p\.?\s?m\b/i.test(String(t))&&h<12) h+=12; return h*60+(+(m[2]||0)); }
const tkey = t => t.date + String(minutes(t.time)).padStart(4,"0");
function status(p,v,q){ if(v==null||!p.ok) return "none"; const x = q==="<" ? v*0.98 : q===">" ? v*1.02 : v;
  if(x>=p.ok[0]-1e-9 && x<=p.ok[1]+1e-9) return "ok"; if(x>=p.w[0]-1e-9 && x<=p.w[1]+1e-9) return "warn"; return "bad"; }
const SLAB = {ok:tt("No alvo"), warn:tt("Atenção"), bad:tt("Fora"), none:tt("Sem dado")};
/* v1.255 (TY-001): fotos privadas. O bucket photos não é mais público: cada foto abre por um link assinado.
   PH guarda os links (caminho -> {u: link ou null se o arquivo não existe, e: validade}) e assina em lote o que falta.
   Conta logada: createSignedUrls (o banco confere se é dono ou convidado). Visitante (?s=): função share-photos, que só
   assina as fotos que o link compartilhado mostra. Enquanto o link não chega, a imagem fica com um marcador transparente
   (#ph=caminho) e é trocada sozinha quando o lote volta. Links valem 7 dias e são guardados neste aparelho para o
   navegador reaproveitar a foto já baixada. */
const PH=(()=>{
  const LS="ty-ph", TTL=7*864e5, MIN=864e5, MARK="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#ph=";
  const RE=/^(?:[0-9a-f-]{36}\/)?p\/[\w.-]+\.jpg$/i;
  let m=new Map(), q=new Set(), busy=false, t=null, loaded=false, fails=0;
  const isPath=id=>typeof id==="string"&&RE.test(id); const left=()=>S.ro?3e5:MIN; /* visitante: links de 1 hora, renova nos últimos 5 min */
  function load(){ if(loaded) return; loaded=true; if(S.ro) return; try{ const o=JSON.parse(localStorage.getItem(LS)||"null"); const now=Date.now();
      if(o&&o.uid&&S.session&&S.session.user&&o.uid!==S.session.user.id) return;
      if(o&&o.m) for(const k in o.m){ const v=o.m[k]; if(v&&v[1]>now+(v[0]?MIN:0)) m.set(k,{u:v[0],e:v[1]}); /* null = arquivo não existe (ex.: miniatura que faltou) */ } }catch(_){} }
  let saveT=null;
  function save(){ if(S.ro) return; clearTimeout(saveT); saveT=setTimeout(()=>{ try{ const o={uid:(S.session&&S.session.user&&S.session.user.id)||"",m:{}};
      m.forEach((v,k)=>{ o.m[k]=[v.u,v.e]; }); localStorage.setItem(LS,JSON.stringify(o)); }catch(_){} },400); }
  function get(id){ load(); const v=m.get(id); if(v&&v.e>Date.now()+(v.u?6e4:0)) return v; return null; }
  function want(id){ if(!isPath(id)) return; load(); const v=m.get(id); if(v&&v.e>Date.now()+(v.u?left():0)) return; q.add(id); if(!t) t=setTimeout(flush,0); }
  async function sign(list){
    if(S.ro){ const r=await fetch(SB_URL+"/functions/v1/share-photos",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY},body:JSON.stringify({token:String(RO_TOKEN||"")})});
      if(!r.ok) throw new Error("share-photos "+r.status); const d=await r.json(); const out={}; const e=Date.parse(d.expires)||Date.now()+36e5;
      Object.keys(d.urls||{}).forEach(k=>{ out[k]={u:d.urls[k],e}; }); list.forEach(k=>{ if(!out[k]) out[k]={u:null,e:Date.now()+6e5}; }); return out; }
    if(!S.sb||!S.session||!S.session.user||S.session.offline) throw new Error("sem login");
    const out={}, e=Date.now()+TTL-6e4;
    for(let i=0;i<list.length;i+=300){ const part=list.slice(i,i+300);
      const {data,error}=await S.sb.storage.from("photos").createSignedUrls(part,Math.round(TTL/1000)); if(error) throw error;
      (data||[]).forEach(x=>{ if(!x||!x.path) return; let u=x.signedUrl||x.signedURL||null; if(u&&u[0]==="/") u=SB_URL+"/storage/v1"+u; out[x.path]=u?{u,e}:{u:null,e:Date.now()+6e5}; }); }
    return out; }
  async function flush(){ t=null; if(busy||!q.size) return; if(navigator.onLine===false||S.off){ t=setTimeout(flush,3000); return; } busy=true; const list=[...q]; q.clear();
    try{ const out=await sign(list); Object.keys(out).forEach(k=>m.set(k,out[k])); fails=0; save(); patch(); }
    catch(e){ list.forEach(k=>q.add(k)); fails++; }
    finally{ busy=false; if(q.size&&fails<4) t=setTimeout(flush,fails?2000*fails:0); } }
  /* troca os marcadores da tela pelos links que chegaram */
  function patch(){ const sub=s=>s.replace(/data:image\/gif;base64,[A-Za-z0-9+\/=]+#ph=([^"')\s&]+)/g,(a,c)=>{ const id=decodeURIComponent(c); const u=net(id); return u.indexOf("#ph=")>=0?a:u; });
    document.querySelectorAll('img[src*="#ph="]').forEach(im=>{ const id=decodeURIComponent(im.getAttribute("src").split("#ph=")[1]||""); let u=net(id);
      if(u.indexOf("#ph=")<0){ im.setAttribute("src",u); } });
    document.querySelectorAll('img[data-full*="#ph="]').forEach(im=>{ im.dataset.full=sub(im.dataset.full); });
    document.querySelectorAll('[style*="#ph="]').forEach(el=>{ el.setAttribute("style",sub(el.getAttribute("style"))); }); }
  /* link para a foto: assinado, ou a miniatura cai na foto inteira quando não existe, ou marcador enquanto espera */
  function net(id){ if(!id) return ""; if(!isPath(id)) return /^(https?:|data:|blob:|img\/)/.test(id)?id:""; const v=get(id);
    if(v&&v.u){ if(v.e<Date.now()+left()) want(id); return v.u; }
    if(v&&!v.u){ if(/\.t\.jpg$/i.test(id)) return net(id.replace(/\.t\.jpg$/i,".jpg")); return ""; }
    want(id); return MARK+encodeURIComponent(id); }
  /* conta logada: assina de uma vez todas as fotos que aparecem nos dados (evita a espera em cada tela) */
  function prime(obj){ try{ const s=JSON.stringify(obj||[]); const re=/"((?:[0-9a-f-]{36}\/)?p\/[\w.-]+?)(\.t)?\.jpg"/gi; let x; while((x=re.exec(s))){ want(x[1]+".jpg"); want(x[1]+".t.jpg"); } }catch(_){} }
  function drop(id){ m.delete(id); }
  function clear(){ m=new Map(); q.clear(); try{ localStorage.removeItem(LS); }catch(_){} }
  window.addEventListener("online",()=>{ if(q.size&&!t) t=setTimeout(flush,0); });
  return {net,isPath,prime,clear,patch,want,drop,_m:()=>m};
})();
const imgNet = id => PH.net(id);
const imgURL = id => id ? ((S.off&&OFF.urls.get(id))||imgNet(id)) : "";
/* v1.224: miniaturas. Cada foto nova sobe também como <nome>.t.jpg (lado maior até 480 px, ~30 KB) e as listas usam essa miniatura.
   Foto sem miniatura (antiga ou enviada por uma versão anterior): a imagem cai sozinha na foto inteira (data-full). Sem internet, usa a cópia local. */
const THUMB_PX=480;
const thumbOk = id => typeof id==="string" && /\.jpg$/i.test(id) && !/\.t\.jpg$/i.test(id) && !/^(https?:|data:|blob:|img\/)/.test(id);
const thumbOf = id => id.replace(/\.jpg$/i,".t.jpg");
const imgThumb = id => { if(!id) return ""; const loc=S.off&&OFF.urls.get(id); if(loc) return loc; return thumbOk(id)?imgNet(thumbOf(id)):imgURL(id); };
function thumbSrc(id){ const t=imgThumb(id), f=imgURL(id); return `src="${esc(t)}"`+(t!==f?` data-full="${esc(f)}"`:""); }
document.addEventListener("error",e=>{ const im=e.target; if(!im||im.tagName!=="IMG") return;
  if(im.dataset.full){ const f=im.dataset.full; delete im.dataset.full; e.stopImmediatePropagation(); im.src=f; return; }
  /* v1.225: foto do servidor que falhou (sinal caiu): tenta de novo uma vez, sem usar o que o celular guardou */
  /* v1.255: link assinado que falhou (sinal caiu ou link vencido): pede um link novo uma vez, sem usar o que o celular guardou */
  const u=im.getAttribute("src")||""; const k=u.indexOf("/storage/v1/object/sign/photos/"); if(im.dataset.retry||k<0) return;
  const id=decodeURIComponent(u.slice(k+31).split("?")[0]); if(!PH.isPath(id)) return;
  im.dataset.retry="1"; e.stopImmediatePropagation(); PH.drop(id); im.src=PH.net(id); },true);
/* ---------- v1.162: cópia local para abrir sem internet (só leitura) ----------
   IndexedDB "tankyou-off:<pasta>": store "kv" (chave "snap" = aquários, testes e habitantes da conta + hora da cópia)
   e store "ph" (caminho da foto -> foto reduzida, lado maior 640 px). Grava só com a conta logada, online e com os dados
   carregados do banco; a cópia é refeita ao abrir e depois de cada Salvar. Apagada ao sair da conta. Visitante (?s=) não grava. */
const OFF=(()=>{
  const DBN="tankyou-off:"+location.pathname.replace(/[^/]*$/,""), PH_MAX=640; const urls=new Map(); let dbp=null, saveT=null, syncing=false, gen=0;
  function open(){ if(dbp) return dbp; dbp=new Promise((res,rej)=>{ let r; try{ r=indexedDB.open(DBN,2); }catch(e){ rej(e); return; }
      r.onupgradeneeded=()=>{ const d=r.result; if(!d.objectStoreNames.contains("kv")) d.createObjectStore("kv"); if(!d.objectStoreNames.contains("ph")) d.createObjectStore("ph"); if(!d.objectStoreNames.contains("q")) d.createObjectStore("q"); };
      r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); r.onblocked=()=>rej(new Error("banco local bloqueado")); });
    dbp.catch(()=>{ dbp=null; }); return dbp; }
  function tx(store,mode,fn){ return open().then(d=>new Promise((res,rej)=>{ const t=d.transaction(store,mode); let out; const r=fn(t.objectStore(store)); if(r) r.onsuccess=()=>{ out=r.result; };
    t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error); })); }
  const get=(st,k)=>tx(st,"readonly",s=>s.get(k)), put=(st,k,v)=>tx(st,"readwrite",s=>s.put(v,k)), del=(st,k)=>tx(st,"readwrite",s=>s.delete(k)), keys=st=>tx(st,"readonly",s=>s.getAllKeys());
  const canSave=()=>!S.ro&&!S.off&&!!S.session&&!S.session.offline&&!!S.session.user&&!!S.session.user.id&&S.tanksLoaded&&!!S.dataReady&&!!S.tanksFresh;
  function snapNow(){ if(!canSave()) return Promise.resolve(); const g=gen, u=S.session.user, at=new Date().toISOString();
    const snap={v:1,uid:u.id,email:u.email||"",at,tank:S.tank,tanks:S.tanks,tests:S.allTests,testTank:[...S.rowTank.tests],corals:S.allCorals,coralTank:[...S.rowTank.corals],rems:S.allRems||[],remTank:[...(S.rowTank.reminders||new Map())]};
    return put("kv","snap",snap).then(()=>{ if(g!==gen) return del("kv","snap"); S.offAt=at; syncPhotos(); }).catch(()=>{}); }
  function saveSoon(){ if(!canSave()) return; clearTimeout(saveT); saveT=setTimeout(snapNow,1200); }
  function refs(){ const out=new Set(); const add=v=>{ if(typeof v==="string"&&v&&!/^(https?:|data:|blob:)/.test(v)) out.add(v); };
    (S.tanks||[]).forEach(t=>add(t&&t.photo));
    (S.allCorals||[]).forEach(c=>{ const cv=c.cover||{}; add(cv.blue); add(cv.white); (c.gallery||[]).forEach(x=>add(x&&x.id)); (c.frags||[]).forEach(f=>{ const p=(f&&f.photos)||{}; add(p.blue); add(p.white); }); });
    return out; }
  async function shrink(path){ const {data:b,error}=await S.sb.storage.from("photos").download(path); if(error||!b) throw new Error("foto "+((error&&error.message)||"")); /* v1.255: fotos privadas, baixa com o login */
    let bm; try{ bm=await createImageBitmap(b); }catch(e){ return b.size<400000?b:null; }
    const k=Math.min(1,PH_MAX/Math.max(bm.width,bm.height)); if(k===1&&b.size<150000){ if(bm.close) bm.close(); return b; }
    const cv=document.createElement("canvas"); cv.width=Math.max(1,Math.round(bm.width*k)); cv.height=Math.max(1,Math.round(bm.height*k)); cv.getContext("2d").drawImage(bm,0,0,cv.width,cv.height); if(bm.close) bm.close();
    return await new Promise(res=>cv.toBlob(x=>res(x),"image/jpeg",.72)); }
  /* baixa as fotos que faltam (uma por vez) e tira as que não são mais usadas; fotos na lixeira não ficam na cópia */
  async function syncPhotos(){ if(syncing||S.off||navigator.onLine===false) return; syncing=true; const g=gen;
    try{ const want=refs(), have=new Set(await keys("ph"));
      for(const k of have) if(!want.has(k)){ await del("ph",k); dropURL(k); }
      let fails=0;
      for(const p of want){ if(have.has(p)) continue; if(g!==gen||S.off||navigator.onLine===false||fails>4||!canSave()) break;
        try{ const b=await shrink(p); if(b&&g===gen) await put("ph",p,b); }catch(e){ fails++; } }
    }catch(e){} finally{ syncing=false; } }
  function dropURL(k){ const u=urls.get(k); if(u){ URL.revokeObjectURL(u); urls.delete(k); } }
  async function urlsLoad(){ try{ const d=await open(); await new Promise(res=>{ const t=d.transaction("ph","readonly"); const r=t.objectStore("ph").openCursor();
      r.onsuccess=()=>{ const c=r.result; if(c){ if(!urls.has(c.key)&&c.value) urls.set(c.key,URL.createObjectURL(c.value)); c.continue(); } }; t.oncomplete=res; t.onerror=res; t.onabort=res; }); }catch(e){} }
  async function load(){ try{ return (await get("kv","snap"))||null; }catch(e){ return null; } }
  async function clear(){ gen++; PH.clear(); urls.forEach(u=>URL.revokeObjectURL(u)); urls.clear(); S.offAt=null;
    try{ await tx("kv","readwrite",s=>s.clear()); await tx("ph","readwrite",s=>s.clear()); }catch(e){} }
  /* v1.209: fila (store "q"): não é apagada por clear(); só some ao subir, ao descartar ou em Sair (qClear da conta) */
  const qList=()=>tx("q","readonly",s=>s.getAll()).then(v=>v||[]), qPut=it=>put("q",it.id,it), qDel=id=>del("q",id);
  async function qClear(uid){ const all=await qList(); for(const it of all) if(it.uid===uid) await qDel(it.id); }
  return {saveSoon,load,clear,urls,urlsLoad,qList,qPut,qDel,qClear};
})();
/* ---------- v1.209: testes novos feitos sem internet ----------
   Item da fila: {id, uid, tank, data, rm, at, err}. Entra quando o app está sem conexão (cópia local) ou quando o envio
   falha por rede. Aparece no aquário com a marca "Esperando internet". Sobe sozinho quando a mesma conta está logada,
   online e com os dados frescos do banco. id novo => não sobrescreve nada; reenvio do mesmo id grava o mesmo teste. */
const netErr=e=>navigator.onLine===false||e instanceof TypeError||/Failed to fetch|Load failed|NetworkError|network|fetch/i.test(String((e&&e.message)||e||""));
const Q={items:[], busy:false, ready:false,
  uid(){ return (S.session&&S.session.user&&S.session.user.id)||""; },
  mine(){ const u=Q.uid(); return u?Q.items.filter(i=>i.uid===u):[]; },
  get(id){ return Q.mine().find(i=>i.id===id)||null; },
  async load(){ try{ Q.items=await OFF.qList(); }catch(e){ Q.items=[]; } Q.ready=true; },
  forTank(t){ const have=new Set((S.allTests||[]).map(x=>x.id)); return Q.mine().filter(i=>i.tank===t&&!have.has(i.id)).map(i=>Object.assign({},i.data,{id:i.id,_pend:true,_err:i.err||""})); },
  refresh(){ applyTank(); render(); if(S.modalKind==="test") renderModal(); },
  async add(id,tank,data,rm){ const it={id,uid:Q.uid(),tank,data:clone(data),rm:rm||null,at:new Date().toISOString(),err:""};
    await OFF.qPut(it); Q.items=Q.items.filter(i=>i.id!==id).concat([it]); Q.refresh(); },
  async drop(id){ await OFF.qDel(id); Q.items=Q.items.filter(i=>i.id!==id); Q.refresh(); },
  canSend(){ return !S.ro&&!S.off&&!!S.db&&!!S.session&&!S.session.offline&&!!Q.uid()&&!!S.dataReady&&!!S.tanksFresh&&navigator.onLine!==false; },
  async flush(){ if(Q.busy||!Q.ready||!Q.canSend()) return; const list=Q.mine().filter(i=>!i.err); if(!list.length) return; Q.busy=true; let sent=0, failed=0;
    try{ for(const it of list){ if(!Q.canSend()) break;
        if(!(S.tanks||[]).some(t=>t.id===it.tank)){ it.err=tt("O aquário deste teste não existe mais."); await OFF.qPut(it); failed++; if(window.tyUso) tyUso.ev("fila_falhou","sem_aquario"); continue; }
        try{ await S.db.doc("tests/"+it.id).set(it.data,it.tank); }
        catch(e){ if(netErr(e)) break; it.err=errMsg(e); await OFF.qPut(it).catch(()=>{}); failed++; if(window.tyUso) tyUso.ev("fila_falhou","recusado"); continue; }
        Q.items=Q.items.filter(i=>i.id!==it.id); await OFF.qDel(it.id).catch(()=>{}); sent++; if(window.tyUso) tyUso.ev("fila_enviou");
        try{ if(it.tank===S.tank){ S.rmLink=it.rm||null; await rmAfterTest(it.data,it.id); } else if(it.rm&&rmGet(it.rm)) await rmMark(it.rm,"done",{tid:it.id},true); }catch(_){ } }
    } finally{ Q.busy=false; }
    if(sent||failed){ Q.refresh(); toast(failed?ttn(failed,"{n} teste não subiu. Abra o teste em Parâmetros.","{n} testes não subiram. Abra em Parâmetros."):ttn(sent,"{n} teste enviado","{n} testes enviados"),!!failed); } }
};
function offLabel(){ if(S.early) return tt("Atualizando…"); if(!S.offAt) return tt("Sem conexão · mostrando a última cópia salva · testes novos ficam guardados");
  const d=new Date(S.offAt), n=new Date(), day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
  const diff=Math.round((day(n)-day(d))/864e5), hm=tTime(d);
  if(diff===0) return tt("Sem conexão · dados de hoje às {h} · testes novos ficam guardados",{h:hm});
  if(diff===1) return tt("Sem conexão · dados de ontem às {h} · testes novos ficam guardados",{h:hm});
  return tt("Sem conexão · dados de {d} às {h} · testes novos ficam guardados",{d:tDate(S.offAt,true),h:hm}); }
function renderOffbar(){ const el=document.getElementById("offbar"); if(!el) return; let t="";
  if(!S.ro&&S.session&&!S.recovery){ if(S.off) t=offLabel(); else if(navigator.onLine===false) t=tt("Sem conexão · testes novos ficam guardados; o resto espera a internet voltar");
    const m=Q.mine(), bad=m.filter(i=>i.err).length, w=m.length-bad; const pq=[];
    if(w) pq.push(ttn(w,"{n} teste esperando internet","{n} testes esperando internet")); if(bad) pq.push(ttn(bad,"{n} teste não subiu","{n} testes não subiram"));
    if(pq.length) t=(t?t+" · ":"")+pq.join(" · "); }
  if(el.textContent!==t) el.textContent=t; }
/* entra no modo offline com a cópia local; uid = conta logada (se houver). Só mostra a cópia da mesma conta. */
async function enterOffline(uid){
  if(S.ro) return false; if(S.off) return true; const snap=await OFF.load(); if(!snap||!snap.uid) return false;
  if(uid&&snap.uid!==uid){ await OFF.clear(); return false; }
  if(S.dataReady&&S.tanksFresh) return false;
  S.off=true; S.offAt=snap.at; document.documentElement.classList.add("off"); if(!Q.ready) await Q.load();
  if(!S.session) S.session={offline:true,user:{id:snap.uid,email:snap.email||""}};
  if(!S.dataReady||!S.tanksFresh){ S.tanks=snap.tanks||[]; S.tanksLoaded=true; S.allTests=snap.tests||[]; S.allCorals=snap.corals||[];
    S.rowTank.tests=new Map(snap.testTank||[]); S.rowTank.corals=new Map(snap.coralTank||[]); S.allRems=snap.rems||[]; S.rowTank.reminders=new Map(snap.remTank||[]); S.remsReady=true;
    if(!S.tank||!S.tanks.some(t=>t.id===S.tank)) S.tank=snap.tank||((S.tanks[0]||{}).id)||""; applyTank(); }
  await OFF.urlsLoad(); setBanner(""); const rt=document.getElementById("retry"); if(rt) rt.hidden=true;
  if(["log","lixeira","compartilhar"].includes(S.view)) route(); else render(); return true; }
function leaveOffline(){ S.early=false; if(!S.off) return; S.off=false; document.documentElement.classList.remove("off"); render(); if(S.modalKind) renderModal(); OFF.saveSoon(); }
function offCheck(){ if(S.dataReady&&S.tanksFresh){ if(S.off) leaveOffline(); else OFF.saveSoon(); setTimeout(()=>Q.flush(),0); } }
function totals(c){ const fs=(c.frags||[]).filter(f=>!INACTIVE.has(f.status)); const pc=catOf(c).polyps; return {frags:fs.length, polyps:pc?fs.reduce((a,f)=>a+(+f.polyps||0),0):0}; }
function qtyOf(c){ const v=parseInt(c.qty,10); return v>0?v:1; }
function statsLine(c,t){ const k=catOf(c); if(!k.frags&&!(c.frags||[]).length) return capWord(k)+(k.qty&&qtyOf(c)>1?" · "+tt("{n} unidades",{n:tNum(qtyOf(c))}):"");
  return `${t.frags} ${U(k,t.frags)}${hasPolyps(c)?" · "+ttn(t.polyps,"{n} pólipo","{n} pólipos"):""}`; }
/* ícones: game-icons.net (Lorc, Delapouite e outros, CC BY 3.0); anêmona gerada para o Tank You */
const CAT_ICON={
 "corais": "<path  d=\"M292.5 25.06c-.4 9.84-.9 19.71-1.4 29.59c-3.8-.38-7.7-2.4-12.3-5.8c-6.9-5.12-14-13.21-21.2-20.3L245 41.43c6.4 6.27 13.9 15 23 21.84c6.3 4.69 14.1 8.57 22.6 9.22c-1.1 37.51-.4 74.91 6.9 111.21c-10.9 14.4-19.6 31-26 48.2c-1 2.7-1.9 5.4-2.9 8.1c-13.4-6-27.7-15.6-41.6-26.8c-13.7-34-14.6-68.6 5-95.7c9.8-6 14.6-17.76 16-29.81l-17.9-2.09c-1 9.34-6.4 16.3-8.9 17.1c-.2.1-.4.1-.6.2l-.1-.1c0 .1-.1.1-.1.2c-1 .2-2.1-.1-4.5-1.7c-3-2.06-7.3-6.96-11.9-15.69l-16 8.32c5.4 10.37 11.1 17.57 17.6 22.17c1.5 1 3 1.8 4.5 2.5c-11.5 22.1-13.4 47.1-8.5 72c-.9-.8-1.7-1.7-2.6-2.5c-24.7-24.5-43.3-48.2-56.6-60.1c-.9-9.9-1.5-17.9-.9-24.5c.9-10.73 3.7-17.78 12.9-26.71l-12.6-12.88c-11.6 11.36-17.1 24.16-18.3 38.09c-.7 9.3.1 19.7 1.3 31c-21.3-11.9-41.34-21.2-66.46-27.5L54 123c25.1 6.3 44.29 15.5 66.7 28.4c6.9 6.1 29.3 33.1 55.8 59.4c24.2 24 52.8 48.7 84.8 60.8c-3.2 23.7-.9 47.2 9.9 67c-6.4 6.7-12 13.8-16.9 21.2c-2.7 4.1-5.1 8.2-7.4 12.4c-22.2-7.7-52.1-26.6-76.8-47.8c-.7-.6-1.4-1.3-2.2-1.9c.3-7.2 3.2-15.7 7.8-24c5.8-10.5 14.2-20.4 21.6-27.1L185.2 258c-8.9 8.1-18.3 19.2-25.2 31.7c-3.2 5.8-6 11.9-7.8 18.2c-7.1-7-13.5-13.9-18.7-20.2c-9.3-11.4-14.6-22.2-15-24.5c-7.3-38.6-10.7-51.1-40.03-90.9l-25.77 19c7.18 9.7 12.44 17.1 16.43 23.2c-13.82 1.5-29.01-2.2-37.78-10.2l-12.1 13.4c15.54 14.1 38.51 18.3 58.95 13.6c3.77 9.4 5.25 19.2 8.8 37.9c.28 1.5.64 2.9 1.05 4.4h-1.03c-19.91.8-37.54 11.6-51.15 26.6l13.32 12.1c14.08-15.5 29.07-23.8 47.67-20.2c3.34 5.2 7.34 10.3 11.84 15.8c10.9 13.3 24.9 27.4 40.5 40.8c10.9 9.3 22.5 18.3 34.3 26.4c-21.2 8.1-52.6 12.5-76.5 8.5l-3 17.7c11.6 2 24 2.6 36.3 1.8c-1.3 4.7-1.4 9.6-.5 14.1c2 10.1 8.7 18.7 17.7 24.8l10.1-14.8c-5.8-4-9.3-9.2-10.2-13.6s-.2-8.3 4.8-13.1c14.7-2.8 28.5-7.4 39.7-13.8c10.7 6.1 21.5 11.3 32.1 15c-11.2 32.6-13 64.6-13.7 84.6h32c.9-27.3 4.6-72.3 28.7-108.8c9.8-14.8 22.6-28.5 40.5-39.3c23.6 4.6 46.6 9.7 67.6 17c-1.8 9.6-7.9 14.5-15.2 22.9c-3.8 4.5-7.9 10-9.8 17.3c-2 7.3-1.7 16 1.5 25.9l17.2-5.4c-2.5-7.6-2.3-12.2-1.4-15.8c1-3.6 3-6.6 6.2-10.2c5.4-6.3 14.8-14.4 18.4-28c10.2 4.5 19.8 9.7 28.6 16l10.4-14.7c-28-20-61.5-30.2-96-37.7c22.6-7.8 50.9-11.8 86.9-10.6c5.4 11.5 16.1 21.7 29.2 30l9.7-15.2c-17.3-11-25.5-23.9-24.7-32.6c.5-4.4 2.9-8.9 9.4-13.9c6.6-5 17.4-10.1 33.3-14l-4.4-17.5c-17.4 4.3-30.4 10-39.9 17.2c-5.2 4.1-9.5 8.8-12.2 13.9c-4.9-.1-9.4-.2-13.9-.1c-13.4.1-26 1-37.9 2.5c19.8-24 31.8-51.9 36.1-83l-17.7-2.5c-1.9 13-5.1 25.2-9.9 36.8c-5.5-.6-10.4-2.9-14.6-6.2c-5.8-4.7-9.9-11.6-11.1-17.7l-17.7 3.6c2.2 10.7 8.4 20.8 17.5 28.1c5 4 11.2 7.2 17.7 8.9c-7.8 13.8-18.1 26.4-30.9 38.1c-22.5 5.9-41.5 14.8-57.4 25.6c-6.7-19.3-5-47 4.9-73.8c10.6-28.4 29.9-54.2 49.9-66.7c4.9 2.1 10.4 3.1 15.7 3.4c11 .6 22.7-1.3 33.7-4c22.1-5.3 41.6-13.9 41.6-13.9l-7.2-16.5s-18.5 8.1-38.6 12.9c-10 2.4-20.4 4-28.5 3.5c-8-.4-12.5-2.5-14.6-5.7c-.8-1.3-1.2-3.8.6-8.6c1.8-4.9 5.6-11 9.9-16.7c8.5-11.3 18.6-20.8 18.6-20.8l-12.2-13.16S359.2 107.1 349.5 120c-4.9 6.5-9.5 13.6-12.3 21.2c-.9 2.4-1.6 4.9-2 7.5c-8.1 4.8-15.7 10.7-22.6 17.5c-6.8-44.5-4.3-92.12-2.2-140.32z\"/>",
 "peixes": "<path  d=\"M413.38 71.32c-2.692.027-5.327.135-7.884.319c-26.372 51.103 17.394 93.805 64.493 104.945c13.09-17.97 20.194-35.75 19.81-52.19l-13.342 9.173l-10.197-14.832l19.385-13.328a52 52 0 0 0-2.67-5.307c-12.504-21.573-43.584-29.033-69.596-28.78zm-37.335 5.07c-17.856 4.26-35.236 10.617-50.578 16.962c-15.406 6.371-49.229-21.262-61.195-9.934c-47.257 44.737-30.373 63.14-36.053 72.645c26.004 6.87 47.011 17.806 78.174 19.775c4.524-6.931 8.111-11.8 12.752-17.982l46.873.31l-.121 17.998l-37.573-.248c-6.871 9.512-12.176 18.044-14.943 24.862c-3.133 7.72-3.384 12.978-1.998 16.851c7.927 14.29 31.59 18.35 45.008 20.778l30.031-39.956l14.389 10.815l-36.608 48.707c-16.36-2.943-34.12-5.98-47.841-12.496l-.082-.041c6.302 17.447 14.137 34.826 18.359 51.228a648 648 0 0 0 13.004-7.658c22.215-13.45 5.493 46.972 53.295 3.69c5.713-5.174 8.326-49.352 10.16-51.223c13.1-13.364 30.148-30.006 45.225-47.686c-67.624-8.885-98.696-65.168-80.278-117.396zm60.54 14.683a10.985 10.985 0 0 1 4.984 20.945c-5.505 2.548-12.033.152-14.582-5.352s-.154-12.034 5.351-14.584a11 11 0 0 1 4.246-1.01zm-256.343 91.076c-10.778-.103-22.732 2.199-29.648 8.23c-70.643 61.604-16.27 86.406-11.574 90.723c22.797 20.957 39.667 72.813 45.96 88.693c3.648 9.202 19.545 26.155 54.594 9.934c52.654-20.53 29.41-48.545 57.666-62.912c-9.123-50.356-50.136-103.254-96.902-130.684c-4.04-2.37-11.712-3.904-20.096-3.984M92.99 324.759c-60.74-.071-78.355 61.634-68.033 92.634c39.549 51.777 96.597 6.736 124.514-33.545c-10.297-23.138-22.417-43.575-40.1-57.686c-5.776-.95-11.233-1.398-16.38-1.404z\"/>",
 "invert": "<path  d=\"M269.03 60.03C168.74 59.907 68.5 103.35 19.564 202.563c58.543-9.985 113.65 6.082 165.75 34c70.184-39.588 144.73-44.868 214.5-18.875c10.514-41.038 42.6-63.99 89.468-74.5c-54.013-53.032-137.15-83.052-220.25-83.156zm72.126 163.407c-11.402 0-20.594 9.247-20.594 21.094c0 11.85 9.193 21.096 20.594 21.096c11.4 0 20.594-9.246 20.594-21.094c0-11.846-9.192-21.093-20.594-21.093zm-82.812 4.188c-11.402 0-20.594 9.246-20.594 21.094c0 11.845 9.193 21.092 20.594 21.092c11.4 0 20.594-9.247 20.594-21.094c0-11.85-9.192-21.095-20.594-21.095zm201.47 4.188c-4.164.11-8.78 1.334-13.94 3.812c-11.792 5.665-25.755 18.744-38.624 40.813L404 282l-6.344-1.063c-27.112-4.514-46.836-.19-64.062 11.813c-13.355 9.305-25.297 23.88-36.594 43.375c21.91-4.96 44.527-8.67 68.5-8.313l1.625.032c7.183-5.527 14.684-12.313 22.75-20.813c-5.452 13.003-10.846 26.15-17.938 37.91c-.017.032-.044.06-.062.092c-10.86 19.943-33.42 36.072-55.594 49.72c30.027 21.8 61.94 26.562 90 18.906c31.256-8.527 57.875-32.584 70.565-67.656c10.892-30.1 14.177-55.068 12.562-73.625c-1.614-18.557-8.06-30.293-15.47-35.875c-3.703-2.79-7.76-4.426-12.373-4.656a22 22 0 0 0-1.75-.03zM52.31 268.406c-16.702.463-26.298 6.886-31.28 17.25c-5.316 11.055-5.09 28.77 4.812 50.906c9.902 22.137 29.235 48.22 59.843 74.938c35.545 31.025 79.76 41.25 119.563 31.28c36.588-9.163 69.667-35.298 89.125-79.905c-20.686-.45-39.67-1.264-56.656-6.28c-.13-.03-.25-.065-.376-.095c-30.142-7.197-48.195-22.108-71.22-44.906c17.366 9.184 32.465 14.25 46 16.594l.127-.063c25.762-15.026 38.305-20.79 59.5-27.156c-48.484-31.7-90.278-26.67-129.22-3.284l-2.218 1.344h-5.344l-2.314-1.467c-31.643-20.31-58.067-28.794-76.906-29.157a76 76 0 0 0-3.438 0z\"/>",
 "anem": "<path d=\"M191 361C154 353 111 329 80 301C54 303 37 288 40 270C43 251 65 245 81 256C91 263 94 274 91 283C122 304 164 320 201 323L191 361Z\"/><path d=\"M183 331C146 303 114 269 87 229C62 229 48 211 55 192C62 173 85 171 99 185C108 194 108 206 103 215C131 246 164 272 198 293L183 331Z\"/><path d=\"M193 298C155 257 134 216 113 171C89 165 82 144 93 129C106 112 129 117 139 135C145 146 142 157 136 165C153 205 176 238 209 270L193 298Z\"/><path d=\"M218 282C187 233 168 186 155 136C134 125 132 104 147 91C162 78 185 88 190 106C194 119 187 130 178 136C188 182 207 226 236 264L218 282Z\"/><path d=\"M241 271C221 211 210 155 207 107C187 95 186 74 202 61C219 48 241 59 244 78C246 91 239 101 230 106C230 156 241 207 258 258L241 271Z\"/><path d=\"M258 261C267 202 277 153 279 106C262 93 263 71 280 61C298 51 318 64 318 83C318 95 310 105 301 108C298 161 291 214 280 270L258 261Z\"/><path d=\"M278 273C302 227 322 182 334 136C318 119 323 98 340 91C359 83 378 99 375 118C374 130 365 138 355 141C343 193 322 245 299 290L278 273Z\"/><path d=\"M303 289C335 253 358 214 378 170C366 151 374 131 393 128C412 124 428 142 421 160C417 173 406 179 396 178C377 227 351 271 322 311L303 289Z\"/><path d=\"M319 313C355 283 384 253 410 218C402 196 414 179 433 181C454 182 463 204 453 220C446 230 436 234 426 231C402 270 366 307 334 337L319 313Z\"/><path d=\"M325 339C363 324 397 304 423 281C420 259 435 246 452 252C472 258 477 281 462 294C453 303 442 303 433 298C407 328 369 353 329 369L325 339Z\"/><path d=\"M211 340C187 316 169 287 155 257C135 253 128 234 139 221C151 207 172 212 178 228C182 238 178 246 173 252C186 276 204 298 224 317L211 340Z\"/><path d=\"M233 325C219 290 207 259 202 230C183 220 183 202 196 191C212 179 231 189 233 205C235 216 229 224 222 228C226 259 238 286 251 315L233 325Z\"/><path d=\"M253 322C251 282 251 246 253 211C235 199 239 179 253 172C270 164 288 176 287 193C287 204 280 211 272 214C269 250 272 286 275 322H253Z\"/><path d=\"M276 324C290 293 301 262 308 234C294 219 300 200 315 195C333 189 349 204 344 221C341 231 333 237 326 238C321 268 309 302 296 335L276 324Z\"/><path d=\"M295 343C320 317 338 290 350 263C337 248 342 230 358 225C375 220 390 234 386 250C384 262 375 268 367 268C356 301 336 331 315 356L295 343Z\"/><path d=\"M160 323C181 305 217 300 255 302C297 301 335 310 351 331C357 354 337 377 313 389C303 407 305 430 318 447C326 455 324 463 310 466C280 474 231 474 201 466C187 463 185 455 193 447C206 429 208 407 197 389C171 377 151 351 160 323Z\"/>",
 "alga": "<path  d=\"M62 19c-22.537 0-41 18.463-41 41s18.463 41 41 41s41-18.463 41-41s-18.463-41-41-41m170.977 9.97c-16.978-.922-52.997 72.088-53.834 113.33c-.66 32.469 37.967 56.928 38.736 89.393c.857 36.173-28.546 58.95-38.397 101.532c-4.527 15.463 7.926 38.252 15.096 49.978c5.663 9.118 12.2 16.656 18.686 21.809c-6.163-28.894-5.196-59.292-.19-87.715c3.262-18.52 13.862-33.667 22.492-47.83s15.138-26.884 14.37-39.817c-.804-13.533-10.378-26.05-22.053-39.97s-25.352-29.016-28.285-49.514c-2.168-17.163 6.516-40.209 12.607-57.103l16.598 6.964c-6.53 15.961-11.005 30.288-11.387 47.59c1.947 13.606 12.458 26.428 24.258 40.496s24.992 29.612 26.23 50.469c1.15 19.365-8.029 35.584-16.966 50.252S233.15 307.076 230.8 320.42c-5.584 31.704-5.592 65.596 3.924 95.435c3.243 10.172 9.433 22.86 16.734 35.637a64 64 0 0 0 2.748-7.888c2.602-9.482 2.37-19.766-.57-24.102l14.898-10.104c8.174 12.053 6.356 26.848 3.03 38.97c-1.664 6.06-3.884 11.553-6.323 16.048c-.948 1.746-1.924 3.336-2.998 4.807a401 401 0 0 0 6.057 9.13A376 376 0 0 0 279.604 494h32.675c11.057-41.657-56.394-96.948-56.656-147.092c-.218-41.702 40.04-78.813 34.764-120.181c-4.188-32.838-41.059-53.739-50.657-85.42c-10.862-35.856 8.339-109.356-5.959-112.237a6 6 0 0 0-.794-.1M85 60c0 12.81-10.19 23-23 23S39 72.81 39 60c0-.124.008-.247.01-.371c2.796 2.023 6.204 3.236 9.865 3.236c9.282 0 17-7.718 17-17c0-3.219-.945-6.24 4.344-7.194C75.507 37.716 85 47.638 85 60m247.488 17.32c-18.119 0-33 14.882-33 33c0 18.12 14.881 33 33 33c18.12 0 33-14.88 33-33c0-18.118-14.88-33-33-33m5.315 18.96c5.7 2.11 9.685 7.532 9.685 14.04c0 8.391-6.609 15-15 15c-7.773 0-14.005-5.676-14.883-13.181c1.7.688 3.544 1.08 5.467 1.08c8.119 0 14.893-6.774 14.893-14.893c0-.695-.066-1.375-.162-2.047zm-37.315 45.04c-9.282 0-17 7.718-17 17s7.718 17 17 17s17-7.717 17-17c0-9.282-7.717-17-17-17m66.848 24.186a3.4 3.4 0 0 0-.596.039c-10.503 1.68 19.336 71.981 9.67 106.182c-5.636 19.943-32.977 29.52-37.213 49.808c-4.903 23.485 16.947 46.093 16.408 70.078c-.733 32.688-42.238 68.245-22.625 94.405c5.256 7.009 11.776-1.035 18.069-5.704a305 305 0 0 0 13.517-13.082a48 48 0 0 1-4.837-6.308a51 51 0 0 1-7.993-30.42l17.973.986c-.454 8.28 2.082 14.906 5.164 19.703c.595.927 1.21 1.753 1.82 2.522c1.635-2.015 3.157-3.972 4.41-5.776c6.183-8.891 11.334-18.161 11.418-25.935c.152-13.948-9.391-28.598-20.005-44.688c-10.614-16.089-22.44-34.122-19.098-55.761c2.02-13.086 11.901-20.663 19.61-26.848s13.486-11.354 14.833-16.244l17.354 4.781c-3.455 12.54-13.41 19.473-20.924 25.502s-12.346 10.775-13.084 15.557c-2.083 13.492 5.89 27.273 16.332 43.101c10.442 15.829 23.216 33.198 22.982 54.795c-.158 14.627-8.032 26.515-14.638 36.016c-8.105 11.656-20.935 24.708-32.735 35.424c-.136.124-.268.238-.404.361h34.926c9.11-3.612 17.256-8.636 23.16-14.686c20.682-21.19 11.655-57.69 4.309-88.726c-4.341-18.338-33.18-41.566-32.676-66.156c.405-19.792 28.159-32.332 28.457-52.125c.591-39.28-40.65-106.57-53.584-106.801m-288.252 5.137q-.304.015-.59.068c-10.503 1.94 12.938 49.915 9.668 74.863c-2.726 20.794-21.818 37.342-23.867 58.213C61.632 330.902 81.385 356.79 80 384c-1.724 33.881-50.665 71.441-31.268 97.729c4.765-4.382 10.554-10.11 16.575-16.625c13.477-14.583 27.891-33.125 33.732-46.319c5.181-11.703 6.3-26.25 4.834-40.08c-4.093-21.186-19.261-39.903-20.545-59.387c-1.076-20.698 9.154-37.472 11.904-52.1c2.151-11.44 5.143-36.394 5.143-36.394l17.875 2.117s-2.876 24.561-5.328 37.604c-3.574 19.007-12.318 34.359-11.617 47.838c3.083 21.238 18.184 39.242 20.468 58.424c1.699 16.013.694 33.525-6.273 49.263c-7.594 17.154-22.785 35.897-36.975 51.25a330 330 0 0 1-13.828 14.106c18.087 3.662 43.034-6.147 55.946-17.62c28.862-25.645 32.23-64.006 20.91-108.853c-7.237-28.668-22.264-48.927-20.48-74.678c1.085-15.683 27.202-25.725 18.622-43.33c-14.053-28.836-47.91-76.956-60.611-76.302M458.82 289.986c-7.618 0-14.66 2.639-20.267 7.035a15.3 15.3 0 0 0-5.24 5.118c-4.674 5.698-7.493 12.965-7.493 20.847c0 18.12 14.882 33 33 33c18.12 0 33-14.88 33-33c0-18.118-14.88-33-33-33m1.924 18.133c7.453.924 13.076 7.131 13.076 14.867c0 8.391-6.609 15-15 15c-7.843 0-14.127-5.776-14.914-13.382a14.5 14.5 0 0 0 2.063.164c8.118 0 14.892-6.774 14.892-14.893c0-.594-.046-1.178-.117-1.756M172.037 379.66c-3.674 46.106 5.923 85.524 35.01 114.34h50.219a432 432 0 0 1-3.82-5.482c-12.572-18.375-25.576-40.12-33.094-59.407c-17.026-4.533-30.563-19.501-41.065-36.412a160 160 0 0 1-7.25-13.039\"/>"
};
/* animação de carregamento: maré em degradê com o palhaço branco surfando a onda da frente.
   Ciclo de 4 s que termina no mesmo quadro em que começa. Quem prefere menos movimento vê a cena parada. */
let TYL_N=0;
const TYL_V=(()=>{ const t=[],r=[]; for(let i=0;i<=96;i++){ const f=i/96,x=1+78*f,X=x+80+40*((2*f)%1),k=Math.floor(X/20),s=X/20-k,g=k%2?1:-1;
  t.push(x.toFixed(1)+" "+(54+g*14*s*(1-s)).toFixed(2)); r.push((Math.atan(g*.7*(1-2*s))*180/Math.PI*.24).toFixed(1)); } return {t:t.join(";"),r:r.join(";")}; })();
function tyLoadSvg(id,px,mv){ const W="t20 0 ".repeat(11), an=(ty,v,d)=>mv?`<animateTransform attributeName="transform" type="${ty}" ${v} dur="${d}" repeatCount="indefinite"/>`:"";
  const fish=`<g transform="rotate(36) scale(.036) translate(-256 -256)" fill="#fff">${CAT_ICON.peixes}</g>`;
  return `<svg width="${px}" height="${px}" viewBox="0 0 80 80" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="70" y2="70"><stop offset="0" stop-color="#c2187a"/><stop offset=".5" stop-color="#7b3fe4"/><stop offset="1" stop-color="#0b8fb0"/></linearGradient>`+
  `<clipPath id="${id}o"><circle cx="40" cy="40" r="29"/></clipPath><clipPath id="${id}b"><path d="M-80 40 q10 -5 20 0 ${W}V90 H-80z">${an("translate",'from="-40 0" to="0 0"',"2s")}</path></clipPath>`+
  `<clipPath id="${id}f"><path d="M-80 45 q10 -7 20 0 ${W}V90 H-80z">${an("translate",'from="0 0" to="-40 0"',"2s")}</path></clipPath></defs>`+
  `<circle cx="40" cy="40" r="31" fill="none" stroke="url(#${id}g)" stroke-width="3"/><g clip-path="url(#${id}o)"><g clip-path="url(#${id}b)"><rect width="80" height="80" fill="url(#${id}g)" opacity=".45"/></g>`+
  `<g clip-path="url(#${id}f)"><rect width="80" height="80" fill="url(#${id}g)"/></g>`+
  (mv?`<g>${an("translate",`values="${TYL_V.t}"`,"4s")}<g>${an("rotate",`values="${TYL_V.r}"`,"4s")}${fish}</g></g>`:`<g transform="translate(40 50.5)">${fish}</g>`)+`</g></svg>`; }
function tyLoader(label,px){ const mv=!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
  return `<div class="ty-load" role="status"${label?"":` aria-label="${esc(tt("Carregando…"))}"`}>${tyLoadSvg("tyl"+(++TYL_N),px||56,mv)}${label?`<span>${esc(label)}</span>`:""}</div>`; }
function catIcon(k){ return `<svg class="cico" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false">${CAT_ICON[k]||CAT_ICON.corais}</svg>`; }
/* v1.171: foto vinda de link da internet é sempre referência e não tem luz azul nem branca.
   Fotos de referência antigas (gravadas com luz e como capa) são tratadas do mesmo jeito só na exibição; nada é alterado no banco.
   Ordem: fotos reais da luz escolhida, depois reais da outra luz, por último as de referência (aparecem nas duas luzes). */
function isRefPh(c,id){ return !!id&&(c.gallery||[]).some(g=>g&&g.id===id&&g.ref); }
function refIds(c){ return (c.gallery||[]).filter(g=>g&&g.ref&&g.id).slice().sort((a,b)=>a.d<b.d?1:-1).map(g=>g.id); }
function coverFor(c, light){ const cv=c.cover||{}; const other = light==="blue"?"white":"blue"; if(cv[light]&&!isRefPh(c,cv[light])) return {id:cv[light],fallback:false}; if(cv[other]&&!isRefPh(c,cv[other])) return {id:cv[other],fallback:true}; const r=refIds(c)[0]; return r?{id:r,fallback:false,ref:true}:null; }
function realFor(c,light){
  const out=[]; const add=id=>{ if(id&&!out.includes(id)&&!isRefPh(c,id)) out.push(id); };
  add((c.cover||{})[light]);
  (c.gallery||[]).slice().sort((a,b)=>a.d<b.d?1:-1).forEach(g=>{ if(g.light===light&&!g.ref) add(g.id); });
  return out;
}
function photosFor(c,light){ const out=realFor(c,light); refIds(c).forEach(id=>{ if(!out.includes(id)) out.push(id); }); return out; }
/* etiquetas sobre a foto: uma linha só no topo; à esquerda luz, data e contagem, à direita "referência". Quebra de linha em vez de sobrepor. */
function ltTag(l){ return `<span class="tag tagl"><span class="dot ${l}"></span>${l==="blue"?tt("Azul"):tt("Branca")}</span>`; }
const REF_TAG=`<span class="tag tagref" title="${tt("Foto da internet")}">${tt("Da internet")}</span>`;
function tagRow(left,right){ return (left?`<span class="trow${right?" wref":""}">${left}</span>`:"")+(right||""); }
function tapPh(h,attrs){ return h.replace('<div class="ph','<div '+attrs+' role="button" class="ph tap'); }
function photoBox(c, light, extraTag, frag, rotate){
  if(rotate&&!frag){
    const o=light==="blue"?"white":"blue"; const a=realFor(c,light), bo=realFor(c,o).filter(id=>!a.includes(id)), rf=refIds(c).filter(id=>!a.includes(id)&&!bo.includes(id));
    const list=a.map(id=>[id,light]).concat(bo.map(id=>[id,o]),rf.map(id=>[id,""]));
    if(list.length>1){
      const mixed=a.length&&bo.length;
      return `<div class="ph rot">${list.map(([id,l],i)=>`<div class="rs ${i===0?"on":""}"><img data-pid="${esc(id)}" ${thumbSrc(id)} alt="${!l?tt("{n}, foto da internet",{n:esc(c.name)}):l==="blue"?tt("{n} sob luz azul",{n:esc(c.name)}):tt("{n} sob luz branca",{n:esc(c.name)})}" loading="lazy">${tagRow((l&&(mixed||!a.length)?ltTag(l):"")+`<span class="tag tagcount">${tt("{n} fotos",{n:list.length})}</span>`,l?"":REF_TAG)}</div>`).join("")}${extraTag||""}</div>`;
    }
  }
  let pick = null;
  if(frag){ const p=frag.photos||{}; const o=light==="blue"?"white":"blue"; if(p[light]) pick={id:p[light],fallback:false}; else if(p[o]) pick={id:p[o],fallback:true}; }
  if(!pick) pick = coverFor(c, light);
  const k=catOf(c);
  if(!pick) return `<div class="ph empty k-${k.k}" aria-label="${tt("{c} sem foto",{c:esc(capWord(k))})}" role="img">${catIcon(k.k)}${extraTag||""}</div>`;
  const isRef=isRefPh(c,pick.id);
  const tag = tagRow(pick.fallback&&!isRef ? ltTag(light==="blue"?"white":"blue") : "", isRef?REF_TAG:"");
  return `<div class="ph"><img data-pid="${esc(pick.id)}" ${thumbSrc(pick.id)} alt="${isRef?tt("{n}, foto da internet",{n:esc(c.name)}):(pick.fallback?(light==="blue"?"white":"blue"):light)==="blue"?tt("{n} sob luz azul",{n:esc(c.name)}):tt("{n} sob luz branca",{n:esc(c.name)})}" loading="lazy">${tag}${extraTag||""}</div>`;
}
let toastT; function toast(msg, err){ const t=$("#toast"); t.textContent=msg; t.className="toast on"+(err?" err":""); clearTimeout(toastT); toastT=setTimeout(()=>t.className="toast",err?4200:1600); }
function errMsg(e){ const c=e&&e.code; const em=String((e&&e.message)||""); if(e&&(/^Sem conexão/.test(em)||em.indexOf(tt("Sem conexão"))===0)) return em; if(c==="conflict") return tt("Não salvei: esta ficha mudou em outro aparelho. Feche e abra de novo para ver a versão nova."); if(c==="42501"||/row-level security|Unauthorized|403/i.test(em)) return tt("Você não tem permissão para mudar isso. Confira se entrou com a conta certa."); if(e&&/Failed to fetch|NetworkError/i.test(em)) return tt("Sem conexão. Tente de novo quando a internet voltar."); if(c==="quota_exceeded") return tt("O espaço de armazenamento do app acabou. Avise em Conta → Reportar um problema."); if(c==="invalid_argument") return tt("Não deu para salvar. Confira os campos e, se o aquário for de outra pessoa, se o seu acesso permite editar."); if(c==="resource_exhausted") return tt("Muitas alterações seguidas. Espere alguns segundos e salve de novo."); return tt("Não deu para salvar agora. Tente de novo em instantes."); }
function setBanner(t){ const b=$("#banner"); b.classList.remove("loading"); b.textContent = t||""; }
function lightSeg(){ return `<div class="seg" role="group" aria-label="${tt("Luz da foto")}">
  <button data-act="light" data-l="blue" aria-pressed="${S.light==="blue"}"><span class="dot blue"></span>${tt("Azul")}</button>
  <button data-act="light" data-l="white" aria-pressed="${S.light==="white"}"><span class="dot white"></span>${tt("Branca")}</button></div>`; }

/* ---------- views ---------- */
function sortedTests(){ return S.tests.slice().sort((a,b)=>tkey(a)<tkey(b)?-1:1); }
function hasParams(t){ return PARAMS.some(p=>t[p.k]!=null)||Object.keys(t).some(k=>/^x_/.test(k)&&t[k]!=null); }
function lastTestRec(){ const ts=sortedTests().filter(hasParams); return ts[ts.length-1]||null; }
function lastTpaRec(){ const ts=sortedTests().filter(t=>t.tpa); return ts[ts.length-1]||null; }
function latestFor(p){ const ts=sortedTests(); for(let i=ts.length-1;i>=0;i--){ if(ts[i][p.k]!=null) return ts[i]; } return null; }

function lastCards(){
  const t=lastTestRec(), a=lastTpaRec();
  const n=t?daysSince(t.date):null; const tone=n==null?"":n<=7?"ok":n<=14?"warn":"bad";
  const big=n==null?"—":n<=0?tt("hoje"):n===1?tt("ontem"):tt("{n} dias",{n:tNum(n)});
  const lh=S.ro&&!roView("parametros")?"":' href="#parametros"';
  const c1=`<a class="card pn-lc ${tone?"t-"+tone:""}"${lh}><span class="pn-lk">${tt("Último teste")}</span><span class="pn-lv">${big}</span><span class="pn-ls small muted">${t?fmtDate(t.date):tt("Nenhum teste registrado")}</span></a>`;
  const m=a?daysSince(a.date):null;
  const c2=`<a class="card pn-lc"${lh}><span class="pn-lk">${tt("Última TPA")}</span><span class="pn-lv num">${a?esc(volTxt(a.tpaL)):"—"}</span><span class="pn-ls small muted">${a?fmtDate(a.date)+" · "+(m>0?ttn(m,"há {n} dia","há {n} dias"):tt("hoje")):tt("Nenhuma TPA registrada")}</span></a>`;
  return c1+c2;
}
/* ---------- compartilhamento por link (v1.161) ----------
   Dono: tabela shares (RLS só do dono). Visitante: função share_view(token) devolve só o aquário escolhido e as páginas marcadas (v1.176), sem valores pagos, preços e ex-habitantes. */
const OFF_OK=new Set(["lang","rpfab","rpopen","rpclose","rpkind","rpfotox","rpaflt","newtest","edittest","deltest","usostats","rmtoggle","rmtab","rmedit","light","fsopen","fsclose","fsbg","fsrow","layout","fset","spset","spclr","fcat","fclear","open","rsmap","rsmapsel","rsall","close","carprev","carnext","gocat","rsflt","theme","exportar","signout","tptoggle","tpselect","gowish","exf","bgclose","convite","pmore","tper","stabhow","stabgo"]);
const RO_OK=new Set(["light","fsopen","fsclose","fsbg","fsrow","layout","fset","spset","spclr","fcat","fclear","open","rsmap","rsmapsel","rsall","close","bgclose","carprev","carnext","gocat","rsflt","farol","gowish","pmore","tper","stabhow","stabgo"]);

function modalTest(){
  const P=!S.editTest&&S.testPre; if(!S.editTest&&!S.tNow) S.tNow=nowTime(); /* v1.256: hora de quando tocou em registrar, editável */ const t=S.editTest||Object.assign({date:today(),time:S.tNow||"",qual:{}},P?{tpa:!!P.tpa,tpaL:P.tpaL}:{}); const isNew=!t.id; const rmL=P&&S.rmLink&&rmGet(S.rmLink);
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Teste de água")}">
    <div class="mhead"><h2>${tt(isNew?"Registrar teste ou TPA":"Editar registro")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <form class="mbody" id="testform">
      ${rmL?`<div class="t-rmlink">${tt("Lembrete: <b>{n}</b>. Salvar este registro marca o lembrete como feito.",{n:esc(rmL.name)})}</div>`:""}
      ${t._pend?`<div class="t-pend" role="status">${t._err?tt("Este teste não subiu: {e} Toque em Salvar para tentar de novo ou em Descartar.",{e:esc(t._err)}):tt("Este teste está guardado no aparelho e sobe sozinho quando a internet voltar.")}</div>`:(isNew&&(S.off||navigator.onLine===false))?`<div class="t-pend" role="status">${tt("Sem conexão: o teste fica guardado no aparelho e sobe sozinho quando a internet voltar.")}</div>`:""}
      <div class="form">
        <div class="field"><label for="t-date">${tt("Data")}</label><input id="t-date" name="date" type="date" required value="${esc(t.date)}"></div>
        <div class="field"><label for="t-time">${tt("Hora")}</label><input id="t-time" name="time" placeholder="${tt("~20h30")}" value="${esc(t.time||"")}"></div>
        ${isNew&&!S.ro&&!S.off?`<div class="field wide"><button type="button" class="btn" data-act="icpimport">${tt("Importar laudo ICP (PDF)")}</button></div>`:""}
        ${tFields(t)}
        <div class="field wide tpa-f"><label class="tpa-ck"><input type="checkbox" id="t-tpa" name="tpa" ${t.tpa?"checked":""} onchange="document.getElementById('t-tpal-f').hidden=!this.checked"> ${tt("Fiz TPA")}</label>
          <div id="t-tpal-f" ${t.tpa?"":"hidden"}><label for="t-tpal">${vU()==="gal"?tt("Galões trocados"):tt("Litros trocados")}</label><span class="tpa-l"><input id="t-tpal" name="tpal" inputmode="decimal" autocomplete="off" oninput="const v=this.value.replace(/[^0-9.,]/g,'');if(v!==this.value)this.value=v" placeholder="${tt("ex.: 20")}" value="${t.tpaL!=null?esc(volIn(t.tpaL)):""}"><span aria-hidden="true">${vU()==="gal"?"gal":"L"}</span></span></div></div>
        <div class="field wide"><label for="t-obs">${tt("Observações")}</label><textarea id="t-obs" name="obs" placeholder="${tt("TPA, dosagens, novos corais, comportamento…")}">${esc(t.obs||"")}</textarea></div>
      </div>
      <span class="small muted">${tt("Use vírgula ou ponto. Para leituras abaixo da escala do kit, digite “&lt;0,01”. Campos vazios ficam sem medição. Para registrar só a TPA, marque “Fiz TPA” e deixe os parâmetros vazios.")}</span>
      <div class="toolbar" style="justify-content:space-between">
        ${isNew?"<span></span>":`<button type="button" class="btn ghost danger" data-act="deltest">${tt(S.confirm.test?(t._pend?"Toque de novo para descartar":"Toque de novo para apagar"):(t._pend?"Descartar":"Apagar teste"))}</button>`}
        <button type="submit" class="btn primary">${tt("Salvar")}</button></div>
    </form></div></div>`;
}
function ncThumb(light){
  const id=S.nc.cover[light]; const isRef=S.nc.gallery.some(g=>g.id===id&&g.ref);
  return `<div class="ncph"><div class="ph ${id?"":"empty tap k-"+((GROUP_CAT[S.nc.group]||CATS[0]).k)}" ${id?"":`data-act="ncphoto" data-l="${light}" role="button" aria-label="${light==="blue"?tt("Enviar foto azul"):tt("Enviar foto branca")}"`}>${id?`<img data-pid="${esc(id)}" src="${esc(imgURL(id))}" alt="">`:`<span class="small">${tt("sem foto")}</span>`}${tagRow("",isRef?REF_TAG:"")}</div>
    <span class="small"><span class="dot ${light}"></span> ${light==="blue"?tt("Azul"):tt("Branca")}</span>
    <button class="btn sm" type="button" data-act="ncphoto" data-l="${light}">${tt(id?"Trocar":"Enviar")}</button></div>`;
}
function modalNewCoral(){
  const n=S.nc;
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Novo coral")}">
    <div class="mhead"><h2>${tt("Adicionar coral")}</h2><button class="btn" data-act="close">${tt("Fechar")}</button></div>
    <form class="mbody" id="coralform">
      <div class="form">
        <div class="field wide"><label for="n-name">${tt("Nome")}</label><input id="n-name" data-nc="name" required value="${esc(n.name)}" placeholder="Zoanthus Utter Chaos"></div>
        <div class="field"><label for="n-group">${tt("Grupo")}</label><select id="n-group" data-nc="group">${CATS[0].groups.map(g=>`<option value="${g}" ${n.group===g?"selected":""}>${GROUP_LABEL[g]}</option>`).join("")}</select></div>
        ${speciesField("n","data-nc",n.group,n.species,n.spOther)}
        <div class="field"><label for="n-polyps">${tt("Pólipos/bocas na primeira muda")}</label><input id="n-polyps" data-nc="polyps" type="number" min="0" value="${esc(n.polyps)}"></div>
        <div class="field"><label for="n-origin">${tt("Origem")}</label><input id="n-origin" data-nc="origin" value="${esc(n.origin)}" placeholder="${tt("Loja, leilão, display…")}"></div>
        <div class="field"><label for="n-dip">${tt("Dip feito em")}</label><input id="n-dip" data-nc="dippedAt" type="date" value="${esc(n.dippedAt)}"></div>
      </div>
      <div class="sec"><h3>${tt("Fotos (opcional)")}</h3>
        <div class="ncphotos">${ncThumb("blue")}${ncThumb("white")}</div>${(()=>{ const r=S.nc.gallery.filter(g=>g.ref).length; return r?`<span class="small muted">${ttn(r,"+ {n} foto da internet","+ {n} fotos da internet")}</span>`:""; })()}
        <div><button class="btn sm ghost" type="button" data-act="webtoggle" aria-expanded="${!!S.webOpen}">${tt("Buscar na internet")}</button></div>
        ${S.webOpen?webPanel({name:n.name||""}):""}
      </div>
      <span class="small muted">${tt("Coral de terceiros entra só depois de dip e inspeção.")}</span>
      <div class="toolbar" style="justify-content:flex-end"><button type="submit" class="btn primary" ${S.saving?"disabled":""}>${tt("Adicionar")}</button></div>
    </form></div></div>`;
}
/* carrossel em loop: uma cópia da última foto antes da primeira e uma da primeira depois da última;
   ao parar numa cópia, salta sem animação para a foto real. Assim arrastar e as setas dão a volta nos dois sentidos. */
function carReal(c){ const n=c.querySelectorAll(".slide:not(.clone)").length, w=Math.max(1,c.clientWidth); const loop=!!c.querySelector(".clone");
  const i=Math.round(c.scrollLeft/w); return {n,w,loop,i,r:loop?((i-1)%n+n)%n:i}; }
function carFix(c){ const k=carReal(c); if(!k.loop) return k; if(k.i===0||k.i>k.n){ c.scrollLeft=(k.r+1)*k.w; return carReal(c); } return k; }
function setupCarousel(){
  const car=document.getElementById("car"); if(!car) return;
  const dots=document.getElementById("cardots"), loop=!!car.querySelector(".clone");
  let start=0; if(S.carTo){ const ids=photosFor(S.draft,S.light); start=Math.max(0,ids.indexOf(S.carTo)); S.carTo=null; }
  const pos=start+(loop?1:0); if(pos){ car.scrollLeft=pos*car.clientWidth; requestAnimationFrame(()=>{ car.scrollLeft=pos*car.clientWidth; }); }
  const settle=()=>{ const k=carReal(car); if(Math.abs(car.scrollLeft-k.i*k.w)>2) return; const f=carFix(car); if(dots) [...dots.children].forEach((d,j)=>d.classList.toggle("on",j===f.r)); };
  let t; car.addEventListener("scroll",()=>{ clearTimeout(t); t=setTimeout(settle,140); },{passive:true});
  car.addEventListener("scrollend",()=>{ clearTimeout(t); settle(); });
}
/* setas do carrossel: avançam uma foto; as cópias nas pontas fazem a volta */
function carGo(d){ const c=$("#car"); if(!c) return; const k=carFix(c); if(k.n<2) return;
  const to=k.loop?k.i+d:(((k.i+d)%k.n)+k.n)%k.n; c.scrollTo({left:to*k.w,behavior:"smooth"}); }
/* v1.166: ficha-resumo ao fundo enquanto a edição aberta por ela está por cima (#modalUnder, sem ids e sem toque) */
function edUnderPut(ov,id){ const u=$("#modalUnder"); if(!u||!ov) return; const st=ov.scrollTop; const car=ov.querySelector(".car"); const cl=car?car.scrollLeft:0;
  ov.querySelectorAll("[id]").forEach(e=>e.removeAttribute("id")); ov.removeAttribute("data-act"); ov.setAttribute("inert",""); ov.classList.remove("ed-stack","ed-in");
  u.innerHTML=""; u.appendChild(ov); u.dataset.id=id; ov.scrollTop=st; if(car) car.scrollLeft=cl; }
function edUnderMove(id){ const ov=$("#modal .overlay"); if(ov&&S.modalKind==="resumo"&&S.rsId===id) edUnderPut(ov,id); }
function edUnderSync(){ const u=$("#modalUnder"); if(!u) return; const want=S.modalKind==="coral"&&S.editBack&&S.draft&&!S.isNew?S.editBack:null;
  if(!want){ if(u.firstChild) u.innerHTML=""; delete u.dataset.id; return; }
  if(u.dataset.id===want&&u.firstChild) return;
  S.rsId=want; const t=document.createElement("div"); t.innerHTML=modalResumo(); const ov=t.firstElementChild; u.innerHTML=""; delete u.dataset.id; if(ov) edUnderPut(ov,want); }
function renderModal(){ try{ rpFabSync(); }catch(e){}
  { const k=S.modalKind==="lib"||S.modalKind==="praga"?"biblioteca":S.modalKind==="icp"?"icp":null; if(k&&!odOk(k)){ odNeed(k).then(()=>renderModal(),odFail); return; } } /* v1.223: parte ainda não carregada */
  if(S.modalKind==="resumo"&&!odOk("biblioteca")) odNeed("biblioteca").then(()=>{ if(S.modalKind==="resumo") renderModal(); },()=>{}); /* v1.223: fotos e botões de Parecidos */
  const m=$("#modal"); const u=$("#modalUnder");
  const usc=S.modalKind==="resumo"&&u&&u.firstElementChild&&u.dataset.id===S.rsId?u.firstElementChild.scrollTop:null;
  edUnderSync();
  if(!S.modalKind){ m.innerHTML=""; document.body.style.overflow=""; modalHistSync(); return; }
  const ov=m.querySelector(".overlay"); const sc=usc!=null?usc:ov?ov.scrollTop:0; const md0=ov&&ov.querySelector(":scope>.modal"); const msc=md0?md0.scrollTop:0;
  m.innerHTML = S.modalKind==="perfil"?modalPerfil(): S.modalKind==="unid"?modalUnid(): S.modalKind==="lib"?modalLib(): S.modalKind==="praga"?modalPraga(): S.modalKind==="resumo"?modalResumo(): S.modalKind==="coral"?(S.draft&&S.draft.wish?modalWish():modalCoral()): S.modalKind==="test"?modalTest(): S.modalKind==="tanks"?modalTanks(): S.modalKind==="tank"?modalTank(): S.modalKind==="targets"?modalTargets(): S.modalKind==="rem"?modalRem(): S.modalKind==="rmprontos"?modalRmProntos(): S.modalKind==="plist"?modalPList(): S.modalKind==="pform"?modalPForm(): S.modalKind==="icp"?modalIcp(): modalNewCoral();
  document.body.style.overflow="hidden"; const nov=m.querySelector(".overlay");
  if(nov){ if(S.modalKind==="coral"&&u&&u.firstChild){ nov.classList.add("ed-stack"); if(S.edIn) nov.classList.add("ed-in"); } nov.scrollTop=sc; const md=nov.querySelector(":scope>.modal"); if(md&&nov.classList.contains("ed-stack")) md.scrollTop=msc; }
  S.edIn=false; setupCarousel(); modalHistSync();
}
/* fechar sempre responde: sem alterações fecha; com alterações pergunta uma vez (nunca salva sozinho) */
function askDiscard(onDiscard){ const host=$("#askhost"); if(!host||host.innerHTML) return;
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" data-ask="bg"><div class="modal narrow sheet" role="alertdialog" aria-modal="true" aria-label="${tt("Descartar alterações?")}">
    <div class="mhead"><h2>${tt("Descartar alterações?")}</h2></div>
    <div class="mbody"><p class="small muted">${tt("O que você mudou ainda não foi salvo.")}</p>
      <div class="toolbar"><button class="btn primary danger-bg" type="button" data-ask="go">${tt("Descartar")}</button><button class="btn ghost" type="button" data-ask="no">${tt("Continuar editando")}</button></div></div></div></div>`;
  S.askOpen=true;
  host.querySelector('[data-ask="bg"]').addEventListener("click",e=>{ e.stopPropagation(); const a=e.target.closest("[data-ask]"); if(!a) return; const k=a.dataset.ask;
    if(k==="bg"&&e.target!==a) return; askClose(); if(k==="go") onDiscard(); }); }
function askClose(){ const host=$("#askhost"); if(host) host.innerHTML=""; S.askOpen=false; }
function coralChanged(){ if(S.modalKind!=="coral"||!S.draft) return false; if(!S.isNew) return !!S.dirty;
  if((S.newUploads||[]).length) return true; return JSON.stringify(S.draft)!==S.draftOrig; }
function closeModal(){
  if(S.askOpen) return;
  if(S.merge&&S.modalKind==="coral"){ if(S.saving) return; S.merge=null; S.dirty=false; S.confirmClose=false; closeModalNow(true); toast(tt("Aglutinação desfeita. Nada foi alterado.")); return; }
  if(S.saving) return;
  if(S.modalKind==="tank"){ if(tkDirty()) askDiscard(()=>closeTankForm()); else closeTankForm(); return; }
  if(S.modalKind==="perfil"){ const go=()=>{ S.prf=null; closeModalNow(); }; if(prfDirty()) askDiscard(go); else go(); return; }
  if(S.modalKind==="tanks"){ const go=()=>{ S.tkOrder=null; closeModalNow(); }; if(orderDirty()) askDiscard(go); else go(); return; }
  if(S.modalKind==="test"){ if(S.testDirty) askDiscard(closeModalNow); else closeModalNow(); return; }
  if(S.modalKind==="rem"){ if(rmDirty()) askDiscard(closeModalNow); else closeModalNow(); return; }
  if(S.modalKind==="plist"){ if(S.saving) return; if(plDirty()) askDiscard(closeModalNow); else closeModalNow(); return; }
  if(S.modalKind==="pform"){ A.pfback(); return; }
  if(S.modalKind==="icp"){ if(S.saving) return; askDiscard(closeModalNow); return; }
  if(S.modalKind==="targets"){ const back=()=>{ if(S.tg&&S.tg.mode==="one"&&S.tg.from==="all"&&S.tgAll){ S.tg=S.tgAll; S.tgAll=null; renderModal(); tgShowSel(); } else closeModalNow(); }; if(tgDirty()) askDiscard(back); else back(); return; }
  if(S.modalKind==="coral"&&coralChanged()){ askDiscard(async()=>{ if(!S.isNew) await discardCoral(); closeModalNow(true); }); return; }
  closeModalNow(true); }
/* back=true: se a edição foi aberta pela ficha-resumo (e o habitante continua no aquário), volta para a ficha em vez de fechar tudo */
function closeModalNow(back){ S.tNow=null; S.unid=null; const rb=back===true&&S.modalKind==="coral"&&S.editBack&&!S.isNew&&S.allCorals.some(c=>c.id===S.editBack&&!c.gone)?S.editBack:null; closeRsMap(); S.merge=null; if(S.logC){ $("#cropper").innerHTML=""; S.logC=null; } S.pendingDeletes=[]; if(S.isNew&&S.newUploads&&S.newUploads.length&&S.sb){ S.sb.storage.from("photos").remove(S.newUploads).catch(()=>{}); } S.isNew=false; if(S.modalKind==="newcoral"&&S.nc&&S.nc.uploads.length&&S.sb){ S.sb.storage.from("photos").remove(S.nc.uploads).catch(()=>{}); S.nc.uploads=[]; } S.modalKind=null; S.draft=null; S.tg=null; S.tgAll=null; S.tgDrag=null; S.editTest=null; S.testDirty=false; S.rm=null; S.rmOrig=null; S.rmp=null; S.pl=null; S.pf=null; S.icp=null; S.icpAll=false; S.rmLink=null; S.testPre=null; S.confirm={}; S.dirty=false; S.confirmClose=false; S.newUploads=[]; S.editBack=null; if(rb){ S.rsId=rb; S.rsAll=false; S.modalKind="resumo"; } renderModal(); }

/* ---------- saving ---------- */
const saveT={}, pending={}, chains={};
function snapHistory(c){ const t=totals(c), d=today(); c.history=c.history||[]; const h=c.history; if(h.length&&h[h.length-1].d===d) h[h.length-1]={d,frags:t.frags,polyps:t.polyps}; else h.push({d,frags:t.frags,polyps:t.polyps}); }
(function(){ let tm=null, n=0, btn=null;
  const stop=()=>{ if(tm){ clearTimeout(tm); tm=null; } if(btn&&n>0){ S.polHeld=true; renderModal(); setTimeout(()=>{ S.polHeld=false; },400); } btn=null; n=0; };
  const step=()=>{ if(btn&&S.draft&&btn.dataset.act==="qty"){ const d=+btn.dataset.d*(n>=25?5:1); const v=Math.max(1,qtyOf(S.draft)+d); S.draft.qty=v; saveCoral(900); n++; const inp=$("#cf-qty"); if(inp) inp.value=v; if(v===1&&d<0){ stop(); return; } tm=setTimeout(step, n<6?160:n<25?80:60); return; }
    const f=btn&&S.draft&&fragById(btn.dataset.frag); if(!f){ stop(); return; } const d=+btn.dataset.d*(n>=25?5:1);
    f.polyps=Math.max(0,(+f.polyps||0)+d); snapFrag(f); snapHistory(S.draft); saveCoral(900); n++;
    const inp=document.querySelector(`.polin[data-frag="${CSS.escape(f.id)}"]`); if(inp) inp.value=f.polyps;
    if(f.polyps===0&&d<0){ stop(); return; } tm=setTimeout(step, n<6?160:n<25?80:60); };
  document.addEventListener("pointerdown",e=>{ const b=e.target.closest('[data-act="pol"],[data-act="qty"]'); if(!b) return; btn=b; n=0; tm=setTimeout(step,450); });
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>document.addEventListener(ev,e=>{ if(ev==="pointerleave"&&e.target!==document) return; if(btn) stop(); }));
  document.addEventListener("contextmenu",e=>{ if(e.target.closest('[data-act="pol"],[data-act="qty"]')) e.preventDefault(); });
})();
function snapFrag(f){ const d=today(); f.history=f.history||[]; const h=f.history; if(h.length&&h[h.length-1].d===d) h[h.length-1]={d,polyps:+f.polyps||0}; else h.push({d,polyps:+f.polyps||0}); }
function newFrags(c){ const K=catOf(c); if(K.frags&&!(c.frags||[]).length){ const f={id:rid("f"),label:Ucap(K,1)+" 1",polyps:K.polyps?1:0,status:"matriz",photos:{},history:[]}; snapFrag(f); c.frags=[f]; } }
function setCat(K){ S.draft.group=K.groups[0]; S.draft.species=""; S.spOther=false;
  if(S.draft.wish) return;
  if(S.isNew){ const untouched=(S.draft.frags||[]).length===1&&!Object.keys(S.draft.frags[0].photos||{}).length&&!S.draft.frags[0].price; if(!K.frags&&untouched) S.draft.frags=[]; else if(K.frags) newFrags(S.draft); if(K.frags&&untouched) S.draft.frags[0].label=Ucap(K,1)+" 1"; if(!K.dip) S.draft.dippedAt=""; else if(!S.dipTouched) S.draft.dippedAt=S.draft.addedAt||""; S.draft.frags.forEach(f=>{ if(!K.polyps) f.polyps=0; }); }
  snapHistory(S.draft); }
/* busca de espécie pelo nome: a partir de 3 letras, em qualquer posição, sem acento */
function normTxt(x){ return String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[-_/]/g," ").toLowerCase(); }
/* v1.202: busca do log no banco sem diferença de acento nem maiúscula. Vira regex do Postgres (imatch): "anemona" acha "Anêmona". */
const ACC_RX={a:"aáàâãäAÁÀÂÃÄ",e:"eéèêëEÉÈÊË",i:"iíìîïIÍÌÎÏ",o:"oóòôõöOÓÒÔÕÖ",u:"uúùûüUÚÙÛÜ",c:"cçCÇ",n:"nñNÑ"};
function accentRx(q){ return [...normTxt(q).trim().replace(/\s+/g," ")].map(ch=>ACC_RX[ch]?"["+ACC_RX[ch]+"]":ch===" "?"[-_/ ]":/[.^$*+?()[\]{}|\\]/.test(ch)?"\\"+ch:ch).join(""); }
/* palavras extras para a busca (família, apelidos), por gênero */
const SP_EXTRA = {"Montipora digitata":"forest fire",Zoanthus:"zoa","Australophyllia wilsoni":"symphyllia wilsoni, wilsoni, aussie wilsoni, brain",Holothuria:"pepino do mar, sea cucumber",Isostichopus:"pepino do mar, sea cucumber, pepino brasileiro",Stichopus:"pepino do mar, sea cucumber",Bohadschia:"pepino do mar, sea cucumber, leopard",Actinopyga:"pepino do mar, sea cucumber",Thelenota:"pepino do mar, prickly redfish",Afrocucumis:"pepino do mar, dwarf black",Pentacta:"pepino do mar, cactus",Pseudocolochirus:"pepino do mar, sea apple, maçã do mar",Colochirus:"pepino do mar",Synapta:"pepino do mar, medusa worm",Euapta:"pepino do mar, synapta, medusa worm",Synaptula:"pepino do mar",Sabellastarte:"poliqueta, verme espanador, feather duster, havaiana, hawaiian",Bispira:"poliqueta, verme espanador, feather duster, cluster duster",Protula:"poliqueta, coconut, coco, verme de tubo",Spirobranchus:"poliqueta, árvore de natal","Verme espanador":"poliqueta, feather duster, sabellidae",Sarcophyton:"leather, couro, alcyoniidae",Sinularia:"leather, couro, alcyoniidae",Lobophytum:"leather, couro, alcyoniidae",Cladiella:"leather, couro, alcyoniidae",Klyxum:"leather, couro, alcyoniidae",Rhytisma:"leather, couro, alcyoniidae",Goniopora:"flowerpot",Physogyra:"pearl bubble",Hydnophora:"horn coral",Tubipora:"organ pipe","Blastomussa wellsi":"welsi, wellsii",Mespilia:"ouriço-bola","Homophyllia bowerbanki":"micro bowerbanki, micromussa bowerbanki, acanthastrea bowerbanki","Homophyllia australis":"scoly australiana, acanthastrea australis",Ecsenius:"blenny, blênio",Salarias:"blenny, blênio",Meiacanthus:"blenny, blênio",Atrosalarias:"blenny, blênio",Ophioblennius:"blenny, blênio",Scartella:"blenny, blênio",Emblemaria:"blenny, blênio",Gobiodon:"goby, gobi",Elacatinus:"goby, gobi",Amblyeleotris:"goby, gobi",Cryptocentrus:"goby, gobi",Stonogobiops:"goby, gobi",Koumansetta:"goby, gobi",Valenciennea:"goby, gobi",Signigobius:"goby, gobi",Lotilia:"goby, gobi",Amblygobius:"goby, gobi",Coryphopterus:"goby, gobi",Ptereleotris:"goby, gobi",Nemateleotris:"dartfish, goby, gobi","Fimbriaphyllia yaeyamaensis":"frog yamamensis, yamamensis, yaeyamensis, octospawn, octo spawn, Euphyllia yaeyamaensis","Fimbriaphyllia sp.":"hibrido, híbrido, Euphyllia sp.","Ofiúro":"ofiuro, ofiuroide, ofiuris, serpente, estrela-serpente, brittle star, serpent star",Ophiarachna:"ofiuro, ofiuroide, ofiuris, serpente, estrela-serpente, brittle star, serpent star",Ophioderma:"ofiuro, ofiuroide, serpente, estrela-serpente, brittle star, serpent star",Ophiolepis:"ofiuro, ofiuroide, serpente, estrela-serpente, brittle star, serpent star",Zebrasoma:"tang, cirurgião",Acanthurus:"tang, cirurgião",Ctenochaetus:"tang, cirurgião",Paracanthurus:"tang, cirurgião, dory, regal tang, hippo tang",Naso:"tang, cirurgião",Prionurus:"tang, cirurgião",Clibanarius:"ermitão, paguro, hermit",Calcinus:"ermitão, paguro, hermit",Paguristes:"ermitão, paguro, hermit",Doryrhamphus:"pipefish, peixe-cachimbo",Dunckerocampus:"pipefish, peixe-cachimbo",Entacmaea:"bubble tip, rainbow, anêmona",Archaster:"sand cleaner, sand sifting star","Amphiprion ocellaris":"nemo, ocellaris clownfish","Amphiprion percula":"nemo, percula clownfish",Zanclus:"idolo mouro, idolo mourisco, moorish idol, zanclus",Stenorhynchus:"caranguejo aranha, aranha, arrow crab, spider crab, flecha",Mithraculus:"mithrax, emerald",Maguimithrax:"mithrax","Lysmata wurdemanni":"peppermint shrimp, come aiptasia","Lysmata boggessi":"peppermint shrimp, come aiptasia, bailarino","Lysmata ankeri":"peppermint shrimp, come aiptasia, bailarino",Lysmata:"lysmata, cleaner",Stenopus:"boxer shrimp, camarão boxeador",Thor:"camarao dançarino",Halymenia:"dragon breath, bafo de dragao",Tridacna:"tridacna, clam, giant clam, ostra gigante",Hippopus:"tridacna, clam",Trochus:"caramujo, snail, trochus snail",Turbo:"caramujo, snail, turbo snail",Tectus:"caramujo, snail, tectus snail",Cerithium:"caramujo, snail, cerith",Nassarius:"caramujo, snail, nassarius snail",Astraea:"caramujo, snail, astrea, astraea snail",Strombus:"caramujo, snail, conch",Conomurex:"caramujo, snail, conch",Nerita:"caramujo, snail, nerite",Stomatella:"caramujo, snail",Tegula:"caramujo, snail, tegula snail",Fromia:"estrela fromia, fromia star",Linckia:"estrela linckia",Echinaster:"estrela vermelha, red star",Tripneustes:"ouriço, urchin",Echinometra:"ouriço, urchin",Diadema:"ouriço, urchin",Salmacis:"ouriço, urchin",Lytechinus:"ouriço, urchin",Eucidaris:"ouriço, urchin, ouriço satélite",Pterois:"lionfish, peixe leão",Dendrochirus:"lionfish, peixe leão",Hippocampus:"seahorse, cavalo marinho",Oxycirrhites:"hawkfish",Neocirrhites:"hawkfish",Cirrhitichthys:"hawkfish, peixe gavião",Paracirrhites:"hawkfish, peixe gavião",Amblycirrhitus:"hawkfish, peixe gavião",Gymnothorax:"moreia, moray, eel",Echidna:"moreia, moray, eel",Gymnomuraena:"moreia, moray, eel",Rhinomuraena:"moreia, moray, eel",Siganus:"rabbitfish, peixe coelho, foxface",Opistognathus:"jawfish",Canthigaster:"baiacu, toby, puffer",Arothron:"baiacu, puffer",Diodon:"baiacu, puffer",Ostracion:"boxfish, peixe cofre",Lactoria:"cowfish, peixe vaca, peixe cofre",Centropyge:"anjo anão, dwarf angel, pygmy angel",Pomacanthus:"anjo, angelfish",Holacanthus:"anjo, angelfish",Chaetodon:"borboleta, butterflyfish",Heniochus:"borboleta, bannerfish",Cirrhilabrus:"fairy wrasse, bodião fada",Paracheilinus:"flasher wrasse, bodião flasher",Halichoeres:"wrasse, bodião",Pseudocheilinus:"wrasse, bodião",Thalassoma:"wrasse, bodião",Pseudanthias:"anthias",Chromis:"chromis, donzela",Chrysiptera:"donzela, damsel",Dascyllus:"donzela, damsel, humbug",Pseudochromis:"dottyback, pseudochromis",Gramma:"gramma, grama",Synchiropus:"mandarim, mandarin, dragonete, dragonet",Pterapogon:"cardinal, cardinalfish",Sphaeramia:"cardinal, cardinalfish",Apogon:"cardinal, cardinalfish",Acreichthys:"filefish, peixe lima, come aiptasia",Oxymonacanthus:"filefish, peixe lima",Balistes:"trigger, gatilho",Melichthys:"trigger, gatilho, cangulo",Lysiosquilla:"mantis, louva-a-deus",Octopus:"octopus",Esponja:"sponge",Tunicado:"tunicate, ascídia, ascidia","Copépodes":"copepods, pods","Anfípodes":"amphipods, pods",Heteractis:"anêmona, anemone",Stichodactyla:"anêmona, anemone, carpet anemone",Macrodactyla:"anêmona, long tentacle anemone",Fimbriaphyllia:"hammer, frogspawn, euphyllia",Radianthus:"anêmona, anemone",Nemanthias:"anthias",Mirolabrichthys:"anthias",Azurina:"chromis, donzela",Pteropterus:"lionfish, peixe leão",Sclerophytum:"leather, couro, alcyoniidae","Fimbriaphyllia ancora":"Euphyllia ancora","Fimbriaphyllia divisa":"Euphyllia divisa","Fimbriaphyllia paradivisa":"Euphyllia paradivisa","Sclerophytum flexibile":"Sinularia flexibilis","Sclerophytum asterolobatum":"Sinularia asterolobata","Sinularia brassica":"Sinularia dura","Acropora muricata":"Acropora formosa","Blastomussa merleti":"Blastomussa merletti","Caulastraea":"Caulastrea","Radianthus magnifica":"Heteractis magnifica","Radianthus crispa":"Heteractis crispa","Radianthus malu":"Heteractis malu","Radianthus doreensis":"Macrodactyla doreensis","Phymanthus crucifer":"Epicystis crucifer","Amphiprion biaculeatus":"Premnas biaculeatus","Zebrasoma velifer":"Zebrasoma veliferum","Azurina cyanea":"Chromis cyanea","Azurina multilineata":"Chromis multilineata","Nemanthias dispar":"Pseudanthias dispar","Nemanthias bicolor":"Pseudanthias bicolor","Mirolabrichthys evansi":"Pseudanthias evansi","Mirolabrichthys tuka":"Pseudanthias tuka","Pictichromis paccagnellae":"Pseudochromis paccagnellae","Pictichromis diadema":"Pseudochromis diadema","Zoramia leptacanthus":"Zoramia leptacantha","Centropyge loriculus":"Centropyge loricula","Ostracion cubicum":"Ostracion cubicus","Pteropterus radiatus":"Pterois radiata","Pteropterus antennatus":"Pterois antennata","Eques lanceolatus":"Equetus lanceolatus","Lysiosquilla":"Lysiosquillina"};
/* palavras do grupo (v1.73): entram na busca de toda espécie do grupo, sem aparecer como apelido */
const GROUP_EXTRA = {"palhaco": "palhaço, clownfish, clown", "cirurgiao": "cirurgião, tang, surgeonfish", "gobi": "goby, gobi, blenny, blênio", "bodiao": "bodião, wrasse", "donzela": "donzela, damsel", "anthias": "anthias", "pseudo": "dottyback", "cardinal": "cardinal, cardinalfish", "dragonete": "mandarim, dragonete", "anjo": "anjo, angelfish, angel", "anjogrande": "anjo, angelfish, angel", "borboleta": "borboleta, butterflyfish", "baiacu": "baiacu, puffer", "gatilho": "peixe-porco, gatilho, triggerfish", "leao": "peixe-leão, lionfish, escorpião", "cavalo": "cavalo-marinho, seahorse, pipefish, peixe-cachimbo", "gaviao": "peixe-gavião, hawkfish", "moreia": "moreia, moray, enguia, eel", "camarao": "camarão, shrimp", "caranguejo": "caranguejo, crab", "caramujo": "caramujo, snail", "ourico": "ouriço, urchin", "estrela": "estrela-do-mar, starfish, sea star", "pepino": "pepino-do-mar, sea cucumber", "molusco": "molusco", "anemona": "anêmona, anemone", "macroalga": "macroalga, macroalgae"};
const SP_INDEX = GROUPS.flatMap(g=>(SPECIES[g]||[]).map(sp=>{ const x=((SP_EXTRA[sp.split(" (")[0]]||"")+","+(SP_EXTRA[sp.split(" ")[0]]||"")).split(",").map(t=>t.trim()).filter(Boolean); const b=normTxt(sp+" "+(GROUP_SHORT[g]||"")); const tn=tspName(normTxt(sp.split(" (")[0]).replace(/\s+/g," ").trim()); return {g,sp,b,x,n:b+" "+normTxt((tn||"")+" "+x.join(" ")+" "+(GROUP_LABEL[g]||"")+" "+(GROUP_EXTRA[g]||""))}; }));
function spLabel(sp){ const m=/^(.*?) \((.*)\)$/.exec(sp); const l=m?{pop:m[2],sci:m[1]}:{pop:"",sci:sp};
  l.main=l.pop; const t=tspName(normTxt(l.sci).replace(/\s+/g," ").trim()); if(t){ l.pop=t; l.main=t.split(", ")[0]; } return l; } /* v1.227: nome popular no idioma ativo */
/* v1.227: como a espécie aparece numa lista (o valor salvo continua o do código, em português) */
function spShow(sp){ const l=spLabel(sp); return l.pop?l.sci+" ("+l.pop+")":l.sci; }
function suggHTML(q){ const n=normTxt(q).trim(); if(n.length<3) return "";
  // procura a frase inteira; se não achar, vai tirando palavras do fim ("Frammer Yellow" acha Frammer)
  const tk=n.split(/\s+/).filter(Boolean); let all=SP_INDEX.filter(x=>x.n.includes(n)), m=n;
  for(let k=tk.length;!all.length&&k>0;k--){ const ws=tk.slice(0,k).filter(w=>w.length>=3||k===1); if(!ws.length) continue; m=ws.join(" "); all=SP_INDEX.filter(x=>ws.every(w=>x.n.includes(w))); }
  const hits=all.slice(0,12); if(!hits.length) return "";
  return hits.map(x=>{ const l=spLabel(x.sp), K=GROUP_CAT[x.g]; const ws=m.split(" "); const al=ws.every(w=>x.b.includes(w))?"":(x.x.find(t=>ws.some(w=>normTxt(t).includes(w)))||"");
    return `<button type="button" class="sugg" data-act="sugpick" data-g="${esc(x.g)}" data-sp="${esc(x.sp)}"><span>${esc(l.main?l.main.charAt(0).toUpperCase()+l.main.slice(1):l.sci)}${al?` <span class="muted">· ${esc(al)}</span>`:""}</span><span class="small muted">${l.pop?`<i>${esc(l.sci)}</i> · `:""}${esc(K.l)}${K.groups.length>1?" · "+esc(GROUP_SHORT[x.g]):""}</span>${legChip(legOf({species:x.sp,group:x.g}))}</button>`; }).join("")+(all.length>hits.length?`<div class="small muted" style="padding:8px 12px">${ttn(all.length-hits.length,"Mais {n} resultado: continue digitando","Mais {n} resultados: continue digitando")}</div>`:""); }
function updateSugg(q){ const b=$("#cf-sugg"); if(!b) return; const h=suggHTML(q); b.innerHTML=h; b.hidden=!h; if(h) requestAnimationFrame(()=>{ const ov=b.closest(".overlay"), bar=$("#savebar"); if(!ov) return; const r=b.getBoundingClientRect(), lim=(bar?bar.getBoundingClientRect().top:innerHeight)-8; if(r.bottom>lim){ const md=ov.classList.contains("ed-stack")&&b.closest(".modal"); const sc=md&&md.scrollHeight>md.clientHeight+1?md:ov; sc.scrollTop+=Math.min(r.bottom-lim, r.top-80); } }); }
function saveCoral(){ if(!S.draft) return; S.dirty=true; S.confirmClose=false; updateSaveBar(); }
function saveBar(){
  if(S.merge) return mergeBar();
  if(S.isNew){ const w=S.draft&&S.draft.wish; return `<div class="mfoot dirty edit" id="savebar"><span class="st">${tt(S.saving?"Adicionando…":w?"Ainda não adicionado à Wishlist":"Novo habitante ainda não adicionado")}</span>
    <button class="btn ghost" data-act="close" ${S.saving?"disabled":""}>${tt("Cancelar")}</button>
    <button class="btn primary" data-act="savecoral" ${S.saving?"disabled":""}>${tt(w?"Adicionar à Wishlist":"Adicionar habitante")}</button></div>`; }
  return `<div class="mfoot ${S.dirty?"dirty":""} edit" id="savebar"><span class="st">${tt(S.saving?"Salvando…":S.dirty?"Alterações não salvas":"Tudo salvo")}</span>
    <button class="btn ghost" data-act="discard" data-close="1" ${S.dirty&&!S.saving?"":"disabled"}>${tt("Descartar")}</button>
    <button class="btn primary" data-act="savecoral" ${S.dirty&&!S.saving?"":"disabled"}>${tt("Salvar alterações")}</button></div>`;
}
function updateSaveBar(){ const b=$("#savebar"); if(b) b.outerHTML=saveBar(); }
async function saveCoralNow(){
  if(S.merge){ await mergeCommit(); return; }
  if(!S.draft||!S.dirty||S.saving) return;
  if(!String(S.draft.name||"").trim()){ S.confirmClose=false; renderModal(); toast(tt("Informe o nome."),true); setTimeout(()=>{ const n=$("#cf-name"); if(n) n.focus(); },60); return; }
  const id=S.draft.id; const c=clone(S.draft); delete c.id; c.updatedAt=new Date().toISOString();
  S.saving=true; updateSaveBar();
  const wasNew=S.isNew;
  try{ await S.db.doc("corals/"+id).set(c); S.dirty=false; S.confirmClose=false; S.newUploads=[]; S.isNew=false;
    const del=(S.pendingDeletes||[]).splice(0); if(del.length) trashPhotos(del.map(g=>({path:g.id,kind:"coral",ref_id:id,ref_name:c.name||"",item:g}))); toast(wasNew?(c.wish?tt("Adicionado à Wishlist"):catOf(c).addMsg):tt("Alterações salvas")); }
  catch(e){ toast(errMsg(e),true); }
  finally{ S.saving=false; if(S.modalKind==="coral") renderModal(); }
}
async function discardCoral(){
  S.merge=null;
  const up=(S.newUploads||[]).slice(); S.newUploads=[];
  if(up.length&&S.sb){ try{ await S.sb.storage.from("photos").remove(up); }catch(_){} }
  if(S.isNew){ S.dirty=false; S.confirmClose=false; return; }
  const fresh=S.draft&&S.allCorals.find(c=>c.id===S.draft.id); if(fresh) S.draft=clone(fresh);
  S.dirty=false; S.confirmClose=false; S.galleryPick=null; S.pendingDeletes=[];
}
function fragById(fid){ return (S.draft.frags||[]).find(f=>f.id===fid); }
/* ---------- actions ---------- */
const A = {
  async signout(){ const n=Q.mine().length; if(n&&!(await askLeave(n))) return; if(n) await OFF.qClear(Q.uid()).catch(()=>{}); Q.items=Q.items.filter(i=>i.uid!==Q.uid()); if(window.tyUso) tyUso.forget(); await OFF.clear(); if(S.off||navigator.onLine===false||(S.session&&S.session.offline)){ try{ await S.sb.auth.signOut({scope:"local"}); }catch(_){} } else { const r=await S.sb.auth.signOut(); if(r&&r.error){ try{ await S.sb.auth.signOut({scope:"local"}); }catch(_){} } } },
  /* v1.231: o backup leva também lembretes, links, convidados e histórico (sem internet, só o que está no aparelho) */
  async exportar(){ const out={exportedAt:new Date().toISOString(),app:APP_VERSION,tanks:S.tanks,tests:S.allTests.map(t=>Object.assign({tankId:tankOf("tests",t.id)},t)),corals:S.allCorals.map(c=>Object.assign({tankId:tankOf("corals",c.id)},c)),reminders:(S.allRems||[]).map(r=>Object.assign({tankId:tankOf("reminders",r.id)},r))};
    if(!S.off&&navigator.onLine!==false&&S.sb&&S.session&&!S.session.offline){ const me=myUid();
      const get=async(q)=>{ try{ const {data,error}=await q; if(error) throw error; return data||[]; }catch(_){ return null; } };
      out.shareLinks=await get(S.sb.from("shares").select("tank_id,scope,pages,expires_at,created_at").order("created_at"));
      out.guests=await get(S.sb.from("members").select("email,nome,status,all_tanks,tank_ids,created_at,accepted_at").eq("owner_id",me).order("created_at"));
      const hist=[]; for(let i=0;i<20;i++){ const pg=await get(S.sb.from("audit_log").select("at,tank_id,entity,entity_id,name,action,changes").order("at",{ascending:false}).order("id",{ascending:false}).range(i*1000,i*1000+999)); if(!pg){ if(!hist.length) out.history=null; break; } hist.push(...pg); if(pg.length<1000) break; }
      if(out.history!==null) out.history=hist; }
    const blob=new Blob([JSON.stringify(out,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="tankyou-backup-"+today()+".json"; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},1000); },
  authmode(el){ S.authMode=el.dataset.m||"login"; render(); },
  changepass(){ location.hash="#senha"; }, /* v1.254: senha nova com código de 6 dígitos (js/seguranca.js) */
  theme(el){ applyTheme(el.dataset.t); render(); },
  lang(el){ const l=el.dataset.l; if(!LANGS[l]||l===LANG) return; if(window.tyUso&&!S.ro) tyUso.ev("trocou_idioma",l); langSet(l,S.sb,!!(S.session&&S.session.user&&S.session.user.id&&!S.session.offline)); }, /* v1.226 */
  usostats(){ if(!tyUso.isOn()){ tyUso.actions.usostats(); return; }
    askSheet(tt("Desligar as estatísticas de uso?"),`<p class="small muted">${tt("As estatísticas não levam seu nome, seu e-mail nem nada do que você cadastra. Elas mostram quais partes do app são usadas e são importantes para melhorar o Tank You.")}</p><p class="small muted">${tt("Tem certeza de que quer desligar?")}</p>`,
      `<button class="btn primary" type="button" data-ask="keep">${tt("Manter ligado")}</button><button class="btn ghost" type="button" data-ask="off">${tt("Desligar")}</button>`,
      k=>{ if(k==="off") tyUso.actions.usostats(); else tyUso.ev("manteve_estatisticas"); }); }, usodays(el){ tyUso.actions.usodays(el); }, usomine(){ tyUso.actions.usomine(); },
  async sendreset(){ const email=S.session&&S.session.user&&S.session.user.email; if(!email) return; const {error}=await S.sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}); if(error) toast(authErr(error),true); else { if(window.tyUso) tyUso.ev("pediu_nova_senha","conta"); toast(tt("Link enviado para o seu e-mail")); if(S.recovery&&!S.recoveryForced){ S.recovery=false; render(); } } },
  async savecoral(el){ await saveCoralNow(); if(!S.dirty && S.modalKind==="coral"){ closeModalNow(true); } },
  async discard(el){ await discardCoral(); if(el.dataset.close) closeModalNow(true); else renderModal(); },
  keepediting(){ S.confirmClose=false; renderModal(); },
  async ncphoto(el){ if(!S.sb||!S.session){ toast(tt("Entre na sua conta para enviar fotos."),true); return; }
    const f=await pickFile(); if(!f) return; let src; try{ src=await loadImage(f); }catch(e){ toast(tt("Formato de imagem não suportado. Use JPG ou PNG."),true); return; }
    const cv=await openCropper(src); if(!cv) return; const l=await askLight(); if(!l) return;
    const id=await uploadCanvas(cv); if(!id||S.modalKind!=="newcoral") return; ncPlace(l,id,""); },
  webtoggle(){ S.webOpen=!S.webOpen; S.webBlob=null;S.webUrl=""; renderModal(); },
  async webimport(el){
    const i=document.getElementById("web-url"); const url=i?i.value.trim():"";
    try{
      if(!S.webBlob&&url){ await webLoadUrl(url); }
      if(S.webBlob){ await importBlob(S.webBlob,S.webSrc||""); return; }
      if(!url){ webSt(tt("Cole o link ou a imagem primeiro."),true); toast(tt("Cole o link ou a imagem primeiro."),true); }
      else toast(tt("Não consegui baixar essa imagem. Veja o aviso no bloco."),true);
    }catch(err){ webSt(err.message||tt("Não deu para importar. Tente de novo."),true); toast(err.message||tt("Não deu para importar. Tente de novo."),true); }
  },
  cancelpass(){ S.recovery=false; render(); },
  light(el){ S.light=el.dataset.l; S.galleryPick=null; if(S.modalKind==="coral"||S.modalKind==="resumo"||S.modalKind==="lib") renderModal(); render(); },
  fsopen(){ fsOpen(); },
  fsclose(){ fsClose(); },
  fsbg(el,e){ if(e.target===el) fsClose(); },
  fsrow(el){ S.fsRow=S.fsRow===el.dataset.s?null:el.dataset.s; S.fsReveal=!!S.fsRow; drawFS(); },
  layout(el){ S.layout[S.view]=el.dataset.m; try{ localStorage.setItem("ty-layout",JSON.stringify(S.layout)); }catch(e){} render(); },
  farol(el){ farolOpen(el); },
  fset(el){ const F=S.F[S.view]; if(!F) return; const k=el.dataset.k, v=el.dataset.v; if(v==="") F[k]=[]; else { if(k==="group"){ const fk=F.cat?catByKey(F.cat):null; F.group=fa(F,"group").filter(g=>!fk||GROUP_CAT[g]===fk); } const a=fa(F,k).slice(), i=a.indexOf(v); if(i>=0) a.splice(i,1); else a.push(v); F[k]=a; } saveF(); render(); },
  spset(el){ const F=S.F[S.view]; if(!F) return; const k=el.dataset.a, v=+el.dataset.v, a=(F.sp[k]||[]).slice(), i=a.indexOf(v); if(i>=0) a.splice(i,1); else a.push(v); if(a.length) F.sp[k]=a; else delete F.sp[k]; saveF(); render(); },
  fnop(){ const F=S.F[S.view]; if(!F) return; F.noprice=!F.noprice; if(F.noprice){ F.pmin=""; F.pmax=""; } saveF(); render(); },
  pclr(){ const F=S.F[S.view]; if(!F) return; F.pmin=""; F.pmax=""; F.noprice=false; saveF(); render(); },
  spclr(el){ const F=S.F[S.view]; if(!F) return; delete F.sp[el.dataset.a]; saveF(); render(); },
  rsflt(el){ const c=S.allCorals.find(x=>x.id===S.rsId); if(!c||c.gone) return; const view=c.wish?"wishlist":"habitantes", F=S.F[view];
    Object.assign(F,{q:"",sort:"name",group:[],photo:[],store:[],prio:[],comp:[],cat:catOf(c).k,sp:{[el.dataset.a]:el.dataset.v.split(",").map(Number)}}); S.fOpen=false; S.spOpen=null; saveF(); closeModalNow();
    setTimeout(()=>{ if(S.view!==view){ history.replaceState(null,"","#"+view); S.view=view; } render(); window.scrollTo(0,0); },90); },
  sugpick(el){ const g=el.dataset.g, sp=el.dataset.sp, K=GROUP_CAT[g]; if(!K||!S.draft) return;
    if(catOf(S.draft)!==K) setCat(K); S.draft.group=g; S.draft.species=sp; S.spOther=false;
    const l=spLabel(sp); S.draft.name=l.main?l.main.charAt(0).toUpperCase()+l.main.slice(1):l.sci;
    renderModal(); saveCoral(); setTimeout(()=>{ const n=$("#cf-name"); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } },60); },
  fcat(el){ const F=S.F[S.view==="wishlist"?"wishlist":"habitantes"]; F.cat=el.dataset.v; if(F.cat){ const fk=catByKey(F.cat); F.group=fa(F,"group").filter(g=>GROUP_CAT[g]===fk); } saveF(); render(); },
  fclear(){ const F=S.F[S.view]; if(!F) return; Object.assign(F,{sort:"name",group:[],photo:[],fav:[],store:[],prio:[],comp:[],sp:{},pmin:"",pmax:"",noprice:false}); saveF(); render(); },
  open(el){ if(S.swSup&&Date.now()-S.swSup<350) return; if(el.closest&&el.closest(".wsw.open")){ swClose(); return; } openResumo(el.dataset.id); },
  wedit(el){ wmenuClose(); swClose(); openCoral(el.dataset.id); },
  wmenu(el){ wmenuOpen(el); },
  wbuy(el){ wmenuClose(); swClose(); wishBuy(el.dataset.id); },
  wdel(el){ wmenuClose(); swClose(); wishDel(el.dataset.id); },
  rsedit(){ const id=S.rsId; closeRsMap(); edUnderMove(id); S.edIn=true; openCoral(id,true); },
  rsphadd(){ const id=S.rsId; photoSrcAsk(k=>{ if(S.rsId!==id||S.modalKind!=="resumo") return; closeRsMap(); edUnderMove(id); S.edIn=true; openCoral(id,true); photoGo(k); }); },
  phadd(){ photoAskFlow(); },
  rsmap(){ openRsMap(); },
  rsall(){ S.rsAll=true; renderModal(); },
  close(){ closeModal(); },
  bgclose(el,e){ if(e.target===el) closeModal(); },
  plist(){ plOpen(); },
  plhide(el){ const g=S.pl; if(!g) return; const k=el.dataset.k; g.hidden=g.hidden.includes(k)?g.hidden.filter(x=>x!==k):g.hidden.concat(k); renderModal(); },
  pledit(el){ pfOpen(el.dataset.k,"plist"); },
  pladd(){ pfOpen(null,"plist"); },
  plcopy(){ const g=S.pl; if(!g) return; if(g.copyTo){ g.copyTo=null; g.copyPick=false; } else g.copyPick=!g.copyPick; renderModal(); },
  plcopyto(el){ const g=S.pl; if(!g) return; g.copyTo=el.dataset.id||null; g.copyPick=false; renderModal(); },
  plsave(){ plSave(); },
  pfback(){ if(!S.pf) return; const from=S.pf.from; S.pf=null; S.confirm={}; if(from==="chart"){ closeModalNow(); return; } S.modalKind="plist"; renderModal(); },
  pfdel(){ const f=S.pf, g=S.pl; if(!f||!g||!f.k) return; if(!S.confirm.pfdel){ pfRead(); S.confirm={pfdel:true}; renderModal(); return; }
    g.custom=g.custom.filter(c=>c.k!==f.k); g.order=g.order.filter(k=>k!==f.k); g.hidden=g.hidden.filter(k=>k!==f.k); g.addOthers=g.addOthers.filter(k=>k!==f.k); const from=f.from; S.pf=null; S.confirm={}; S.modalKind="plist"; if(from==="chart") plSave(); else renderModal(); },
  icpimport(){ if(!S.db||S.ro){ toast(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui."),true); return; } const go=()=>{ const i=document.createElement("input"); i.type="file"; i.accept="application/pdf,.pdf"; i.style.display="none"; document.body.appendChild(i); i.addEventListener("change",()=>{ const f=i.files&&i.files[0]; i.remove(); if(f) odNeed("icp").then(()=>icpImport(f),odFail); }); i.click(); };
    if(S.testDirty) askDiscard(go); else go(); },
  icptrack(el){ const r=S.icp&&S.icp.rows[+el.dataset.i]; if(!r) return; r.track=!r.track; r.on=r.track; r.pu=r.u; renderModal(); },
  icpall(){ S.icpAll=true; renderModal(); },
  icpmark(){ icpMark(); },
  icpsave(){ icpSave(); },
  ptg(el){ const k=el.dataset.k; if(/^x_/.test(k)) pfOpen(k,"chart"); else openTargets("one",k); },
  tgpresets(){ if(S.modalKind==="targets"&&tgDirty()) askDiscard(()=>openTargets("all")); else openTargets("all"); },
  tgrow(el){ const g=S.tg; if(!g||g.mode!=="all") return; S.tgAll=g; S.tg=tgOne(el.dataset.k,g.vals[el.dataset.k],"all"); renderModal(); tgShowSel(); },
  tgtype(el){ const g=S.tg; if(!g||g.mode!=="all") return; const sc=el.parentNode.scrollLeft; const k=el.dataset.v; if(k==="custom") return; const pr=TG_PRESETS.find(x=>x.k===k); g.vals=pr?tgResolve(pr):tgDef(); renderModal(); const c=$(".tg-cards"); if(c) c.scrollLeft=sc; },
  tgresetall(){ const g=S.tg; if(!g||g.mode!=="all") return; g.vals=tgDef(); renderModal(); },
  tgreset(){ const g=S.tg; if(!g||g.mode!=="one") return; const p=tgP(g.k); g.lo=tgFmt(p,p.ok[0]); g.hi=tgFmt(p,p.ok[1]); g.hint=tt("Padrão do app: {a}.",{a:p.alvo}); g.ax=tgAxis(g.k,p.ok[0],p.ok[1],tgLast(p)); renderModal(); },
  tgchip(el){ const g=S.tg; if(!g||g.mode!=="one") return; const p=tgP(g.k), k=el.dataset.v, sc=el.parentNode.scrollLeft; const pr=TG_PRESETS.find(x=>x.k===k); const r=pr?tgResolve(pr)[g.k]:p.ok;
    g.lo=tgFmt(p,r[0]); g.hi=tgFmt(p,r[1]); g.hint=(pr?pr.l:tt("Padrão"))+": "+alvoTxt(p,r[0],r[1])+"."; g.ax=tgAxis(g.k,r[0],r[1],tgLast(p)); renderModal(); const c=$(".tg-chips"); if(c) c.scrollLeft=sc; },
  tgstep(el){ const g=S.tg; if(!g||g.mode!=="one") return; const p=tgP(g.k), w=el.dataset.w, d=+el.dataset.d, step=TG_STEP[g.k]; const cur=fromP(p,numOrNull(g[w])); if(cur==null) return;
    const [lo,hi]=tgRange(g); let v=+(cur+d*step).toFixed(p.d); v=Math.max(0,v); if(w==="lo"&&hi!=null) v=Math.min(v,+(hi-step).toFixed(p.d)); if(w==="hi"&&lo!=null) v=Math.max(v,+(lo+step).toFixed(p.d));
    g[w]=tgFmt(p,v); tgSync(); },
  convite(el){ const v=el.dataset.v||""; if(window.tyUso) tyUso.ev("convite_vazio",v);
    if(/parametros$/.test(v)) return A.newtest();
    if(/habitantes$/.test(v)) return A.newcoral();
    location.hash=libHref(); },
  tper(el){ const v=el.dataset.v; S.tPer=v==="c"?"c":+v; if(S.tPer==="c"&&!S.tFrom){ S.tFrom=isoAdd(today(),-29); S.tTo=today(); } tPerSave(); if(window.tyUso) tyUso.ev("periodo_tendencia",String(v)); render(); },
  stabhow(){ S.stabHow=!S.stabHow; if(S.stabHow&&window.tyUso) tyUso.ev("estabilidade_como"); render(); },
  stabgo(el){ if(window.tyUso) tyUso.ev("estabilidade_param",el.dataset.k||""); const k=el.dataset.k||""; location.hash="#parametros"; setTimeout(()=>{ const c=document.getElementById("pc-"+k); if(c) c.scrollIntoView({block:"start",behavior:"smooth"}); },200); },
  pmore(){ S.pMore=!S.pMore; if(S.pMore&&window.tyUso) tyUso.ev("mostrar_mais","parametros"); render(); },
  newtest(){ S.editTest=null; S.testDirty=false; S.tNow=null; S.modalKind="test"; renderModal(); },
  rmtoggle(){ S.rmOpen=!S.rmOpen; try{ localStorage.setItem("ty-rm-open",S.rmOpen?"1":"0"); }catch(_){} render(); },
  rmtab(el){ S.rmTab=el.dataset.v; render(); },
  rmdone(el){ rmDone(el.dataset.id); }, rmundo(el){ rmUndo(el.dataset.id); },
  pushon(){ pushOn(); }, pushoff(){ pushOff(); }, pushtest(){ pushTest(); },
  rmsnooze(el){ rmMark(el.dataset.id,"snooze"); }, rmskip(el){ rmMark(el.dataset.id,"skip"); },
  rmedit(el){ rmOpenEdit(el.dataset.id); }, rmnew(){ rmOpenNew(); },
  async rmqpause(el){ const r0=rmGet(el.dataset.id); if(!r0) return; const r=clone(r0); r.paused=!r.paused; if(!r.paused&&r.next&&r.next<today()) r.next=today();
    try{ await rmSave(r); toast(tt(r.paused?"Lembrete pausado":"Lembrete retomado")); }catch(e){ toast(errMsg(e),true); } },
  async rmqdel(el){ const id=el.dataset.id; if(S.rmqDel!==id){ S.rmqDel=id; clearTimeout(S.rmqDelT); S.rmqDelT=setTimeout(()=>{ if(S.rmqDel===id){ S.rmqDel=null; render(); } },4000); render(); return; }
    S.rmqDel=null; clearTimeout(S.rmqDelT); try{ await S.db.doc("reminders/"+id).delete(); toast(tt("Lembrete excluído")); }catch(e){ toast(errMsg(e),true); render(); } },
  rmprontos(){ if(S.modalKind==="rem"&&rmDirty()){ askDiscard(()=>{ S.rm=null; S.rmp={}; S.modalKind="rmprontos"; renderModal(); }); return; } S.rm=null; S.rmp={}; S.modalKind="rmprontos"; renderModal(); },
  rmpadd(){ rmProntosAdd(); },
  rmpre(el){ const p=RM_PRONTOS.flatMap(g=>g.items).find(x=>x.n===el.dataset.n); if(p&&S.rm){ rmApplyPre(S.rm,p); renderModal(); } },
  rmicon(el){ if(S.rm){ S.rm.icon=el.dataset.v; renderModal(); } },
  rmevery(el){ if(S.rm){ S.rm.every=+el.dataset.v; renderModal(); } },
  rmend(el){ if(!S.rm) return; const k=el.dataset.v, e=Object.assign({},S.rm.end||{});
    if(k==="never"){ delete S.rm.end; renderModal(); return; }
    e.k=k; if(!e.since) e.since=rmStamp(); if(k==="count"&&!e.n) e.n=3; if(k==="date"&&!e.date) e.date=rmAdd(S.rm.next||today(),Math.max(1,(S.rm.mode==="dias"?7:+S.rm.every||1)*2)); S.rm.end=e; renderModal(); },
  rmendn(el){ if(!S.rm) return; S.rm.end=Object.assign({},S.rm.end||{},{k:"count",n:+el.dataset.v}); renderModal(); },
  rmrestart(){ if(!S.rm) return; rmRestart(S.rm); renderModal(); toast(tt("Começa de novo hoje. Toque em Salvar para confirmar.")); if(window.tyUso) tyUso.ev("repetiu_lembrete"); },
  rmrestartq(el){ const r0=rmGet(el.dataset.id); if(!r0) return; rmOpenEdit(r0.id); rmRestart(S.rm); renderModal(); if(window.tyUso) tyUso.ev("repetiu_lembrete"); },
  rmmode(el){ if(S.rm){ S.rm.mode=el.dataset.v; if(S.rm.mode==="dias"&&!(S.rm.days||[]).length) S.rm.days=[rmWd(S.rm.next||today())]; renderModal(); } },
  rmday(el){ if(!S.rm) return; const d=+el.dataset.v, a=new Set(S.rm.days||[]); a.has(d)?a.delete(d):a.add(d); S.rm.days=[...a].sort(); renderModal(); },
  rmparam(el){ if(!S.rm) return; const k=el.dataset.v, a=new Set(S.rm.params||[]); a.has(k)?a.delete(k):a.add(k); S.rm.params=PE().map(p=>p.k).filter(x=>a.has(x)); renderModal(); },
  async rmpause(){ if(!S.rm||!S.rm.id||S.saving) return; const r0=rmGet(S.rm.id); if(!r0) return; const r=clone(r0); r.paused=!r.paused; if(!r.paused&&r.next&&r.next<today()) r.next=today();
    S.saving=true; try{ await rmSave(r); S.saving=false; closeModalNow(); toast(tt(r.paused?"Lembrete pausado":"Lembrete retomado")); }catch(e){ S.saving=false; renderModal(); toast(errMsg(e),true); } },
  async rmdel(){ if(!S.rm||!S.rm.id) return; if(!armConfirm("rm")){ renderModal(); return; } try{ await S.db.doc("reminders/"+S.rm.id).delete(); closeModalNow(); toast(tt("Lembrete excluído")); }catch(e){ toast(errMsg(e),true); } },
  edittest(el){ const t=S.tests.find(x=>x.id===el.dataset.id); if(!t) return; if(S.off&&!t._pend){ toast(tt("Sem conexão: dá para ver, mas não para alterar. Espere a internet voltar."),true); return; } S.editTest=clone(t); S.testDirty=false; S.modalKind="test"; renderModal(); },
  async deltest(){ if(!armConfirm("test")){ renderModal(); return; } const id=S.editTest.id;
    if(S.editTest._pend){ try{ await Q.drop(id); if(window.tyUso) tyUso.ev("fila_descartou"); toast(tt("Teste descartado")); closeModalNow(); }catch(e){ toast(tt("Não consegui descartar."),true); } return; }
    if(S.off){ toast(tt("Sem conexão: dá para ver, mas não para alterar. Espere a internet voltar."),true); return; } try{ await S.db.doc("tests/"+id).delete(); toast(tt("Teste apagado")); closeModalNow(); }catch(e){ toast(errMsg(e),true); } },
  mergeopen(){ mergeSheet(); },
  mergeundo(){ mergeUndo(); },
  cancelmove(){ S.moveTo=null; S.moveToday=false; renderModal(); },
  async domove(){ const toW=S.moveTo==="__wish"; const to=toW?{id:S.tank,name:tt("Wishlist")}:S.tanks.find(t=>t.id===S.moveTo); if(!to||!S.draft||S.saving) return;
    if(!String(S.draft.name||"").trim()){ toast(tt("Informe o nome."),true); return; }
    const id=S.draft.id; const c=clone(S.draft); delete c.id; const fromW=!!c.wish;
    if(toW){ c.wish=true; c.priority=c.priority||"media"; } else if(fromW) wishToHab(c); else if(S.moveToday) c.addedAt=today();
    c.updatedAt=new Date().toISOString();
    S.saving=true; updateSaveBar();
    try{ await S.db.doc("corals/"+id).set(c,to.id); const del=(S.pendingDeletes||[]).splice(0); if(del.length) trashPhotos(del.map(g=>({path:g.id,kind:"coral",ref_id:id,ref_name:c.name||"",item:g})));
      S.dirty=false; S.newUploads=[]; S.saving=false; S.moveTo=null; S.moveToday=false; closeModalNow(); render(); toast(toW?tt("Movido para a Wishlist"):fromW?tt("Agora está em {t}",{t:to.name}):tt("Movido para {t}",{t:to.name})); }
    catch(e){ S.saving=false; toast(errMsg(e),true); renderModal(); } },
  gowish(){ if(location.hash!=="#wishlist") location.hash="#wishlist"; else render(); },
  gocat(el){ const w=el.dataset.w==='1', F=S.F[w?"wishlist":"habitantes"]; F.cat=el.dataset.v; const fk=catByKey(F.cat); F.group=fa(F,"group").filter(g=>GROUP_CAT[g]===fk); saveF(); const h=w?"#wishlist":"#habitantes"; if(location.hash!==h) location.hash=h; else render(); },
  newwish(){ const K=catByKey(S.F.wishlist.cat||"corais");
    const c={id:rid("c"),wish:true,name:"",group:K.groups[0],species:"",zone:"",priority:"media",maxPrice:"",notes:"",cover:{},gallery:[],frags:[],history:[]};
    S.draft=c; S.isNew=true; S.pendingDeletes=[]; S.dirty=true; S.confirmClose=false; S.newUploads=[]; S.webOpen=false; S.webBlob=null;S.webUrl=""; S.spOther=false; S.orOther=false; S.dipTouched=false; S.galleryPick=null; S.modalKind="coral"; S.draftOrig=JSON.stringify(c); renderModal();
    setTimeout(()=>{ const n=$("#cf-name"); if(n) n.focus(); },60); },
  comprei(){ const c=S.draft; if(!c||!c.wish) return; wishToHab(c); S.dipTouched=false; S.dirty=true; S.confirmClose=false; renderModal();
    toast(tt("Agora é um habitante. Confira os dados e toque em Salvar alterações.")); },
  newcoral(){ const K=catByKey(S.F.habitantes.cat||"corais");
    const c={id:rid("c"),name:"",group:K.groups[0],species:"",origin:"",addedAt:today(),dippedAt:K.dip?today():"",zone:"",notes:"",cover:{},gallery:[],frags:[],history:[]}; newFrags(c); snapHistory(c);
    S.draft=c; S.isNew=true; S.pendingDeletes=[]; S.dirty=true; S.confirmClose=false; S.newUploads=[]; S.webOpen=false; S.webBlob=null;S.webUrl=""; S.spOther=false; S.orOther=false; S.dipTouched=false; S.galleryPick=null; S.modalKind="coral"; S.draftOrig=JSON.stringify(c); renderModal();
    setTimeout(()=>{ const n=$("#cf-name"); if(n) n.focus(); },60); },
  gpick(el){ const g=(S.draft.gallery||[]).find(x=>x.id===el.dataset.id); if(!g) return; if(!g.ref&&g.light) S.light=g.light; S.carTo=el.dataset.id; renderModal(); render(); },
  gdel(el){ const id=el.dataset.id, c=S.draft; const g0=(c.gallery||[]).find(g=>g.id===id); c.gallery=(c.gallery||[]).filter(g=>g.id!==id);
    c.cover=Object.assign({},c.cover);
    for(const l of ["blue","white"]){ if(c.cover[l]===id){ const nxt=gallerySorted(c).find(g=>g.light===l&&!g.frag&&!g.ref); if(nxt) c.cover[l]=nxt.id; else delete c.cover[l]; } }
    (c.frags||[]).forEach(f=>{ if(f.photos){ for(const l of ["blue","white"]) if(f.photos[l]===id) delete f.photos[l]; } });
    (S.pendingDeletes=S.pendingDeletes||[]).push(g0?clone(g0):{id}); renderModal(); saveCoral(); toast(tt("Foto removida. Toque em Salvar alterações.")); },
  carprev(){ carGo(-1); },
  carnext(){ carGo(1); },
  srcdel(el){ srcDelSheet(el.dataset.v); },
  srcpick(el){ if(!S.draft) return; S.draft.source=el.dataset.v; const i=$("#cf-src"); if(i) i.value=el.dataset.v; const b=$("#cf-srcsugg"); if(b){ b.hidden=true; b.innerHTML=""; } saveCoral(200); },
  qty(el){ if(S.polHeld){ S.polHeld=false; return; } if(!S.draft) return; S.draft.qty=Math.max(1,qtyOf(S.draft)+(+el.dataset.d)); renderModal(); saveCoral(900); },
  pol(el){ if(S.polHeld){ S.polHeld=false; return; } const f=fragById(el.dataset.frag); if(!f) return; f.polyps=Math.max(0,(+f.polyps||0)+(+el.dataset.d)); snapFrag(f); snapHistory(S.draft); renderModal(); saveCoral(900); },
  addfrag(){ const c=S.draft; c.frags=c.frags||[]; const f={id:rid("f"),label:Ucap(catOf(c),1)+" "+(c.frags.length+1),polyps:catOf(c).polyps?1:0,status:"crescendo",photos:{},history:[]}; snapFrag(f); c.frags.push(f); snapHistory(c); renderModal(); saveCoral(300); },
  delfrag(el){ const k="f"+el.dataset.frag; if(!armConfirm(k)){ renderModal(); return; } S.confirm[k]=false; S.draft.frags=S.draft.frags.filter(f=>f.id!==el.dataset.frag); snapHistory(S.draft); renderModal(); saveCoral(200); },
  async cover(el){ await photoDevFlow(); },
  async fragphoto(el){ await photoDevFlow(el.dataset.frag); },
  async fragpick(el){ const fid=el.dataset.frag; const f=fragById(fid); if(!f) return;
    const gal=gallerySorted(S.draft).filter(g=>!g.ref); if(!gal.length){ await photoAskFlow(fid); return; }
    const r=await pickFragPhoto(f); if(!r) return;
    if(r==="new"){ await photoAskFlow(fid); return; }
    if(r==="none"){ f.photos={}; f.photoDate=""; renderModal(); saveCoral(0); toast(tt("Foto removida da muda. Toque em Salvar alterações.")); return; }
    const g=gallerySorted(S.draft).find(x=>x.id===r); if(!g) return; const o=g.light==="blue"?"white":"blue"; const ph=Object.assign({},f.photos,{[g.light]:g.id});
    if(ph[o]&&ph[o]!==g.id&&!(S.draft.gallery||[]).some(x=>x.id===ph[o])) delete ph[o];
    f.photos=ph; f.photoDate=g.d||today(); S.light=g.light; renderModal(); saveCoral(0); toast(f.label?tt("Foto escolhida para {l}. Toque em Salvar alterações.",{l:f.label}):tt("Foto escolhida para a muda. Toque em Salvar alterações.")); },
  _addcover(l,id,ex){ (S.newUploads=S.newUploads||[]).push(id); const c=S.draft; c.cover=Object.assign({},c.cover,{[l]:id}); c.gallery=c.gallery||[]; c.gallery.push(Object.assign({id,light:l,d:today()},ex||{})); S.light=l; S.galleryPick=null; renderModal(); saveCoral(0); toast(tt(ex&&ex.ref?"Foto da internet adicionada. Toque em Salvar alterações.":"Foto adicionada. Toque em Salvar alterações.")); },
  _addfrag(l,fid,id,ex){ (S.newUploads=S.newUploads||[]).push(id); const f=fragById(fid); if(!f) return;
    f.photos=Object.assign({},f.photos,{[l]:id}); f.photoDate=today(); const c=S.draft; c.gallery=c.gallery||[]; c.gallery.push(Object.assign({id,light:l,d:today(),frag:fid},ex||{})); S.light=l; renderModal(); saveCoral(0); toast(tt(ex&&ex.ref?"Foto da internet adicionada. Toque em Salvar alterações.":"Foto adicionada. Toque em Salvar alterações.")); },
  removecoral(){ goneSheet(); },
  exf(el){ S.exF=el.dataset.f||""; render(); },
  async fav(el){ const id=el.dataset.id; const c0=S.allCorals.find(x=>x.id===id); if(!c0||c0.gone||c0.wish||el._busy) return; el._busy=true;
    const on=!c0.fav; el.setAttribute("aria-pressed",on); el.setAttribute("aria-label",tt(on?"Remover dos favoritos":"Favoritar")); el.title=tt(on?"Remover dos favoritos":"Favoritar"); el.classList.remove("pop","unpop"); void el.offsetWidth; el.classList.add(on?"pop":"unpop"); if(navigator.vibrate){ try{ navigator.vibrate(on?18:8); }catch(e){} }
    toast(tt(on?"{n} favoritado":"{n} saiu dos favoritos",{n:c0.name||tt("Habitante")}));
    const c=clone(c0); delete c.id; if(on) c.fav=true; else delete c.fav; c.updatedAt=new Date().toISOString();
    try{ await S.db.doc("corals/"+id).set(c,tankOf("corals",id)||undefined); }catch(e){ toast(errMsg(e),true); if(el.isConnected){ el.setAttribute("aria-pressed",!on); el.classList.remove("pop","unpop"); } }
    el._busy=false; },
  async exback(){ const c0=S.allCorals.find(x=>x.id===S.rsId); if(!c0||!c0.gone||S.saving) return;
    let to=tankOf("corals",c0.id); if(S.tanks.length>1){ to=await pickBackTank(c0,to); if(!to) return; }
    const c=clone(c0); delete c.id; delete c.gone; c.updatedAt=new Date().toISOString(); const tk=S.tanks.find(t=>t.id===to);
    S.saving=true; try{ await S.db.doc("corals/"+c0.id).set(c,to||undefined); S.saving=false; renderModal(); toast(tk&&S.tanks.length>1?tt("{n} voltou para {t}",{n:c0.name||tt("Habitante"),t:tk.name}):tt("{n} voltou ao aquário",{n:c0.name||tt("Habitante")})); }catch(e){ S.saving=false; toast(errMsg(e),true); } },
  async exdel(){ if(!armConfirm("exdel")){ renderModal(); return; } const id=S.rsId; const c0=S.allCorals.find(x=>x.id===id); if(!c0) return;
    try{ await S.db.doc("corals/"+id).delete(); toast(tt("{n} apagado definitivamente",{n:c0.name||tt("Habitante")})); closeModalNow(); render(); }catch(e){ toast(errMsg(e),true); } },
  async delcoral(){ if(!armConfirm("coral")){ renderModal(); return; } const id=S.draft.id; S.dirty=false;
    try{ await S.db.doc("corals/"+id).delete(); toast(catOf(S.draft).delMsg); S.modalKind=null; S.draft=null; S.confirm={}; renderModal(); }catch(e){ toast(errMsg(e),true); } },
};
A.spSug=(el)=>{ const v=el.dataset.v||""; if(el.dataset.pre==="n"){ if(S.nc){ S.nc.species=v; S.nc.spOther=false; } renderModal(); } else if(S.draft){ S.draft.species=v; S.spOther=false; renderModal(); saveCoral(); } };
document.addEventListener("input", e=>{ const t=e.target; if(t&&t.id&&/-sp-other$/.test(t.id)){ const pre=t.id.replace(/-sp-other$/,""); const d=document.getElementById(pre+"-sp-sug"); if(d) d.innerHTML=spSugHTML(t.value,pre); } });
document.addEventListener("click", e=>{ if(S.tpOpen&&!(e.target.closest&&e.target.closest("#tankpick"))){ S.tpOpen=false; renderTankPick(); }
  const el=e.target.closest("[data-act]"); if(!el) return; const lk=e.target.closest("a.ccard[href]"); if(lk&&(e.ctrlKey||e.metaKey||e.shiftKey||e.button>0)) return; const f=A[el.dataset.act]; if(!f){ const k=odAct(el.dataset.act); if(k) odNeed(k).then(()=>{ if(el.isConnected) el.click(); },odFail); return; } if(S.ro&&!RO_OK.has(el.dataset.act)){ e.preventDefault(); return; } if(S.off&&!OFF_OK.has(el.dataset.act)){ e.preventDefault(); toast(tt("Sem conexão: dá para ver, mas não para alterar. Espere a internet voltar."),true); return; } if(el.dataset.act!=="bgclose") e.preventDefault(); if(window.tyUso&&!S.ro) tyUso.tap(el.dataset.act); f(el,e); });
document.addEventListener("keydown", e=>{ if(e.key==="Escape" && S.tpOpen){ S.tpOpen=false; renderTankPick(); return; } if(e.key==="Escape" && S.askOpen){ askClose(); return; } if(e.key==="Escape" && S.modalKind && !$("#cropper").innerHTML) closeModal(); });
document.addEventListener("input", e=>{
  const t=e.target;
  if(t.closest&&t.closest("#testform")){ S.testDirty=true; return; }
  if(t.dataset.rm&&S.rm&&t.type!=="checkbox"&&t.type!=="radio"){ S.rm[t.dataset.rm]=t.value; return; }
  if(t.dataset.tg&&S.tg){ S.tg[t.dataset.tg]=t.value; tgSync(); return; }
  if((t.id==="pmin"||t.id==="pmax")&&S.F[S.view]){ S.F[S.view][t.id]=t.value; S.F[S.view].noprice=false; saveF(); render(); return; }
  if(t.id==="q"){ if(S.F[S.view]){ S.F[S.view].q=t.value; habQuick(); } return; }
  if(t.dataset.nc && S.nc && t.tagName!=="SELECT"){ S.nc[t.dataset.nc]=t.value; return; }
  if(t.dataset.tk && S.tk){ S.tk[t.dataset.tk]=t.value; tkLiveUpdate(); return; }
  if(t.id==="tk-delname" && S.tk){ const b=$("#tk-delgo"); if(b) b.disabled=t.value.trim()!==String(S.tk.origName||"").trim(); return; }
  if(!S.draft) return;
  if(t.dataset.cf==="qty"){ const v=parseInt(t.value,10); S.draft.qty=v>0?Math.min(v,9999):1; saveCoral(900); return; }
  if(t.dataset.cf && t.type!=="checkbox" && t.tagName!=="SELECT"){ S.draft[t.dataset.cf]=t.value; if(t.dataset.cf==="name"){ const h=document.querySelector(".mhead h2"); if(h) h.textContent=t.value; updateSugg(t.value); } if(t.dataset.cf==="source") updateSrcSugg(); saveCoral(900); }
  if(t.dataset.ff==="polyps"){ const f=fragById(t.dataset.frag); if(f){ const v=parseInt(t.value,10); f.polyps=isFinite(v)&&v>0?Math.min(v,99999):0; snapFrag(f); snapHistory(S.draft); saveCoral(900);} }
  if(t.dataset.ff==="label"){ const f=fragById(t.dataset.frag); if(f){ f.label=t.value; saveCoral(900);} }
  if(t.dataset.ff==="price"){ const f=fragById(t.dataset.frag); if(f){ const p=parseNum(t.value); f.price=p.v; saveCoral(900);} }
});
document.addEventListener("change", e=>{
  const t=e.target;
  if(t.dataset.icp!=null&&S.icp){ const r=S.icp.rows[+t.dataset.icp]; if(r){ r.on=t.checked; if(!r.has){ r.track=t.checked; r.pu=r.u; } } renderModal(); return; }
  if(t.dataset.icpd!=null&&S.icp){ S.icp.date=t.value; renderModal(); return; }
  if(t.dataset.icpref!=null&&S.icp){ S.icp.useRef=t.checked; return; }
  if(t.dataset.pf==="el"&&S.pf){ pfRead(); const e2=ELEM.find(x=>x.s===t.value); S.pf.el=t.value; if(e2){ S.pf.l=e2.l; S.pf.s=e2.s; S.pf.u=e2.u; S.pf.d=e2.d; } else if(t.value==="__o"){ S.pf.l=""; S.pf.s=""; S.pf.u=""; S.pf.d=2; } renderModal(); const n=$("#pf-l"); if(n&&t.value==="__o") n.focus(); return; }
  if(t.dataset.rmp!=null&&S.rmp){ S.rmp[t.dataset.rmp]=t.checked; renderModal(); return; }
  if(t.dataset.rmEnd&&S.rm){ const e=Object.assign({},S.rm.end||{}); e[t.dataset.rmEnd]=t.dataset.rmEnd==="n"?(parseInt(t.value,10)||""):t.value; S.rm.end=e; renderModal(); return; }
  if(t.dataset.rm&&S.rm){ const k=t.dataset.rm; if(t.type==="checkbox") S.rm[k]=t.checked; else S.rm[k]=t.value;
    if(k==="next"&&rmEnd(S.rm)){ renderModal(); return; }
    if(k==="act"){ if(S.rm.act==="test"&&!(S.rm.params||[]).length) S.rm.params=["kh"]; renderModal(); } else if(k==="every"){ const n=parseInt(t.value,10); if(n>=1&&n<=365) S.rm.every=n; renderModal(); } return; }
  if(t.dataset.shr && S.shr){ S.shr[t.dataset.shr]=t.value; return; }
  if(t.dataset.cvf && S.cvf){ S.cvf[t.dataset.cvf]=t.value; if(t.dataset.cvf==="owner"){ S.cvf.tanks=[]; S.cvf.all=!cvScope(t.value); render(); } return; }
  if(t.dataset.cvt!=null){ const T=S.view==="convidar"?S.cvf:S.cved; if(T){ const id=t.dataset.cvt; T.tanks=t.checked?T.tanks.concat(id).filter((x,i,a)=>a.indexOf(x)===i):T.tanks.filter(x=>x!==id); if(S.view==="convidado") render(); } return; }
  if(t.dataset.she && S.shr && S.shr.ed){ S.shr.ed[t.dataset.she]=t.value; return; }
  if(t.dataset.fk && S.F[S.view]){ S.F[S.view][t.dataset.fk]=t.value; saveF(); render(); return; }
  if(t.dataset.nc && S.nc){
    if(t.dataset.nc==="group"){ S.nc.group=t.value; S.nc.species=""; S.nc.spOther=false; renderModal(); return; }
    if(t.dataset.nc==="speciesSel"){ if(t.value==="__other"){ S.nc.spOther=true; S.nc.species=""; } else { S.nc.spOther=false; S.nc.species=t.value; } renderModal(); return; }
    S.nc[t.dataset.nc]=t.value; return;
  }
  if(!S.draft) return;
  if(t.dataset.cf==="cat"){ const K=catByKey(t.value); if(catOf(S.draft)===K) return; setCat(K); renderModal(); saveCoral(); return; }
  if(t.dataset.cf==="group"){ S.draft.group=t.value; S.draft.species=""; S.spOther=false; renderModal(); saveCoral(); return; }
  if(t.dataset.cf==="originSel"){ const prev=S.draft.origin; if(t.value==="__other"){ S.orOther=true; S.draft.origin=""; } else { S.orOther=false; S.draft.origin=t.value; } if(prev!==S.draft.origin&&S.draft.source) S.draft.source=""; renderModal(); saveCoral(); if(S.orOther) setTimeout(()=>{ const n=$("#cf-origin-other"); if(n) n.focus(); },60); return; }
  if(t.dataset.cf==="speciesSel"){ if(t.value==="__other"){ S.spOther=true; S.draft.species=""; } else { S.spOther=false; S.draft.species=t.value; } renderModal(); saveCoral(); return; }
  if(t.dataset.move){ S.moveTo=t.value||null; S.moveToday=false; renderModal(); return; }
  if(t.id==="cf-movetoday"){ S.moveToday=t.checked; return; }
  if(t.dataset.cf==="check"){ S.draft.check=t.checked; saveCoral(200); }
  else if(t.dataset.cf && (t.tagName==="SELECT"||t.type==="date")){ S.draft[t.dataset.cf]=t.value;
    if(t.dataset.cf==="dippedAt") S.dipTouched=true;
    if(t.dataset.cf==="addedAt" && S.isNew && !S.dipTouched && catOf(S.draft).dip){ S.draft.dippedAt=t.value; const d=$("#cf-dip"); if(d) d.value=t.value; }
    saveCoral(200); }
  if(t.dataset.ff==="polyps"||t.dataset.cf==="qty"){ renderModal(); }
  if(t.dataset.ff==="status"){ const f=fragById(t.dataset.frag); if(f){ f.status=t.value; snapHistory(S.draft); renderModal(); saveCoral(200);} }
});
/* v1.157: Enter num campo da ficha do habitante = botão principal (Salvar alterações / Adicionar). Não vale em textarea, select, botão, IME, ou com o botão desabilitado. */
document.addEventListener("keydown", e=>{
  if(e.key!=="Enter"||e.isComposing||e.keyCode===229||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||e.repeat) return;
  const t=e.target; if(!t||t.tagName!=="INPUT"||!(t.dataset.cf||t.dataset.ff)) return;
  if(/^(checkbox|radio|file|button|submit|range)$/.test(t.type)) return;
  if(S.modalKind!=="coral"||!S.draft||S.merge||S.saving) return;
  const b=document.querySelector('#savebar [data-act="savecoral"]'); if(!b||b.disabled) return;
  e.preventDefault(); b.click();
});
/* v1.218: envio dos formulários de entrar, criar conta e esqueci minha senha */
/* v1.257 (TY-034): erros do login em frase clara no idioma do app; a mensagem crua da Supabase (em inglês) não aparece mais */
const authErr=e=>{ const c=(e&&e.code)||"", m=String((e&&e.message)||"");
  if(e&&(e.status===429||c==="over_email_send_rate_limit"||c==="over_request_rate_limit")) return tt("Espere um minuto antes de pedir outro e-mail.");
  if(c==="invalid_credentials"||m==="Invalid login credentials") return tt("E-mail ou senha incorretos. Se acabou de criar a conta, abra antes o link de confirmação que chegou no seu e-mail.");
  if(c==="email_not_confirmed"||/email not confirmed/i.test(m)) return tt("Falta confirmar seu e-mail. Abra o link de confirmação que chegou na sua caixa de entrada e confira também o spam.");
  if(c==="user_already_exists"||c==="email_exists"||/already registered/i.test(m)) return tt("Este e-mail já tem conta. Entre com sua senha ou toque em Esqueci minha senha.");
  if(c==="weak_password"||/password should/i.test(m)) return tt("Senha fraca. Use pelo menos 8 caracteres, com letras e números.");
  if(c==="email_address_invalid"||c==="validation_failed"||/invalid format|is invalid/i.test(m)) return tt("Confira o e-mail digitado.");
  if(e&&/Failed to fetch|NetworkError|Load failed/i.test(m)) return tt("Sem conexão. Tente de novo quando a internet voltar.");
  return tt("Não deu certo. Tente de novo."); };
async function authSubmit(fm,fd,sub){
  if(fm.id==="forgotform"){
    const email=String(fd.get("email")).trim(), via=(sub&&sub.dataset&&sub.dataset.via)||fm.dataset.via||"senha";
    if(via==="link"){
      const {error}=await S.sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
      /* e-mail sem conta: responde igual, para não revelar quem tem cadastro */
      const semConta=error&&(error.code==="otp_disabled"||error.code==="signup_disabled"||error.code==="user_not_found"||/signups not allowed/i.test(error.message||""));
      if(error&&!semConta){ toast(authErr(error),true); return; }
      if(window.tyUso) tyUso.ev("pediu_link_entrada","login"); S.authMode="login"; render(); setBanner(tt("Se o e-mail estiver cadastrado, o link para entrar chega em instantes. Abra o link no aparelho em que você quer entrar e confira também o spam."));
      return;
    }
    const {error}=await S.sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(error) toast(authErr(error),true); else { if(window.tyUso) tyUso.ev("pediu_nova_senha","login"); S.authMode="login"; render(); setBanner(tt("Se o e-mail estiver cadastrado, o link para redefinir a senha chega em instantes. Confira também o spam.")); }
    return;
  }
    const email=String(fd.get("email")).trim(), password=String(fd.get("password"));
    if(S.authMode==="signup"&&password!==String(fd.get("password2"))){ if(window.tyUso) tyUso.ev("senhas_diferentes"); toast(tt("As senhas não conferem."),true); return; }
    if(S.authMode==="signup"){ const {error}=await S.sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname,data:Object.assign({lang:LANG},betaInvLocal()?{beta_inv:1}:{})}}); /* v1.228: e-mail de confirmação no idioma do app */
      if(error) toast(authErr(error),true); else { if(window.tyUso) tyUso.ev("criou_conta"); S.authMode="login"; render(); setBanner(tt("Conta criada. Abra o link de confirmação no seu e-mail e depois entre aqui.")); } }
    else { const {error}=await S.sb.auth.signInWithPassword({email,password}); if(!error&&window.tyUso) tyUso.ev("entrou"); if(error) toast(authErr(error),true); }
}
/* guarda qual botão de envio foi tocado (navegadores antigos não informam e.submitter) */
document.addEventListener("click",e=>{ const b=e.target&&e.target.closest&&e.target.closest("button[data-via]"); if(b&&b.form) b.form.dataset.via=b.dataset.via; },true);
document.addEventListener("submit", async e=>{
  e.preventDefault(); const fm=e.target; const fd=new FormData(fm);
  /* v1.218: botões travados enquanto o pedido de login/cadastro/e-mail está em andamento (evita toque duplo) */
  if(fm.id==="forgotform"||fm.id==="loginform"){
    if(fm.dataset.busy) return; const bts=[...fm.querySelectorAll("button")]; fm.dataset.busy="1"; bts.forEach(x=>x.disabled=true);
    try{ await authSubmit(fm,fd,e.submitter); } finally { delete fm.dataset.busy; bts.forEach(x=>x.disabled=false); }
    return;
  }
  if(fm.id==="newpassform"){
    const a=String(fd.get("password")), b=String(fd.get("password2"));
    if(a!==b){ toast(tt("As senhas não conferem."),true); return; }
    const {error}=await S.sb.auth.updateUser({password:a});
    if(error){ toast(error.message,true); return; }
    if(window.tyUso) tyUso.ev("trocou_senha");
    S.recovery=false; S.recoveryForced=false; setBanner(""); toast(tt(S.inviteFlow?"Senha criada":"Senha alterada")); render(); if(S.inviteFlow) loadMembers(); return;
  }
  if(fm.id==="tankform"){ await saveTank(); return; }
  if(fm.id==="cvform"){ cvSend(); return; }
  if(fm.id==="tgform"){ await saveTargets(); return; }
  if(fm.id==="remform"){ await rmSubmit(); return; }
  if(fm.id==="pform"){ pfSubmit(); return; }
  if(fm.id==="testform"){
    if(!S.db){ toast(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui."),true); return; }
    const out={date:fd.get("date"), time:String(fd.get("time")||"").trim(), obs:String(fd.get("obs")||"").trim(), qual:{}};
    const AP=allP();
    for(const p of AP){ const r=parseNum(fd.get(p.k)); if(r.bad){ toast(tt("Confira o valor de {p}. Use números, com vírgula ou ponto.",{p:p.l}),true); return; } if(r.v!=null){ let v=r.v; if(ucv(p.k)){ const o=S.editTest, raw=String(fd.get(p.k)||"").trim(); v=(o&&o[p.k]!=null&&raw===((o.qual||{})[p.k]||"")+inP(p,o[p.k]))?o[p.k]:fromP(p,v); } out[p.k]=v; if(r.q) out.qual[p.k]=r.q; } }
    if(!out.date){ toast(tt("Informe a data."),true); return; }
    if(S.editTest){ const o=S.editTest; Object.keys(o).forEach(k=>{ if(k==="icp"||(/^x_/.test(k)&&!AP.some(p=>p.k===k))){ out[k]=o[k]; if(o.qual&&o.qual[k]) out.qual[k]=o.qual[k]; } }); }
    const hasP=Object.keys(out).some(k=>(/^x_/.test(k)||PARAMS.some(p=>p.k===k))&&out[k]!=null);
    if(fd.get("tpa")){ const r=parseNum(fd.get("tpal")); if(r.bad||r.v==null||!(r.v>0)){ toast(tt("Informe o volume da TPA."),true); return; } const o=S.editTest; out.tpa=true; out.tpaL=(o&&o.tpaL!=null&&String(fd.get("tpal")||"").trim()===volIn(o.tpaL))?o.tpaL:volFrom(r.v); }
    else if(!hasP){ toast(tt("Informe ao menos um parâmetro ou marque TPA."),true); return; }
    const id=(S.editTest&&S.editTest.id)||rid("t"); out.updatedAt=new Date().toISOString();
    const isNewT=!S.editTest, pendE=!!(S.editTest&&S.editTest._pend);
    if(pendE||(isNewT&&(S.off||(S.session&&S.session.offline)||navigator.onLine===false))){ await queueTest(id,out,pendE); return; }
    try{ await S.db.doc("tests/"+id).set(out); }catch(err){ if(isNewT&&netErr(err)){ await queueTest(id,out,false); return; } toast(errMsg(err),true); return; }
    let rd=[]; if(isNewT){ try{ rd=await rmAfterTest(out,id); }catch(_){} } else { S.rmLink=null; S.testPre=null; }
    toast(rd.length?(rd.length===1?tt("Salvo. Lembrete concluído: {n}",{n:rd[0]}):tt("Salvo. {n} lembretes concluídos",{n:rd.length})):tt("Teste salvo")); closeModalNow();
  }
  if(fm.id==="coralform"){
    if(!S.db){ toast(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui."),true); return; }
    const n=S.nc; const name=String(n.name||"").trim(); if(!name){ toast(tt("Informe o nome."),true); return; }
    const id=rid("c"); const f={id:rid("f"),label:tt("Muda 1"),polyps:Math.max(0,+n.polyps||0),status:"matriz",photos:{},history:[]}; snapFrag(f);
    const c={name,group:n.group,species:String(n.species||"").trim(),origin:String(n.origin||""),dippedAt:n.dippedAt||"",addedAt:today(),zone:"",notes:"",check:false,cover:Object.assign({},n.cover),gallery:n.gallery.slice(),frags:[f],history:[]}; snapHistory(c);
    c.updatedAt=new Date().toISOString();
    S.saving=true;
    try{ await S.db.doc("corals/"+id).set(c); S.nc.uploads=[]; S.modalKind=null; renderModal(); S.corals.push(Object.assign({id},c)); openCoral(id); toast(tt("Coral adicionado")); }catch(err){ toast(errMsg(err),true); }
    finally{ S.saving=false; }
  }
});
/* ---------- v1.223: partes carregadas só quando usadas (biblioteca, laudo ICP, tour) ----------
   O app é dividido em arquivos (css/app.css e js/). Os do núcleo entram pelo index.html, nesta ordem: nucleo, painel, habitantes, conta, inicio.
   biblioteca, icp e tour entram aqui na primeira vez que são usados; o sw.js guarda todos para funcionar sem internet.
   Ao mudar um arquivo, aumente o ?v= dele em todos os lugares onde aparece (index.html, OD_FILES abaixo e sw.js). */
const OD_FILES={biblioteca:["../fotos.js?v=4","js/biblioteca.js?v=6"],icp:["js/icp.js?v=3"],tour:["js/tour.js?v=3"],reportar:["js/reportar.js?v=4"],legal:["js/legal.js?v=1"],importar:["js/importar.js?v=3"],beta:["js/beta.js?v=4"],seg:["js/seguranca.js?v=1"]};
/* botões cujas ações moram numa parte sob demanda: o toque carrega a parte e é repetido */
const OD_ACTS={biblioteca:["libopen","libwish","libtank","libown","libfoto","libcat","libgrp","libflt","libclr","libmore","parmore","prgk","prgopen","cmpgo","cmpadd","cmprm","cmpwx","cmpclr","cmptank"],tour:["tournext","tourskip"],reportar:["rpopen","rpkind","rpsend","rpclose","rpfotox","rpaflt","rparefresh","rpares"],importar:["impmodelo","impfile","impnew","impinc","impsug","impgo","imperr","impundo"],legal:["delgo"],beta:["betayes","betano","betago","betaop","betamin","betashow"],seg:["emsend","emresend","emother","emkeep","pwcode","pwresend","pwback","pwsave"]};
const OD={};
function odScript(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=()=>res(); s.onerror=()=>{ s.remove(); rej(new Error(tt("não carregou: {s}",{s:src}))); }; document.body.appendChild(s); }); }
function odNeed(k){ if(!OD[k]){ const p=OD_FILES[k].reduce((a,src)=>a.then(()=>odScript(src)),Promise.resolve()).then(()=>{ p.ok=true; },e=>{ OD[k]=null; throw e; }); OD[k]=p; } return OD[k]; }
function odOk(k){ return !!(OD[k]&&OD[k].ok); }
function odAct(act){ for(const k in OD_ACTS) if(OD_ACTS[k].includes(act)) return k; return null; }
function odFail(){ toast(tt("Não foi possível abrir esta parte do app agora. Verifique a conexão e tente de novo."),true); }
/* tela que depende de uma parte: mostra a animação de carregamento e desenha de novo quando ela chega */
function odWait(k,then){ odNeed(k).then(then,odFail); return tyLoader(); }
