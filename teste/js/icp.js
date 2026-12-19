"use strict";

/* ---------- importar laudo ICP (v1.182, etapa 2a): o PDF é lido no próprio aparelho (pdf.js em vendor/pdfjs), nada é enviado.
   Só PDF com texto. Revisão obrigatória: nada é salvo antes de tocar em Salvar. O laudo inteiro fica em tests.data.icp = {lab, date, rows:[{s,v,q,u,ref}]}. */
async function icpText(file){ const base=new URL("../vendor/pdfjs/",location.href).href;
  const pdfjs=await import(base+"pdf.min.js"); pdfjs.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.js";
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise; const lines=[];
  for(let n=1;n<=Math.min(doc.numPages,12);n++){ const tc=await (await doc.getPage(n)).getTextContent(); const rows=[];
    for(const it of tc.items){ if(!it.str||!it.str.trim()) continue; const y=it.transform[5], x=it.transform[4]; let r=rows.find(r=>Math.abs(r.y-y)<3); if(!r){ r={y,it:[]}; rows.push(r); } r.it.push({x,s:it.str}); }
    rows.sort((a,b)=>b.y-a.y).forEach(r=>lines.push(r.it.sort((a,b)=>a.x-b.x).map(i=>i.s.trim()).join("  "))); }
  try{ doc.destroy(); }catch(_){} return lines; }
async function icpImport(file){ if(!file) return; if(!S.db||S.ro){ toast(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui."),true); return; }
  if(!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){ toast(tt("Escolha um arquivo PDF. Foto do laudo ainda não é lida pelo app."),true); return; }
  if(file.size>15e6){ toast(tt("PDF grande demais (máx. 15 MB)."),true); return; }
  toast(tt("Lendo o laudo…")); let lines;
  try{ lines=await icpText(file); }catch(e){ const pw=e&&e.name==="PasswordException"; toast(tt(pw?"Não consegui abrir este PDF (tem senha).":"Não consegui abrir este PDF."),true); return; }
  const chars=lines.join("").replace(/\s/g,"").length;
  if(chars<40){ toast(tt("Este PDF é uma imagem, sem texto. Por enquanto o app só lê PDF com texto."),true); return; }
  const P=icpParse(lines); if(!P.rows.length){ toast(tt("Não reconheci as medições deste laudo."),true); return; }
  icpPrep(P); S.editTest=null; S.testDirty=false; S.modalKind="icp"; renderModal(); }
const icpFmt=v=>v==null?"–":Number(v).toLocaleString(LOC,{maximumFractionDigits:4});
const icpRound=v=>v==null?null:+Number(v).toPrecision(6);
function icpPrep(P){ const AP=allP();
  const rows=P.rows.map(r=>{ const key=r.fix||("x_"+r.s.toLowerCase()), p=AP.find(x=>x.k===key)||null; let val=null, why="", on=false;
    if(r.fix==="sg"){ if(r.u==="PSU"&&r.v!=null){ val=+(1+r.v*0.000754).toFixed(4); why=tt("Desmarcado: o laudo dá salinidade em PSU e o app usa densidade (≈ {v} a 25 °C)",{v:fmt(val,3)}); } else why=tt("Unidade que o app não converte"); }
    else if(p){ val=icpRound(icpConv(r.v,r.u,p.u||"")); if(r.v==null) why=r.nd?tt("Não detectado e o laudo não dá o limite"):tt("Sem valor"); else if(val==null) why=tt("Unidade diferente: laudo em {a}, app em {b}",{a:r.u,b:p.u||tt("sem unidade")}); else on=true; }
    else { val=r.v; if(r.v==null) why=r.nd?tt("Não detectado"):tt("Sem valor"); }
    return {s:r.s, name:p?p.l:r.name, raw:r.v, q:r.q, u:r.u, ref:r.ref, refTxt:r.refTxt, key, has:!!p, hid:!!(p&&p.hid), pu:p?p.u:r.u, val, on, track:false, why, nd:r.nd}; });
  S.icp={lab:P.lab, date:P.date||today(), rdate:P.date, rows, useRef:false}; }
function icpSame(){ const d=S.icp&&S.icp.date; const ts=S.tests.filter(t=>t.date===d).sort((a,b)=>tkey(a)<tkey(b)?-1:1); return ts[ts.length-1]||null; }
/* faixas do laboratório que dá para adotar: parâmetros próprios marcados, sem faixa, com faixa "mín - máx" no laudo */
function icpRefs(){ const I=S.icp; if(!I) return []; const AP=allP(); return I.rows.filter(r=>r.on&&r.ref&&/^x_/.test(r.key)&&(r.track||!(AP.find(p=>p.k===r.key)||{}).ok)).map(r=>({r,ok:[icpRound(icpConv(r.ref[0],r.u,r.pu)),icpRound(icpConv(r.ref[1],r.u,r.pu))]})).filter(x=>x.ok[0]!=null&&x.ok[1]!=null); }
function modalIcp(){ const I=S.icp; if(!I) return ""; const same=icpSame(), dd=x=>x?tDate(x,false,{day:"2-digit",month:"2-digit",year:"numeric"}):"";
  const line=(r,i)=>{ const ex=same&&r.on&&same[r.key]!=null?tt("Já há {v} neste dia: substitui",{v:esc(fmtV(pFind(r.key)||{k:r.key,d:2},same))}):"";
    const sub=[r.hid?tt("oculto no aquário"):"", r.track?tt("cria o parâmetro"):"", ex, !r.on||!r.has&&!r.track?r.why:"", r.ref&&r.on?tt("ref. do laudo {r}",{r:r.refTxt}):""].filter(Boolean).join(" · ");
    const shown=r.val==null?(r.nd?"n.d.":"–"):(r.q||"")+icpFmt(r.val)+(r.key==="sg"?"":" "+esc(r.has?r.pu:r.u));
    return `<li class="icp-row${r.on?"":" off"}"><label class="icp-ck"><input type="checkbox" data-icp="${i}" ${r.on?"checked":""} ${r.val==null?"disabled":""}><span><b>${esc(r.name)}</b> <span class="muted small">${esc(r.s)}</span>${sub?`<span class="small muted icp-sub">${sub}</span>`:""}</span></label>
      <span class="icp-v num">${shown}${r.key!=="sg"&&r.raw!=null&&r.val!=null&&Math.abs(r.val-r.raw)>1e-9?`<span class="small muted">${tt("laudo {v}",{v:icpFmt(r.raw)+" "+esc(r.u)})}</span>`:""}${r.key==="sg"&&r.raw!=null?`<span class="small muted">${tt("laudo {v}",{v:icpFmt(r.raw)+" PSU"})}</span>`:""}</span>
      ${!r.has&&r.val!=null?`<button type="button" class="btn sm ${r.track?"":"ghost"}" data-act="icptrack" data-i="${i}" aria-pressed="${r.track}">${r.track?tt("Acompanhando"):tt("Acompanhar")}</button>`:""}</li>`; };
  const A=I.rows.map((r,i)=>[r,i]), mine=A.filter(([r])=>r.has||r.track), rest=A.filter(([r])=>!r.has&&!r.track), nOn=I.rows.filter(r=>r.on).length;
  const showAll=S.icpAll||rest.length<=6, refs=icpRefs(), allOn=icpAllOn();
  return `<div class="overlay" data-act="bgclose"><div class="modal narrow" role="dialog" aria-modal="true" aria-label="${tt("Revisar laudo ICP")}">
    <div class="mhead"><h2>${tt("Revisar laudo ICP")}</h2><button class="btn" data-act="close">${tt("Cancelar")}</button></div>
    <div class="mbody">
      <p class="small muted" style="margin-top:0">${I.lab?tt("Laboratório: {lab}",{lab:"<b>"+esc(I.lab)+"</b>"})+" · ":""}${I.rdate?tt("data do laudo {d}. Lido do texto do PDF, no seu aparelho. Confira cada linha antes de salvar.",{d:dd(I.rdate)}):tt("o laudo não traz data reconhecível. Lido do texto do PDF, no seu aparelho. Confira cada linha antes de salvar.")}</p>
      <div class="form"><div class="field"><label for="icp-d">${tt("Data do registro")}</label><input id="icp-d" type="date" data-icpd="1" value="${esc(I.date)}" required></div></div>
      <p class="small ${same?"":"muted"}">${same?tt("Já existe um registro em {d}: os valores marcados entram nele.",{d:dd(I.date)}):tt("Vai criar um registro novo nesta data.")}</p>
      ${I.rows.some(r=>r.val!=null)?`<div class="toolbar"><button type="button" class="btn sm" data-act="icpmark" aria-pressed="${allOn}">${allOn?tt("Desmarcar todos"):tt("Marcar todos")}</button><span class="small muted">${allOn?tt("Todas as linhas com valor estão marcadas."):tt("Marca todas as linhas com valor, inclusive as que ainda não acompanha.")}</span></div>`:""}
      <h3 class="icp-h">${tt("Vão para os meus parâmetros")} <span class="muted small">${ttn(nOn,"({n} marcado)","({n} marcados)")}</span></h3>
      <ul class="icp-list">${mine.map(([r,i])=>line(r,i)).join("")||`<li class="small muted">${tt("Nenhuma linha do laudo corresponde aos parâmetros deste aquário ainda.")}</li>`}</ul>
      ${rest.length?`<h3 class="icp-h">${tt("Ainda não acompanhados")} <span class="muted small">(${rest.length})</span></h3>
      <p class="small muted">${tt("Acompanhar cria o parâmetro neste aquário. Os não marcados ficam guardados no registro como anexo do laudo.")}</p>
      <ul class="icp-list">${(showAll?rest:rest.slice(0,6)).map(([r,i])=>line(r,i)).join("")}</ul>
      ${showAll?"":`<button type="button" class="btn sm ghost" data-act="icpall">${tt("Mostrar os outros {n}",{n:rest.length-6})}</button>`}`:""}
      ${refs.length?`<label class="tpa-ck" style="margin-top:12px"><input type="checkbox" data-icpref="1" ${I.useRef?"checked":""}> ${ttn(refs.length,"Usar a faixa de referência do laboratório em {n} parâmetro sem faixa ({lista})","Usar a faixa de referência do laboratório em {n} parâmetros sem faixa ({lista})",{lista:refs.map(x=>esc(x.r.name)).join(", ")})}</label>`:""}
      <p class="small muted">${tt("Nada é salvo antes de você tocar em Salvar.")}</p>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="icpsave" ${S.saving||!nOn?"disabled":""}>${S.saving?tt("Salvando…"):tt("Salvar")}</button></div>
    </div></div></div>`; }
/* v1.183: um botão só marca ou desmarca todas as linhas com valor; marcar uma linha ainda não acompanhada cria o parâmetro, como no toque individual */
const icpAllOn=()=>{ const v=S.icp?S.icp.rows.filter(r=>r.val!=null):[]; return v.length>0&&v.every(r=>r.on); };
function icpMark(){ const I=S.icp; if(!I) return; const on=!icpAllOn(); I.rows.forEach(r=>{ if(r.val==null) return; r.on=on; if(!r.has){ r.track=on; r.pu=r.u; } }); renderModal(); }
async function icpSave(){ const I=S.icp, t=curTank(); if(!I||!t||S.saving||!S.db) return; if(!I.date){ toast(tt("Informe a data."),true); return; }
  const same=icpSame(); const on=I.rows.filter(r=>r.on&&r.val!=null); if(!on.length){ toast(tt("Marque ao menos uma linha."),true); return; }
  const out=same?(()=>{ const o=clone(same); delete o.id; return o; })():{date:I.date,time:"",obs:"",qual:{}}; out.qual=out.qual||{};
  on.forEach(r=>{ out[r.key]=r.val; if(r.q) out.qual[r.key]=r.q; else delete out.qual[r.key]; });
  const tag="Laudo ICP"+(I.lab?" "+I.lab:""); if(!String(out.obs||"").includes("Laudo ICP")) out.obs=(out.obs?out.obs+" · ":"")+tag;
  out.icp={lab:I.lab, date:I.rdate||null, rows:I.rows.map(r=>({s:r.s,v:r.raw,q:r.q||"",u:r.u,ref:r.ref||null}))}; out.updatedAt=new Date().toISOString();
  const cfg=pCfg(t), news=I.rows.filter(r=>r.on&&r.track&&!cfg.custom.some(c=>c.k===r.key)); let changed=false;
  news.forEach(r=>{ const e=icpEl(r.s); cfg.custom.push({k:r.key,l:e?e.l:r.name,s:r.s,u:r.u==="mg/L"||r.u==="µg/L"?r.u:(e?e.u:r.u),d:e?e.d:2,ok:null}); changed=true; });
  if(I.useRef) icpRefs().forEach(({r,ok})=>{ const c=cfg.custom.find(x=>x.k===r.key); if(c&&!cpOk(c)){ c.ok=ok; changed=true; } });
  S.saving=true; renderModal();
  try{ await S.db.doc("tests/"+(same?same.id:rid("t"))).set(out); if(changed){ if(cfg.order.length) news.forEach(r=>{ if(!cfg.order.includes(r.key)) cfg.order.push(r.key); }); await tankPut(t,cfg); await loadTanks(); }
    S.saving=false; S.icp=null; S.icpAll=false; if(window.tyUso) tyUso.ev("importou_icp"); toast(same?tt("Laudo juntado ao registro de {d}",{d:tDate(I.date,false,{day:"2-digit",month:"2-digit",year:"numeric"})}):tt("Laudo salvo")); closeModalNow(); }
  catch(e){ S.saving=false; toast(errMsg(e),true); renderModal(); } }
