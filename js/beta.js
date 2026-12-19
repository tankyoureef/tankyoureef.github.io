"use strict";
/* v1.250 · TY-002 Beta fechado. Parte carregada só para quem entrou pelo link do beta (OD_FILES.beta em nucleo.js).
   - Convite: link do app com ?beta. Marca o aparelho (ty-beta-inv) e, no cadastro, a conta (user_metadata.beta_inv).
   - Consentimento: tela única antes do app (v1.251: o app todo está em beta, só o botão Começar). user_metadata.beta = {v:1, ok:data}.
   - "Minhas missões do beta" no Painel: marcam sozinhas pelo que a pessoa já cadastrou. Esconder fica em beta.hide.
   - "Minha opinião": nota de 0 a 10 e duas perguntas abertas → tabela reports (kind "opiniao"), lida em Conta → Reportes.
   - Estatísticas: o aparelho de quem aceitou manda beta:"1" junto (uso.js lê ty-beta), sem nome nem e-mail. */
const BT_MAX=900;
function btMeta(){ return uMeta().beta||{}; }
function btSave(patch){ const b=Object.assign({v:1},btMeta(),patch); return metaSave({beta:b,beta_inv:null}); }
function btAnyPhoto(c){ const has=o=>Object.values(o||{}).some(Boolean); return has(c.cover)||(c.frags||[]).some(f=>has(f.photos)); }
function btMissions(){ const C=S.allCorals||[], b=btMeta();
  return [
    {k:"tank",t:tt("Criar meu aquário"),ok:(S.tanks||[]).length>0},
    {k:"test",t:tt("Registrar meu primeiro teste"),ok:(S.allTests||[]).length>0},
    {k:"hab",t:tt("Cadastrar um habitante com foto"),ok:C.some(c=>!c.wish&&!c.gone&&btAnyPhoto(c))},
    {k:"rem",t:tt("Criar um lembrete"),ok:(S.allRems||[]).length>0},
    {k:"wish",t:tt("Salvar um animal na minha Wishlist"),ok:C.some(c=>c.wish)},
    {k:"op",t:tt("Dar minha opinião"),ok:!!b.op}
  ]; }

/* ---------- tela de consentimento ---------- */
function btConsent(){ if(window.tyUso) tyUso.view("beta");
  const lk=(h,l)=>`<a href="#${h}">${l}</a>`;
  return `<section class="sec bt-wrap"><div class="card login bt-c">
    <img class="logo" src="icons/mark.png" alt="Tank You">
    <h2>${tt("Boas-vindas ao beta do Tank You")}</h2>
    <p class="bt-in">${tt("Você está entre os primeiros Aquaristas a testar o app. Antes de começar, veja como o beta funciona:")}</p>
    <ul class="bt-list">
      <li>${tt("O app ainda está em teste: algumas telas podem mudar ou falhar. O que você cadastra fica guardado, com cópia de segurança toda semana.")}</li>
      <li>${tt("Para entender o uso, o app conta telas e botões sem o seu nome, o seu e-mail ou o que você cadastra.")}</li>
      <li>${tt("Podemos pedir a sua opinião pelo e-mail da sua conta.")}</li>
      <li>${tt("Se quiser parar, você pode excluir sua conta e seus dados quando quiser, em Conta → Excluir minha conta.")}</li>
    </ul>
    <span class="small muted">${tt("Mais detalhes nos {t} e na {p}.",{t:lk("termos",tt("Termos de uso")),p:lk("politica",tt("Política de privacidade"))})}</span>
    <button class="btn primary" type="button" data-act="betayes">${tt("Começar")}</button>
  </div></section>`; }

/* ---------- cartão do Painel ---------- */
/* v1.253: o cartão recolhe e expande (pedido do Álvaro, 18/12); nunca some. beta.min guarda se está recolhido (o antigo beta.hide conta como recolhido). */
function btCard(){ const b=btMeta(); if(!b.ok||S.ro) return "";
  const m=btMissions(), n=m.filter(x=>x.ok).length, all=n===m.length, nx=m.find(x=>!x.ok), min=!!(b.min||b.hide);
  const head=`<button type="button" class="bt-h" data-act="betamin" aria-expanded="${!min}"><h3>${all?tt("Missões completas!"):tt("Minhas missões do beta")}</h3><span class="bt-n num">${n}/${m.length}</span><span class="bt-chev${min?"":" up"}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span><span class="sr-only">${min?tt("Expandir"):tt("Recolher")}</span></button>`;
  const bar=`<div class="bt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${m.length}" aria-valuenow="${n}" aria-label="${tt("Missões feitas")}"><i style="width:${Math.round(n/m.length*100)}%"></i></div>`;
  if(min) return `<section class="sec"><div class="card bt-card bt-min">${head}${bar}</div></section>`;
  if(all) return `<section class="sec"><div class="card bt-card bt-all">${head}${bar}<p class="small">${tt("Obrigado por testar o Tank You. Seu aquário te agradece.")}</p></div></section>`;
  const row=x=>`<li><button type="button" class="bt-m${x.ok?" ok":""}${x===nx?" nx":""}" data-act="betago" data-m="${x.k}"${x.ok?` aria-label="${esc(x.t)}: ${tt("feito")}"`:""}>
      <span class="bt-ck" aria-hidden="true">${x.ok?"✓":""}</span><span class="bt-t">${esc(x.t)}</span>${x.ok?"":`<span class="bt-go" aria-hidden="true">›</span>`}</button></li>`;
  return `<section class="sec"><div class="card bt-card">${head}${bar}
    <ul class="bt-ms">${m.map(row).join("")}</ul>
    <span class="small muted">${tt("Cada missão se marca sozinha quando você faz.")}</span></div></section>`; }

/* ---------- minha opinião ---------- */
function btOpinion(){ const host=$("#askhost"); if(!host||host.innerHTML) return; S.btOp={nota:null,busy:false};
  if(window.tyUso) tyUso.view("beta_opiniao");
  host.innerHTML=`<div class="overlay ask-ov sheet-ov" data-bt="bg"><form class="modal narrow sheet bt-op" id="btopform" role="dialog" aria-modal="true" aria-label="${tt("Minha opinião sobre o Tank You")}">
    <div class="mhead"><h2>${tt("Minha opinião sobre o Tank You")}</h2></div><div class="mbody">
    <div class="field"><span class="lbl" id="bt-nl">${tt("De 0 a 10, o quanto você indicaria o Tank You para outro Aquarista?")}</span>
      <div class="bt-nota" role="radiogroup" aria-labelledby="bt-nl">${[0,1,2,3,4,5,6,7,8,9,10].map(i=>`<button type="button" role="radio" aria-checked="false" data-bt="n" data-n="${i}">${i}</button>`).join("")}</div>
      <div class="bt-nl small muted"><span>${tt("Não indicaria")}</span><span>${tt("Indicaria com certeza")}</span></div></div>
    <div class="field"><label for="bt-a">${tt("O que mais te ajudou?")}</label><textarea id="bt-a" name="a" rows="3" maxlength="${BT_MAX}"></textarea></div>
    <div class="field"><label for="bt-b">${tt("O que faltou ou atrapalhou?")}</label><textarea id="bt-b" name="b" rows="3" maxlength="${BT_MAX}"></textarea></div>
    <p class="small bt-err" hidden></p>
    <div class="toolbar"><button type="button" class="btn ghost" data-bt="no">${tt("Cancelar")}</button><button type="submit" class="btn primary" data-bt="send">${tt("Enviar minha opinião")}</button></div>
    </div></form></div>`;
  S.askOpen=true;
  const ov=host.querySelector('[data-bt="bg"]'), f=host.querySelector("#btopform"), err=host.querySelector(".bt-err");
  ov.addEventListener("click",e=>{ e.stopPropagation(); const a=e.target.closest("[data-bt]"); if(!a) return;
    if(a.dataset.bt==="bg"&&e.target!==a) return;
    if(a.dataset.bt==="bg"||a.dataset.bt==="no"){ if(!S.btOp.busy) askClose(); return; }
    if(a.dataset.bt==="n"){ S.btOp.nota=+a.dataset.n; ov.querySelectorAll('[data-bt="n"]').forEach(x=>{ const on=x===a; x.classList.toggle("on",on); x.setAttribute("aria-checked",on); }); err.hidden=true; } });
  f.addEventListener("submit",e=>{ e.preventDefault(); btSend(f,err); }); }
async function btSend(f,err){ const O=S.btOp; if(!O||O.busy) return;
  if(O.nota==null){ err.textContent=tt("Escolha uma nota de 0 a 10."); err.hidden=false; return; }
  const a=String(f.querySelector("#bt-a").value||"").trim().slice(0,BT_MAX), b=String(f.querySelector("#bt-b").value||"").trim().slice(0,BT_MAX);
  O.busy=true; const btn=f.querySelector('[data-bt="send"]'); btn.disabled=true;
  /* texto em português fixo: é lido só por quem cuida do app, em Reportes */
  const text=["Nota: "+O.nota+"/10",a?"Ajudou: "+a:"",b?"Faltou: "+b:""].filter(Boolean).join("\n");
  try{ const {error}=await S.sb.from("reports").insert({kind:"opiniao",text,screen:"beta",ctx:{nota:O.nota,v:APP_VERSION,lang:LANG}}); if(error) throw error;
    if(window.tyUso) tyUso.ev("beta_opiniao","nota_"+O.nota);
    await btSave({op:today()}); askClose(); S.btOp=null; toast(tt("Obrigado! Sua opinião chegou.")); render(); }
  catch(e2){ O.busy=false; btn.disabled=false; err.textContent=tt("Não deu para enviar agora: {e}",{e:(e2&&e2.message)||e2}); err.hidden=false; } }

Object.assign(A,{
  async betayes(){ if(window.tyUso) tyUso.ev("beta_aceitou"); try{ localStorage.removeItem("ty-beta-inv"); localStorage.setItem("ty-beta","1"); }catch(e){}
    await btSave({ok:today(),no:null}); render(); },
  async betano(){ if(window.tyUso) tyUso.ev("beta_recusou"); try{ localStorage.removeItem("ty-beta-inv"); localStorage.removeItem("ty-beta"); }catch(e){}
    await btSave({no:today(),ok:null}); render(); },
  betago(el){ const k=el.dataset.m, m=btMissions().find(x=>x.k===k); if(window.tyUso) tyUso.ev("beta_missao",k);
    if(k==="op") return btOpinion();
    if(m&&m.ok) return;
    if(k==="test") return A.newtest();
    if(k==="hab") return A.newcoral();
    if(k==="rem"){ location.hash="#lembretes"; return; }
    if(k==="wish"){ location.hash=libHref(); return; }
    location.hash="#aquarios"; },
  betaop(){ btOpinion(); },
  betamin(){ const min=!(btMeta().min||btMeta().hide); if(window.tyUso) tyUso.ev(min?"beta_recolheu":"beta_expandiu"); btSave({min:min?today():null,hide:null}); render(); },
  async betashow(){ await btSave({min:null,hide:null}); if(location.hash!=="#painel") location.hash="#painel"; else render(); }
});
window.tyBeta={consent:btConsent,card:btCard,missions:btMissions};
(function(){ const css=`.bt-wrap .bt-c{max-width:460px}.bt-c .small{text-align:center}.bt-in{margin:0}
.bt-list{margin:0;padding-left:20px;display:grid;gap:8px;font-size:14px;line-height:1.45}
.bt-card{display:grid;gap:10px}.bt-h{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.bt-h h3{margin:0;flex:1;min-width:0}.bt-n{font-weight:700;color:var(--accent)}
.bt-chev{width:22px;height:22px;flex:none;color:var(--muted);transition:transform .2s}.bt-chev svg{width:100%;height:100%}.bt-chev.up{transform:rotate(180deg)}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.bt-bar{height:6px;border-radius:3px;background:var(--band);overflow:hidden}.bt-bar i{display:block;height:100%;background:var(--accent);border-radius:3px;transition:width .3s}
.bt-ms{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.bt-m{width:100%;min-height:44px;display:flex;align-items:center;gap:10px;padding:8px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;border-radius:10px;cursor:pointer}
.bt-m:hover,.bt-m.nx{background:var(--band)}.bt-m.nx .bt-t{font-weight:700}
.bt-ck{width:22px;height:22px;flex:none;border-radius:50%;border:2px solid var(--muted);opacity:.55;display:grid;place-items:center;font-size:13px;font-weight:800;color:#fff;line-height:1}
.bt-m.ok .bt-ck{background:var(--ok);border-color:var(--ok);opacity:1}.bt-m.ok .bt-t{color:var(--muted)}
.bt-t{flex:1;min-width:0}.bt-go{color:var(--muted);font-size:20px;line-height:1}
.bt-f{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.bt-op .lbl{display:block;font-size:13px;font-weight:500;color:var(--muted);margin-bottom:6px}
.bt-nota{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:4px}
.bt-nota button{min-height:40px;padding:0;border:1px solid var(--ed-line,var(--line));background:var(--surface);color:var(--ink);border-radius:8px;font:inherit;font-weight:600;cursor:pointer}
.bt-nota button.on{background:var(--accent);border-color:var(--accent);color:#fff}
@media(max-width:374px){.bt-nota{grid-template-columns:repeat(6,minmax(0,1fr))}}
.bt-nl{display:flex;justify-content:space-between;gap:8px;margin-top:4px}.bt-err{color:var(--bad);margin:0}`;
  try{ const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); }catch(e){} })();
