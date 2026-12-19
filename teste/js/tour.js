"use strict";

/* ---------- tour "Conhecer o app" (v1.213) ----------
   Fundo escurecido com um recorte em volta de cada parte do app e uma caixa de texto. Passo que não aparece na tela é pulado.
   Conta na medição como tour_app (passo visto, concluiu ou parou). */
const TOUR=[
  {k:"painel",sel:'#nav a[data-v="painel"]',t:tt("Painel"),p:tt("O resumo do seu aquário: o que pede atenção, seus habitantes e a Wishlist.")},
  {k:"parametros",sel:'#nav a[data-v="parametros"]',t:tt("Parâmetros"),p:tt("Aqui você registra os testes da água e acompanha a evolução de cada parâmetro.")},
  {k:"habitantes",sel:'#nav a[data-v="habitantes"]',t:tt("Habitantes"),p:tt("Aqui você cadastra os corais, peixes e invertebrados do seu aquário.")},
  {k:"wishlist",sel:'#nav a[data-v="wishlist"]',t:tt("Wishlist"),p:tt("Os animais que você quer ter. Guarde pela Biblioteca, tocando no coração.")},
  {k:"menu",sel:"#menubtn",t:tt("Menu"),p:tt("Seus aquários, lembretes, compartilhamentos, backup e preferências ficam aqui.")},
  {k:"aquario",sel:"#tankpick .tpbtn",t:tt("Trocar de aquário"),p:tt("Toque aqui para trocar de aquário ou criar um novo.")}];
function tourEl(s){ const el=document.querySelector(s.sel); if(!el||el.closest("[hidden]")) return null; const r=el.getBoundingClientRect(); return r.width&&r.height?el:null; }
/* v1.253: no primeiro acesso do beta o tour é obrigatório (pedido do Álvaro, 18/12): sem Pular e sem Esc; ao concluir avisa tyTourDone */
function tourStart(o){ if(S.tour) return; const steps=TOUR.filter(s=>tourEl(s)); if(!steps.length) return;
  S.tour={steps,i:0,must:!!(o&&o.must)}; onbEv("inicio","tour_app");
  const host=document.createElement("div"); host.id="tour"; host.className="tour"; host.innerHTML=`<div class="tour-bg"></div><div class="tour-hole" aria-hidden="true"></div><div class="tour-box" role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-p"></div>`;
  document.body.appendChild(host); document.documentElement.classList.add("touring"); tourShow(); }
function tourShow(){ const T=S.tour, host=document.getElementById("tour"); if(!T||!host) return; const s=T.steps[T.i], el=tourEl(s);
  if(!el){ T.steps.splice(T.i,1); if(T.i>=T.steps.length) return tourEnd(true); return tourShow(); }
  if(T.seen!==T.i){ T.seen=T.i; onbEv(s.k,"tour_app"); }
  const last=T.i===T.steps.length-1, box=host.querySelector(".tour-box");
  box.innerHTML=`<span class="small muted">${tt("{i} de {n}",{i:T.i+1,n:T.steps.length})}</span><h2 id="tour-t">${esc(s.t)}</h2><p id="tour-p">${esc(s.p)}</p>
    <div class="tour-act">${T.must?"":`<button type="button" class="btn ghost" data-act="tourskip">${last?tt("Fechar"):tt("Pular")}</button>`}<button type="button" class="btn primary" data-act="tournext">${last?tt("Entendi"):tt("Próximo")}</button></div>`;
  tourPlace(); const b=box.querySelector('[data-act="tournext"]'); if(b) b.focus({preventScroll:true}); }
function tourPlace(){ const T=S.tour, host=document.getElementById("tour"); if(!T||!host) return; const el=tourEl(T.steps[T.i]); if(!el) return;
  const r=el.getBoundingClientRect(), pad=6, hole=host.querySelector(".tour-hole"), box=host.querySelector(".tour-box");
  Object.assign(hole.style,{left:(r.left-pad)+"px",top:(r.top-pad)+"px",width:(r.width+pad*2)+"px",height:(r.height+pad*2)+"px"});
  const vw=window.innerWidth, vh=window.innerHeight, bw=Math.min(340,vw-24); box.style.width=bw+"px";
  const bh=box.offsetHeight, below=r.bottom+pad+12, above=r.top-pad-12-bh;
  const top=below+bh<=vh-12||above<12?Math.min(below,vh-bh-12):above;
  const left=Math.max(12,Math.min(r.left+r.width/2-bw/2,vw-bw-12));
  box.style.top=Math.max(12,top)+"px"; box.style.left=left+"px"; }
function tourEnd(done){ const T=S.tour; if(!T) return; S.tour=null;
  onbEv(done?"concluiu":"parou_"+((T.steps[T.i]||{}).k||"fim"),"tour_app");
  const host=document.getElementById("tour"); if(host) host.remove(); document.documentElement.classList.remove("touring");
  if(T.must&&done&&window.tyTourDone) window.tyTourDone(); }
Object.assign(A,{
  tournext(){ const T=S.tour; if(!T) return; if(T.i>=T.steps.length-1) return tourEnd(true); T.i++; tourShow(); },
  tourskip(){ const T=S.tour; if(!T||T.must) return; tourEnd(T.i>=T.steps.length-1); },
});
window.addEventListener("resize",()=>{ if(S.tour) tourPlace(); });
document.addEventListener("keydown",e=>{ if(!S.tour) return; if(e.key==="Escape"){ e.stopPropagation(); if(!S.tour.must) tourEnd(false); } else if(e.key==="ArrowRight") A.tournext(); },true);
