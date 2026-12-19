"use strict";
/* v1.232: Importar habitantes por planilha. Parte carregada só quando usada (OD_FILES.importar em nucleo.js).
   Tela #importar: baixar o modelo (CSV), escolher a planilha (CSV ou Excel .xlsx), conferir a prévia linha a linha e importar tudo de uma vez.
   - Só a coluna Nome é obrigatória. Os títulos das colunas valem em português, inglês e espanhol (IMP_COLS).
   - A espécie é só sugerida (biblioteca do app); a pessoa escolhe usar a sugestão ou manter o que escreveu.
   - Nada é gravado antes do banco confirmar: as linhas vão num único insert (S.db.insertMany); se falhar, nada entra.
   - Cada importação leva uma marca em data.batch ({id, at, file}); "Minhas importações" desfaz um lote apagando as linhas dele (S.db.deleteMany).
   - O .xlsx é lido aqui mesmo (zip + XML, com DecompressionStream do navegador), sem biblioteca de fora.
   - Limite: 500 linhas e 5 MB por vez. Fotos ficam para uma versão futura. */
const IMP_MAX=500, IMP_MB=5;
/* títulos aceitos por coluna (comparados sem acento, maiúsculas, espaços ou pontuação) */
const IMP_COLS={
  name:["nome","name","nombre","apelido","nickname"],
  species:["especie","especies","species","nomecientifico","scientificname","nombrecientifico","cientifico"],
  group:["grupo","group","tipo","type","categoria","category"],
  list:["lista","list","onde","where","destino"],
  addedAt:["datadeentrada","entrada","dataentrada","data","dateadded","added","date","fechadeentrada","fecha","entradaenelacuario"],
  origin:["origem","origin","origen","procedencia"],
  paid:["valorpago","amountpaid","importepagado","pago","valor","preco","precopago","paid","pricepaid","price","cost","preciopagado","precio","costo"],
  qty:["quantidade","qtd","qtde","quantity","qty","cantidad","cant"],
  quarantine:["quarentena","quarantine","cuarentena"],
  priority:["prioridade","priority","prioridad"],
  maxPrice:["precomaximo","preciomax","precomax","valormaximo","maxprice","maximumprice","preciomaximo"],
  notes:["notas","nota","observacoes","observacao","obs","notes","note","comments","comentarios","observaciones"]
};
const IMP_K=s=>normTxt(s).replace(/[^a-z0-9]/g,"");
function impHeads(){ return [["name",tt("Nome")],["species",tt("Espécie")],["group",tt("Grupo")],["list",tt("Lista")],["addedAt",tt("Data de entrada")],["origin",tt("Origem")],["paid",tt("Valor pago")],
  ["qty",tt("Quantidade")],["quarantine",tt("Quarentena")],["priority",tt("Prioridade")],["maxPrice",tt("Preço máximo")],["notes",tt("Notas")]]; }
function impSep(){ return LANG==="en"?",":";"; }
function impFmtD(iso){ const [y,m,d]=iso.split("-"); return LANG==="en"?m+"/"+d+"/"+y:d+"/"+m+"/"+y; }
function impCsvCell(v){ v=String(v==null?"":v); return /[",;\n\r\t]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
function impCsv(rows){ const s=impSep(); return "\ufeff"+rows.map(r=>r.map(impCsvCell).join(s)).join("\r\n")+"\r\n"; }
function impDown(name,text){ const blob=new Blob([text],{type:"text/csv;charset=utf-8"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); }
function impModelo(){ const H=impHeads(), sh=g=>GROUP_SHORT[g]||GROUP_LABEL[g]||g;
  const rows=[H.map(h=>h[1]),
    [tt("Zoa rasta"),"Zoanthus",sh("zoa"),tt("Habitantes"),impFmtD("2025-03-10"),ORIGIN_L.Loja,"120","",QUAR.casa,"","",tt("Fica na rocha do meio")],
    [tt("Casal de palhaços"),"Amphiprion ocellaris",sh("palhaco"),tt("Habitantes"),impFmtD("2025-01-22"),ORIGIN_L.Hobbista,"90","2",QUAR.loja,"","",""],
    [tt("Acropora verde"),"",sh("sps"),tt("Wishlist"),"","","","","",PRIO.alta,"300",tt("Quero uma muda pequena")]];
  impDown(tt("modelo-tank-you")+".csv",impCsv(rows)); }

/* ---------- leitura do arquivo ---------- */
function impDecode(buf){ const u=new Uint8Array(buf); try{ return new TextDecoder("utf-8",{fatal:true}).decode(u).replace(/^\ufeff/,""); }
  catch(e){ return new TextDecoder("windows-1252").decode(u); } } /* Excel no Brasil salva CSV em ANSI */
function impParseCsv(txt){ const first=(txt.split(/\r?\n/).find(l=>l.trim())||""); const cnt=c=>{ let n=0,q=false; for(const ch of first){ if(ch==='"') q=!q; else if(ch===c&&!q) n++; } return n; };
  const sep=[";",",","\t"].map(c=>[c,cnt(c)]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[]; let row=[], cell="", q=false;
  for(let i=0;i<txt.length;i++){ const ch=txt[i];
    if(q){ if(ch==='"'){ if(txt[i+1]==='"'){ cell+='"'; i++; } else q=false; } else cell+=ch; continue; }
    if(ch==='"'&&cell==="") q=true; else if(ch===sep){ row.push(cell); cell=""; }
    else if(ch==="\n"||ch==="\r"){ if(ch==="\r"&&txt[i+1]==="\n") i++; row.push(cell); rows.push(row); row=[]; cell=""; }
    else cell+=ch; }
  if(cell!==""||row.length){ row.push(cell); rows.push(row); }
  return rows; }
async function impInflate(bytes){ const ds=new DecompressionStream("deflate-raw"); const out=new Response(new Blob([bytes]).stream().pipeThrough(ds)); return new Uint8Array(await out.arrayBuffer()); }
async function impUnzip(buf){ const u=new Uint8Array(buf), dv=new DataView(buf); let e=-1;
  for(let i=u.length-22;i>=Math.max(0,u.length-66000);i--){ if(dv.getUint32(i,true)===0x06054b50){ e=i; break; } } if(e<0) throw new Error("zip");
  const n=dv.getUint16(e+10,true); let p=dv.getUint32(e+16,true); const files={}; const td=new TextDecoder();
  for(let k=0;k<n;k++){ if(dv.getUint32(p,true)!==0x02014b50) break; const meth=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), xl=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    files[td.decode(u.subarray(p+46,p+46+nl))]={meth,csz,off}; p+=46+nl+xl+cl; }
  return async name=>{ const f=files[name]; if(!f) return null; const ln=dv.getUint16(f.off+26,true), lx=dv.getUint16(f.off+28,true), st=f.off+30+ln+lx; const raw=u.subarray(st,st+f.csz);
    const data=f.meth===0?raw:f.meth===8?await impInflate(raw):null; if(!data) throw new Error("zip"); return new TextDecoder().decode(data); }; }
function impXml(s){ return new DOMParser().parseFromString(s,"application/xml"); }
function impTag(el,name){ return [...el.getElementsByTagName("*")].filter(x=>x.localName===name); }
async function impParseXlsx(buf){ const get=await impUnzip(buf);
  const wb=await get("xl/workbook.xml"); if(!wb) throw new Error("zip"); const W=impXml(wb); const sh=impTag(W,"sheet")[0]; if(!sh) return [];
  let path="xl/worksheets/sheet1.xml"; const rid=sh.getAttribute("r:id")||[...sh.attributes].find(a=>a.localName==="id"&&a.prefix)?.value;
  const rels=await get("xl/_rels/workbook.xml.rels"); if(rels&&rid){ const r=impTag(impXml(rels),"Relationship").find(x=>x.getAttribute("Id")===rid); if(r){ const t=r.getAttribute("Target"); path=t.startsWith("/")?t.slice(1):"xl/"+t.replace(/^\.\//,""); } }
  const ss=await get("xl/sharedStrings.xml"); const SS=ss?impTag(impXml(ss),"si").map(si=>impTag(si,"t").filter(t=>t.parentNode.localName!=="rPh").map(t=>t.textContent).join("")):[];
  /* quais estilos são de data (para converter o número de série do Excel) */
  const stx=await get("xl/styles.xml"); const dateXf=new Set();
  if(stx){ const S2=impXml(stx), fm={}; impTag(S2,"numFmt").forEach(f=>fm[f.getAttribute("numFmtId")]=f.getAttribute("formatCode")||"");
    const xfs=impTag(S2,"cellXfs")[0]; if(xfs) [...xfs.children].forEach((x,i)=>{ const id=+x.getAttribute("numFmtId"); const code=(fm[id]||"").replace(/"[^"]*"|\[[^\]]*\]/g,"");
      if((id>=14&&id<=22)||(id>=45&&id<=47)||/[dy]/i.test(code)||(/m/i.test(code)&&!/[hs]/i.test(code)&&/[\/\-.]/.test(code))) dateXf.add(i); }); }
  const xs=await get(path); if(!xs) return []; const X=impXml(xs); const out=[];
  const col=r=>{ const m=/^([A-Z]+)/.exec(r||""); if(!m) return -1; let n=0; for(const ch of m[1]) n=n*26+ch.charCodeAt(0)-64; return n-1; };
  impTag(X,"row").forEach(rw=>{ const ri=(+rw.getAttribute("r")||out.length+1)-1; const row=out[ri]=out[ri]||[]; let ci=-1;
    impTag(rw,"c").forEach(c=>{ const cc=col(c.getAttribute("r")); ci=cc>=0?cc:ci+1; const t=c.getAttribute("t"), v=impTag(c,"v")[0];
      let val=""; if(t==="s") val=SS[+(v&&v.textContent)]||""; else if(t==="inlineStr") val=impTag(c,"t").map(x=>x.textContent).join(""); else if(v) val=v.textContent;
      if((!t||t==="n")&&val!==""&&dateXf.has(+c.getAttribute("s"))){ const d=new Date(Math.round((+val-25569)*864e5)); if(!isNaN(d)) val=d.toISOString().slice(0,10); }
      row[ci]=val; }); });
  for(let i=0;i<out.length;i++) out[i]=out[i]||[]; for(const r of out) for(let i=0;i<r.length;i++) if(r[i]==null) r[i]="";
  return out; }

/* ---------- valores ---------- */
function impDate(s){ s=String(s||"").trim(); if(!s) return {v:""}; let y,m,d, M;
  if((M=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[ T].*)?$/.exec(s))){ y=+M[1]; m=+M[2]; d=+M[3]; }
  else if((M=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/.exec(s))){ const a=+M[1], b=+M[2]; y=+M[3]; if(y<100) y+=2000; if(LANG==="en"){ m=a; d=b; } else { d=a; m=b; } }
  else if(/^\d{5}(\.\d+)?$/.test(s)){ const dt=new Date(Math.round((+s-25569)*864e5)); return isNaN(dt)?{bad:1}:{v:dt.toISOString().slice(0,10)}; }
  else return {bad:1};
  const dt=new Date(Date.UTC(y,m-1,d)); if(!(m>=1&&m<=12)||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d||y<1950) return {bad:1};
  const iso=dt.toISOString().slice(0,10); if(iso>today()) return {future:1}; return {v:iso}; }
function impOne(map,v){ const k=IMP_K(v); if(!k) return {v:""}; for(const key in map) if(map[key].some(x=>IMP_K(x)===k)) return {v:key}; return {bad:1}; }
/* palpite para um valor escrito diferente (Wishliste, habitante s): começo igual ou até 2 letras trocadas */
function impLev(a,b){ if(Math.abs(a.length-b.length)>2) return 9; let p=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ const c=[i]; for(let j=1;j<=b.length;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; } return p[b.length]; }
function impNear(map,v){ const k=IMP_K(v); if(k.length<3) return ""; let best="",bd=9; for(const key in map) for(const x of map[key]){ const t=IMP_K(x); if(t.length<3) continue; const d=(t.length>=4&&(k.startsWith(t)||t.startsWith(k)))?0:impLev(k,t); if(d<bd&&d<=2){ bd=d; best=key; } } return best; }
function impMaps(){ return {
  quarantine:{loja:[QUAR.loja,"loja","pela loja","store","shop","tienda"],casa:[QUAR.casa,"casa","em casa","home","at home","en casa"],nenhuma:[QUAR.nenhuma,"nenhuma","nao","sem","none","no","ninguna","sin cuarentena"]},
  priority:{alta:[PRIO.alta,"alta","high","alto"],media:[PRIO.media,"media","medium","medio"],baixa:[PRIO.baixa,"baixa","low","baja","bajo"]},
  list:{hab:[tt("Habitantes"),tt("Habitante"),"habitantes","habitante","inhabitants","inhabitant","livestock","aquario","tank","acuario","habitantes","sim","yes"],wish:[tt("Wishlist"),"wishlist","wish","lista de desejos","desejo","lista de deseos","deseo","quero"]} }; }
let IMP_GMAP=null;
function impGroupMap(){ if(IMP_GMAP) return IMP_GMAP; const m=new Map(), add=(k,g)=>{ k=IMP_K(k); if(!k) return; if(!m.has(k)) m.set(k,new Set()); m.get(k).add(g); };
  GROUPS.forEach(g=>{ add(g,g); add(GROUP_LABEL[g],g); add(String(GROUP_LABEL[g]).replace(/\s*\(.*\)\s*$/,""),g); add(GROUP_SHORT[g],g); });
  CATS.forEach(K=>{ add(K.l,"cat:"+K.k); add(K.one,"cat:"+K.k); }); return IMP_GMAP=m; }
function impGroup(v){ const k=IMP_K(v); if(!k) return {}; const s=impGroupMap().get(k); if(!s) return {bad:1}; const a=[...s];
  const g=a.filter(x=>!x.startsWith("cat:")); if(g.length===1) return {g:g[0]}; const c=a.find(x=>x.startsWith("cat:")); if(c) return {cat:c.slice(4)}; return {bad:1}; }
/* espécie: igual ao nome científico (ou ao valor salvo) = mesma espécie; nome popular ou parte do nome = só sugestão */
function impSp(txt){ const n=normTxt(txt).replace(/\s+/g," ").trim(); if(n.length<3) return null;
  for(const x of SP_INDEX){ const l=spLabel(x.sp); if(normTxt(l.sci).trim()===n||normTxt(x.sp).trim()===n) return {sp:x.sp,g:x.g,exact:true}; }
  for(const x of SP_INDEX){ const l=spLabel(x.sp); const pops=[l.pop,String(x.sp).replace(/^.*?\((.*)\)$/,"$1"),...(x.x||[])].join(",").split(",").map(t=>normTxt(t).trim()).filter(Boolean); if(pops.includes(n)) return {sp:x.sp,g:x.g,pop:true}; }
  const ws=n.split(" ").filter(w=>w.length>=3); if(!ws.length) return null; const hits=SP_INDEX.filter(x=>ws.every(w=>x.n.includes(w)));
  return hits.length&&hits.length<=6?{sp:hits[0].sp,g:hits[0].g}:null; }
const impGenus=sp=>normTxt(String(sp).split(" (")[0]).trim().split(" ")[0];
/* sem espécie: procura no nome um apelido conhecido ("forest fire") ou um gênero ("Acrópora"); avisa se os dois não batem */
function impSpName(name){ const r=impSp(name); if(r&&(r.exact||r.pop)) return r;
  const pad=" "+normTxt(name).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()+" "; let best=null;
  for(const x of SP_INDEX){ const l=spLabel(x.sp); const ph=[l.pop,String(x.sp).replace(/^.*?\((.*)\)$/,"$1"),...(x.x||[])].join(",").split(",").map(t=>normTxt(t).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()).filter(t=>t.length>=6&&t.includes(" "));
    for(const q of ph) if(pad.includes(" "+q+" ")&&(!best||q.length>best.ph.length)) best={sp:x.sp,g:x.g,ph:q}; }
  let m=best||r; const ws=pad.trim().split(" ").filter(w=>w.length>=4);
  if(!m){ const gx=SP_INDEX.find(x=>ws.includes(normTxt(String(x.sp).split(" (")[0]).trim())); if(gx) m={sp:gx.sp,g:gx.g}; }
  if(m&&m.ph){ const gs=new Set(SP_INDEX.map(x=>impGenus(x.sp))); const said=ws.find(w=>gs.has(w)&&w!==impGenus(m.sp)); if(said) m.clash=said.charAt(0).toUpperCase()+said.slice(1); }
  return m; }
function impOrigin(v){ v=String(v||"").trim(); if(!v) return ""; const k=IMP_K(v); const h=ORIGINS.find(o=>IMP_K(o)===k||IMP_K(ORIGIN_L[o])===k||(o==="Loja"&&["store","shop","tienda"].includes(k))||(o==="Leilão"&&["auction","subasta"].includes(k))||(o==="Troca"&&["trade","intercambio","cambio"].includes(k))||(o==="Hobbista"&&["hobbyist","aficionado","acuarista"].includes(k))); return h||v; }
function impNum(v){ v=String(v||"").replace(/R\$|US\$|\$|€|£|ARS|MXN|EUR|USD|BRL/gi,"").trim(); if(!v) return {v:""}; const p=parseNum(v); return p.v==null||p.v<0?{bad:1}:{v:p.v}; }

/* ---------- prévia ---------- */
function impBuild(rows,file){ const P={file:file.name,kind:/\.xlsx$/i.test(file.name)?"xlsx":"csv",rows:[],cols:{},unknown:[],head:[],tank:S.impTank||S.tank,step:"previa"};
  let hi=rows.findIndex(r=>r.some(c=>String(c).trim())); if(hi<0) return {err:tt("A planilha está vazia.")};
  const head=rows[hi].map(c=>String(c||"").trim()); P.head=head;
  head.forEach((h,i)=>{ const k=IMP_K(h); if(!k) return; const f=Object.keys(IMP_COLS).find(c=>IMP_COLS[c].includes(k)||IMP_K(impHeads().find(x=>x[0]===c)[1])===k); if(f&&P.cols[f]==null) P.cols[f]=i; else P.unknown.push(h); });
  if(P.cols.name==null) return {err:tt("Não achei a coluna Nome. Confira se a primeira linha tem os títulos das colunas, como no modelo.")};
  const data=rows.slice(hi+1).map((r,i)=>({r,ln:hi+2+i})).filter(x=>x.r.some(c=>String(c).trim()));
  if(!data.length) return {err:tt("A planilha só tem os títulos. Coloque pelo menos um habitante embaixo deles.")};
  if(data.length>IMP_MAX) return {err:tt("Sua planilha tem {n} linhas e o limite é {m} por vez. Divida em partes e importe uma de cada vez.",{n:tNum(data.length),m:tNum(IMP_MAX)})};
  const M=impMaps(), get=(r,f)=>P.cols[f]==null?"":String(r[P.cols[f]]==null?"":r[P.cols[f]]).trim();
  const def=S.impList==="wish";
  P.rows=data.map(({r,ln})=>{ const o={ln,raw:r,errs:[],inc:true,useSug:false};
    o.name=get(r,"name").slice(0,120); if(!o.name) o.errs.push(tt("falta o nome"));
    const lv=get(r,"list"), l=impOne(M.list,lv); o.wish=l.v?l.v==="wish":def; o.warns=[];
    if(l.bad){ const g=impNear(M.list,lv); o.listQ={raw:lv,guess:g,ok:false}; if(g) o.wish=g==="wish"; }
    o.spRaw=get(r,"species").slice(0,120); const gq=impGroup(get(r,"group")); if(gq.bad) o.gBad=get(r,"group");
    o.group=gq.g||""; o.cat=gq.cat||(gq.g?GROUP_CAT[gq.g].k:"");
    const m=o.spRaw?impSp(o.spRaw):impSpName(o.name);
    if(m&&m.exact&&o.spRaw){ o.species=m.sp; if(!o.group&&(!o.cat||GROUP_CAT[m.g].k===o.cat)) o.group=m.g; }
    else { o.species=o.spRaw; if(m&&(!o.cat||GROUP_CAT[m.g].k===o.cat)&&(!o.group||o.group===m.g||!o.spRaw)){ o.sug=m; if(m.pop||(m.ph&&!m.clash)) o.useSug=o.autoSug=true; } }
    const d=impDate(get(r,"addedAt")); if(d.bad) o.warns.push(tt("a data \"{v}\" não existe e vai ficar em branco",{v:get(r,"addedAt")})); else if(d.future) o.warns.push(tt("a data \"{v}\" ainda não chegou e vai ficar em branco",{v:get(r,"addedAt")})); o.addedAt=d.bad||d.future?"":d.v||"";
    o.origin=impOrigin(get(r,"origin")).slice(0,80);
    const p=impNum(get(r,"paid")); if(p.bad) o.warns.push(tt("o valor pago \"{v}\" não é um número e vai ficar em branco",{v:get(r,"paid")})); o.paid=p.bad?"":p.v;
    const mp=impNum(get(r,"maxPrice")); if(mp.bad) o.warns.push(tt("o preço máximo \"{v}\" não é um número e vai ficar em branco",{v:get(r,"maxPrice")})); o.maxPrice=mp.bad?"":mp.v;
    const qv=get(r,"qty"); o.qty=""; if(qv){ const n=Number(qv.replace(",",".")); if(!(n>=1)||Math.round(n)!==n) o.warns.push(tt("a quantidade \"{v}\" não é um número inteiro e vai ficar em branco",{v:qv})); else o.qty=n; }
    o.zone="";
    const qu=impOne(M.quarantine,get(r,"quarantine")); if(qu.bad) o.warns.push(tt("a quarentena \"{v}\" não é uma das opções do app e vai ficar em branco",{v:get(r,"quarantine")})); o.quarantine=qu.v||"";
    const pr=impOne(M.priority,get(r,"priority")); if(pr.bad) o.warns.push(tt("a prioridade \"{v}\" não é Alta, Média ou Baixa e vai ficar Média",{v:get(r,"priority")})); o.priority=pr.v||"";
    o.notes=get(r,"notes").slice(0,2000);
    return o; });
  impDups(P); return {P}; }
function impKey(name,sp){ return normTxt(name).replace(/\s+/g," ").trim()+"|"+normTxt(sp).replace(/\s+/g," ").trim(); }
function impDups(P){ const have=new Set((S.allCorals||[]).filter(c=>tankOf("corals",c.id)===P.tank&&!c.gone).map(c=>impKey(c.name,c.species||""))), seen=new Set();
  P.rows.forEach(o=>{ if(o.errs.length) return; const k=impKey(o.name,impSpOf(o)); const was=o.dup; o.dup=have.has(k)?"tank":seen.has(k)?"sheet":""; if(o.dup&&!was) o.inc=false; if(!o.dup&&was) o.inc=true; seen.add(k); }); }
function impSpOf(o){ return o.useSug&&o.sug?o.sug.sp:o.species; }
function impGroupOf(o){ return o.group||(o.useSug&&o.sug?o.sug.g:""); }
function impState(o){ const L=o.listQ&&!o.listQ.ok; return o.errs.length?"err":!impGroupOf(o)?"group":L&&!o.listQ.guess?"list":o.dup||(o.sug&&!o.useSug)||L||o.warns.length?"rev":"ok"; }
function impOk(o){ const s=impState(o); return o.inc&&(s==="ok"||s==="rev"); }
function impCount(P){ const a=P.rows.filter(impOk); return {all:a.length,wish:a.filter(o=>o.wish).length,hab:a.filter(o=>!o.wish).length}; }
function impGoLabel(c){ if(!c.all) return tt("Nada para importar ainda"); if(!c.wish) return ttn(c.all,"Importar {n} habitante","Importar {n} habitantes"); if(!c.hab) return ttn(c.all,"Adicionar {n} item à Wishlist","Adicionar {n} itens à Wishlist"); return ttn(c.all,"Importar {n} item","Importar {n} itens"); }

/* ---------- tela ---------- */
function impCss(){ if(document.getElementById("imp-css")) return; const s=document.createElement("style"); s.id="imp-css"; s.textContent=`
.imp .card{display:grid;gap:10px}.imp .card h3{margin:0}.imp-n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--accent-soft,rgba(0,120,200,.12));color:var(--accent,#0a6);font-size:12.5px;font-weight:700;margin-right:6px}
.imp-sum{display:flex;flex-wrap:wrap;gap:6px}.imp-list{display:grid;gap:8px}
.imp-r{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.imp-r.err{border-color:var(--bad,#c33)}.imp-r .imp-ck{grid-row:span 3;align-self:start;margin-top:3px;width:20px;height:20px}
.imp-r .imp-t{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;min-width:0}.imp-r .imp-t b{overflow-wrap:anywhere}
.imp-r .imp-s{font-size:13.5px;color:var(--muted);overflow-wrap:anywhere}.imp-r .imp-x{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.imp-r select{max-width:100%;font:inherit;font-size:14px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink)}
.imp-foot{position:sticky;bottom:calc(8px + env(safe-area-inset-bottom));z-index:3;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;align-items:center;padding:10px 12px;border-radius:14px;background:var(--surface);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.12)}
.imp-foot .imp-fs{margin-right:auto}.imp-bt{display:flex;flex-wrap:wrap;gap:8px}.imp-dest{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.imp-dest select{width:100%}.imp-b{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)}.imp-b:first-of-type{border-top:0}
@media (min-width:900px){.imp-r{grid-template-columns:auto minmax(0,1.2fr) minmax(0,1.6fr) auto;align-items:center}.imp-r .imp-ck{grid-row:auto;align-self:center;margin:0}.imp-r .imp-x{justify-content:flex-end}}`; document.head.appendChild(s); }
function impBack(){ const f=S.impFrom; return f==="wishlist"?"#wishlist":f==="habitantes"?"#habitantes":"#backup"; }
function impTankName(id){ const t=(S.tanks||[]).find(x=>x.id===id); return t?(t.name||tt("Sem nome")):"—"; }
function impBatches(){ const m=new Map(); (S.allCorals||[]).forEach(c=>{ const b=c.batch; if(!b||!b.id) return; const x=m.get(b.id)||{id:b.id,at:b.at,file:b.file||"",n:0,tanks:new Set()}; x.n++; x.tanks.add(tankOf("corals",c.id)); m.set(b.id,x); });
  return [...m.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at))); }
function vImportar(){ impCss(); const P=S.imp;
  const head=`<div class="lg-top"><a class="btn sm ghost" href="${impBack()}" aria-label="${tt("Voltar")}">←</a><h2>${tt("Importar da minha planilha")}</h2></div>`;
  if(P&&P.step==="feito") return `<section class="sec acct imp">${head}${impFeito(P)}</section>`;
  if(P&&P.step==="previa") return `<section class="sec acct imp">${head}${impPrevia(P)}</section>`;
  const tanks=(S.tanks||[]), tk=S.impTank&&tanks.some(t=>t.id===S.impTank)?S.impTank:S.tank;
  const B=impBatches();
  return `<section class="sec acct imp">${head}
    <div class="card"><h3><span class="imp-n">1</span>${tt("Baixe o modelo, se quiser")}</h3>
      <span class="small muted">${tt("Você pode usar o modelo ou a sua própria planilha. Só a coluna Nome é obrigatória. O app reconhece os títulos das colunas em português, inglês e espanhol.")}</span>
      <div class="row"><button class="btn" type="button" data-act="impmodelo">${tt("Baixar meu modelo")}</button></div></div>
    <div class="card"><h3><span class="imp-n">2</span>${tt("Escolha para onde vão")}</h3>
      <div class="imp-dest"><div class="field"><label for="imp-tank">${tt("Aquário")}</label><select id="imp-tank" data-imp="tank">${tanks.map(t=>`<option value="${esc(t.id)}" ${t.id===tk?"selected":""}>${esc(t.name||tt("Sem nome"))}</option>`).join("")}</select></div>
      <div class="field"><label for="imp-list">${tt("Quando a coluna Lista estiver vazia")}</label><select id="imp-list" data-imp="list"><option value="hab" ${S.impList!=="wish"?"selected":""}>${tt("Vai para Habitantes")}</option><option value="wish" ${S.impList==="wish"?"selected":""}>${tt("Vai para a Wishlist")}</option></select></div></div></div>
    <div class="card"><h3><span class="imp-n">3</span>${tt("Escolha a planilha")}</h3>
      <span class="small muted">${tt("CSV ou Excel (.xlsx), até {n} linhas. Antes de gravar, você confere tudo numa prévia. Fotos ficam para depois.",{n:tNum(IMP_MAX)})}</span>
      ${S.impErr?`<p class="small" role="alert" style="color:var(--bad,#c33);margin:0">${esc(S.impErr)}</p>`:""}
      <div class="row"><button class="btn primary" type="button" data-act="impfile" ${S.impBusy?"disabled":""}>${tt(S.impBusy?"Lendo a planilha…":"Escolher minha planilha")}</button></div></div>
    ${B.length?`<div class="card"><h3>${tt("Minhas importações")}</h3>
      ${B.map(b=>`<div class="imp-b"><span><b>${ttn(b.n,"{n} item","{n} itens")}</b> · ${esc(fmtDate(String(b.at||"").slice(0,10)))} · ${esc([...b.tanks].map(impTankName).join(", "))}${b.file?`<br><span class="small muted">${esc(b.file)}</span>`:""}</span>
        <button class="btn sm ghost" type="button" data-act="impundo" data-id="${esc(b.id)}" ${S.impUndo?"disabled":""}>${tt("Desfazer")}</button></div>`).join("")}
      <span class="small muted">${tt("Desfazer apaga os itens daquela importação, inclusive os que você editou depois.")}</span></div>`:""}
  </section>`; }
function impRow(o,i){ const st=impState(o), K=impGroupOf(o)?GROUP_CAT[impGroupOf(o)]:o.cat?catByKey(o.cat):null;
  const LQ=o.listQ&&!o.listQ.ok;
  const chip=st==="err"?`<span class="chip bad">${tt("Não vai entrar")}</span>`:st==="group"?`<span class="chip warn">${tt("Escolha o grupo")}</span>`:st==="list"?`<span class="chip warn">${tt("Escolha a lista")}</span>`:o.dup?`<span class="chip warn">${tt("Possível repetido")}</span>`:o.sug&&!o.useSug?`<span class="chip warn">${tt("Confira a espécie")}</span>`:LQ?`<span class="chip warn">${tt("Confira a lista")}</span>`:o.warns.length?`<span class="chip warn">${tt("Confira os detalhes")}</span>`:`<span class="chip ok">${tt("Pronto para entrar")}</span>`;
  const sp=impSpOf(o), g=impGroupOf(o);
  const sub=[sp?spShow(sp):"",g?GROUP_LABEL[g]:"",o.wish?tt("Wishlist"):tt("Habitantes"),o.addedAt?fmtDate(o.addedAt):"",o.qty>1?tt("{n} unidades",{n:tNum(o.qty)}):"",o.paid!==""&&o.paid!=null?tt("pago {v}",{v:"$ "+fmt(o.paid,2)}):"",o.maxPrice!==""&&o.maxPrice!=null?tt("até {v}",{v:"$ "+fmt(o.maxPrice,2)}):""].filter(Boolean).join(" · ");
  const gsel=st==="group"||(!o.errs.length&&!o.group)?`<select data-imp="g" data-i="${i}" aria-label="${tt("Grupo da linha {n}",{n:o.ln})}"><option value="">${tt("Escolher o grupo…")}</option>${(K?[K]:CATS).map(k=>`<optgroup label="${esc(k.l)}">${k.groups.map(x=>`<option value="${x}" ${impGroupOf(o)===x?"selected":""}>${esc(GROUP_LABEL[x])}</option>`).join("")}</optgroup>`).join("")}</select>`:"";
  const lsel=o.listQ&&!o.errs.length?`<select data-imp="l" data-i="${i}" aria-label="${tt("Lista da linha {n}",{n:o.ln})}">${st==="list"?`<option value="" selected>${tt("Escolher a lista…")}</option>`:""}<option value="hab" ${st!=="list"&&!o.wish?"selected":""}>${tt("Habitantes")}</option><option value="wish" ${st!=="list"&&o.wish?"selected":""}>${tt("Wishlist")}</option></select>`:"";
  const sug=o.sug&&!o.errs.length?`<button class="btn sm ${o.useSug?"":"ghost"}" type="button" data-act="impsug" data-i="${i}" aria-pressed="${o.useSug}">${o.useSug?tt("Manter o que escrevi"):tt("Usar a sugestão: {s}",{s:esc(spShow(o.sug.sp))})}</button>`:"";
  const notes=[]; if(!o.errs.length){
    if(LQ) notes.push(o.listQ.guess?tt("Não reconheci \"{v}\" na coluna Lista. Parece {l}; troque se for outro lugar.",{v:o.listQ.raw,l:o.listQ.guess==="wish"?tt("Wishlist"):tt("Habitantes")}):tt("Não reconheci \"{v}\" na coluna Lista. Escolha onde ele entra.",{v:o.listQ.raw}));
    if(o.gBad&&st==="group") notes.push(tt("Não reconheci o grupo \"{v}\". Escolha um aqui do lado.",{v:o.gBad}));
    if(o.sug&&o.sug.clash&&!o.useSug) notes.push(tt("\"{p}\" é {s}, não {a}. Confira antes de importar.",{p:o.sug.ph,s:spShow(o.sug.sp),a:o.sug.clash}));
    if(o.autoSug&&o.useSug) notes.push(o.spRaw?tt("Entendi \"{v}\" como {s}.",{v:o.spRaw,s:spShow(o.sug.sp)}):tt("Pelo nome, entendi como {s}.",{s:spShow(o.sug.sp)}));
    o.warns.forEach(w=>notes.push(w.charAt(0).toUpperCase()+w.slice(1)+"."));
    if(o.dup) notes.push(o.dup==="tank"?tt("Já existe um com esse nome e essa espécie neste aquário. Marque se quiser importar mesmo assim."):tt("Repete uma linha de cima. Marque se quiser importar mesmo assim.")); }
  const why=o.errs.length?`<span class="imp-s" style="color:var(--bad,#c33)">${esc(tt("Linha {n}: {m}",{n:o.ln,m:o.errs.join("; ")}))}</span>`:notes.map(t=>`<span class="imp-s">${esc(t)}</span>`).join("");
  return `<div class="imp-r ${st==="err"?"err":""}">
    ${o.errs.length?`<span class="imp-ck" aria-hidden="true"></span>`:`<input class="imp-ck" type="checkbox" data-act="impinc" data-i="${i}" ${o.inc?"checked":""} aria-label="${tt("Importar a linha {n}",{n:o.ln})}">`}
    <div><div class="imp-t"><span class="small muted">${tt("Linha {n}",{n:o.ln})}</span><b>${esc(o.name||"—")}</b>${chip}</div>${sub?`<div class="imp-s">${esc(sub)}</div>`:""}${why}</div>
    ${gsel||lsel||sug?`<div class="imp-x">${lsel}${gsel}${sug}</div>`:""}</div>`; }
function impPrevia(P){ const c=impCount(P), ok=P.rows.filter(o=>impState(o)==="ok").length, rev=P.rows.filter(o=>{ const s=impState(o); return s==="rev"||s==="group"||s==="list"; }).length, bad=P.rows.filter(o=>o.errs.length).length;
  const order=P.rows.map((o,i)=>[o,i]).sort((a,b)=>{ const r=o=>({err:0,group:1,list:1,rev:2,ok:3})[impState(o)]; return r(a[0])-r(b[0])||a[0].ln-b[0].ln; });
  return `<div class="card"><span class="small muted">${esc(P.file)} · ${tt("para {t}",{t:esc(impTankName(P.tank))})}</span>
      <div class="imp-sum"><span class="chip ok">${ttn(ok,"{n} pronto","{n} prontos")}</span>${rev?`<span class="chip warn">${ttn(rev,"{n} para conferir","{n} para conferir")}</span>`:""}${bad?`<span class="chip bad">${ttn(bad,"{n} com erro","{n} com erro")}</span>`:""}</div>
      ${P.unknown.length?`<span class="small muted">${tt("Colunas que o app não usa e vão ficar de fora: {c}",{c:esc(P.unknown.join(", "))})}</span>`:""}
      ${bad?`<span class="small muted">${tt("As linhas com erro não entram. Você pode baixá-las, corrigir na planilha e importar depois.")}</span><div class="row"><button class="btn sm" type="button" data-act="imperr">${tt("Baixar minhas linhas com erro")}</button></div>`:""}</div>
    <div class="imp-list">${order.map(([o,i])=>impRow(o,i)).join("")}</div>
    ${P.saveErr?`<p class="small" role="alert" style="color:var(--bad,#c33)">${esc(P.saveErr)}</p>`:""}
    <div class="imp-foot"><span class="small muted imp-fs">${tt("Nada é gravado antes de você tocar em importar.")}</span>
      <button class="btn ghost" type="button" data-act="impnew" ${P.saving?"disabled":""}>${tt("Escolher outra planilha")}</button>
      <button class="btn primary" type="button" data-act="impgo" ${c.all&&!P.saving?"":"disabled"}>${P.saving?tt("Importando…"):impGoLabel(c)}</button></div>`; }
function impFeito(P){ const bad=P.rows.filter(o=>o.errs.length).length, skip=P.rows.length-bad-P.done.all;
  const msg=P.done.wish&&P.done.hab?tt("{h} em Habitantes e {w} na Wishlist de {t}.",{h:tNum(P.done.hab),w:tNum(P.done.wish),t:impTankName(P.tank)}):P.done.wish?ttn(P.done.wish,"{n} item entrou na Wishlist de {t}.","{n} itens entraram na Wishlist de {t}.",{t:impTankName(P.tank)}):ttn(P.done.hab,"{n} habitante entrou em {t}.","{n} habitantes entraram em {t}.",{t:impTankName(P.tank)});
  return `<div class="card"><h3>${tt("Importação concluída")}</h3><p style="margin:0">${esc(msg)}</p>
    ${bad?`<span class="small muted">${ttn(bad,"{n} linha com erro ficou de fora.","{n} linhas com erro ficaram de fora.")}</span>`:""}${skip>0?`<span class="small muted">${ttn(skip,"{n} linha você deixou de fora.","{n} linhas você deixou de fora.")}</span>`:""}
    <div class="imp-bt"><a class="btn primary" href="${P.done.hab?"#habitantes":"#wishlist"}">${tt(P.done.hab?"Ver meus habitantes":"Ver minha Wishlist")}</a>
      ${bad?`<button class="btn" type="button" data-act="imperr">${tt("Baixar minhas linhas com erro")}</button>`:""}
      <button class="btn ghost" type="button" data-act="impundo" data-id="${esc(P.done.batch)}" ${S.impUndo?"disabled":""}>${tt("Desfazer esta importação")}</button></div></div>`; }

/* ---------- gravar ---------- */
function impDoc(o,batch){ const sp=impSpOf(o), g=impGroupOf(o); let c;
  if(o.wish){ c={wish:true,name:o.name,group:g,species:sp||"",zone:o.zone,priority:o.priority||"media",maxPrice:o.maxPrice!==""?String(o.maxPrice):"",notes:o.notes,cover:{},gallery:[],frags:[],history:[]};
    if(o.origin) c.origin=o.origin; }
  else { c={name:o.name,group:g,species:sp||"",origin:o.origin,addedAt:o.addedAt,dippedAt:"",zone:o.zone,quarantine:o.quarantine,notes:o.notes,cover:{},gallery:[],frags:[],history:[]};
    const K=GROUP_CAT[g]; newFrags(c); if(K.qty&&o.qty) c.qty=o.qty;
    if(o.paid!==""){ if(K.frags&&c.frags&&c.frags[0]) c.frags[0].price=o.paid; else c.paid=String(o.paid); }
    snapHistory(c); if(o.addedAt&&c.history.length) c.history[0].d=o.addedAt; }
  c.updatedAt=batch.at; c.batch=batch; return c; }
async function impGo(){ const P=S.imp; if(!P||P.saving) return; const list=P.rows.filter(impOk); if(!list.length) return;
  if(!S.db||!S.db.insertMany){ toast(tt("Nesta visualização dá só para ver. Nada pode ser alterado por aqui."),true); return; }
  P.saving=true; P.saveErr=""; render();
  const batch={id:rid("b"),at:new Date().toISOString(),file:String(P.file||"").slice(0,120)};
  try{ await S.db.insertMany("corals",list.map(o=>({id:rid("c"),tank:P.tank,data:impDoc(o,batch)})));
    P.done={all:list.length,wish:list.filter(o=>o.wish).length,hab:list.filter(o=>!o.wish).length,batch:batch.id}; P.step="feito";
    if(window.tyUso) tyUso.ev("importar_concluiu",P.kind); }
  catch(e){ P.saveErr=tt("Nada foi importado. {e}",{e:errMsg(e)}); }
  finally{ P.saving=false; render(); scrollTo(0,0); } }
function impErrCsv(){ const P=S.imp; if(!P) return; const bad=P.rows.filter(o=>o.errs.length); if(!bad.length) return;
  const w=Math.max(P.head.length,...bad.map(o=>o.raw.length));
  const rows=[P.head.concat(Array(w-P.head.length).fill("")).concat([tt("Linha"),tt("O que corrigir")])].concat(bad.map(o=>o.raw.concat(Array(w-o.raw.length).fill("")).concat([o.ln,o.errs.join("; ")])));
  impDown(tt("linhas-com-erro")+".csv",impCsv(rows)); }
function impPick(){ const i=document.createElement("input"); i.type="file"; i.accept=".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"; i.style.display="none"; document.body.appendChild(i);
  i.addEventListener("change",async()=>{ const f=i.files&&i.files[0]; i.remove(); if(!f) return; S.impErr=""; S.impBusy=true; render();
    try{ if(f.size>IMP_MB*1048576) throw {msg:tt("O arquivo passa de {n} MB. Divida a planilha em partes.",{n:IMP_MB})};
      const buf=await f.arrayBuffer(); let rows; const zip=new Uint8Array(buf.slice(0,2)); const isZip=zip[0]===0x50&&zip[1]===0x4b;
      if(/\.xls$/i.test(f.name)&&!isZip) throw {msg:tt("Esse é o formato antigo do Excel (.xls). No Excel, salve como .xlsx ou CSV e escolha de novo.")};
      if(/\.(numbers|ods)$/i.test(f.name)) throw {msg:tt("Esse formato o app ainda não lê. Exporte a planilha como CSV ou Excel (.xlsx) e escolha de novo.")};
      if(isZip){ if(typeof DecompressionStream!=="function") throw {msg:tt("Este navegador não abre arquivos .xlsx. Salve a planilha como CSV e escolha de novo.")};
        try{ rows=await impParseXlsx(buf); }catch(e){ throw {msg:tt("Não consegui ler esse arquivo do Excel. Salve a planilha como CSV e escolha de novo.")}; } }
      else rows=impParseCsv(impDecode(buf));
      const r=impBuild(rows,f); if(r.err) throw {msg:r.err}; S.imp=r.P; if(window.tyUso) tyUso.ev("importar_previa",r.P.kind); scrollTo(0,0); }
    catch(e){ S.impErr=e&&e.msg?e.msg:tt("Não consegui ler essa planilha."); }
    finally{ S.impBusy=false; render(); } });
  i.click(); }
function impUndo(el){ const id=el.dataset.id; const rows=(S.allCorals||[]).filter(c=>c.batch&&c.batch.id===id); if(!rows.length) return;
  const edited=rows.filter(c=>c.updatedAt&&c.batch.at&&c.updatedAt>c.batch.at).length;
  askSheet(tt("Desfazer esta importação?"),`<p class="small muted">${ttn(rows.length,"{n} item desta importação vai ser apagado.","{n} itens desta importação vão ser apagados.")}${edited?" "+ttn(edited,"{n} deles você editou depois.","{n} deles você editou depois."):""}</p>`,
    `<button class="btn" type="button" data-ask="keep">${tt("Manter")}</button><button class="btn danger" type="button" data-ask="undo">${tt("Desfazer importação")}</button>`,
    async k=>{ if(k!=="undo") return; S.impUndo=true; render();
      try{ const n=await S.db.deleteMany("corals",rows.map(c=>c.id)); toast(ttn(n,"{n} item apagado","{n} itens apagados")); if(window.tyUso) tyUso.ev("importar_desfez");
        if(S.imp&&S.imp.done&&S.imp.done.batch===id) S.imp=null; }
      catch(e){ toast(errMsg(e),true); }
      finally{ S.impUndo=false; render(); } }); }
if(!window.impBound){ window.impBound=true;
  document.addEventListener("change",e=>{ const t=e.target; if(!t||!t.dataset||!t.dataset.imp) return; const k=t.dataset.imp;
    if(k==="tank"){ S.impTank=t.value; return; } if(k==="list"){ S.impList=t.value; return; }
    if(k==="l"&&S.imp){ const o=S.imp.rows[+t.dataset.i]; if(!o||!o.listQ) return; o.listQ.ok=!!t.value; if(t.value) o.wish=t.value==="wish"; render(); return; }
    if(k==="g"&&S.imp){ const o=S.imp.rows[+t.dataset.i]; if(!o) return; o.group=t.value; o.cat=t.value?GROUP_CAT[t.value].k:o.cat; if(o.sug&&GROUP_CAT[o.sug.g].k!==o.cat) o.useSug=false; impDups(S.imp); render(); } }); }
Object.assign(A,{
  impmodelo(){ impModelo(); if(window.tyUso) tyUso.ev("importar_modelo"); },
  impfile(){ if(S.off){ toast(tt("Sem conexão: dá para ver, mas não para importar agora."),true); return; } impPick(); },
  impnew(){ S.imp=null; S.impErr=""; render(); impPick(); },
  impinc(el){ const o=S.imp&&S.imp.rows[+el.dataset.i]; if(!o) return; o.inc=!!el.checked; render(); },
  impsug(el){ const o=S.imp&&S.imp.rows[+el.dataset.i]; if(!o||!o.sug) return; o.useSug=!o.useSug; impDups(S.imp); render(); },
  impgo(){ impGo(); },
  imperr(){ impErrCsv(); },
  impundo(el){ impUndo(el); }
});
