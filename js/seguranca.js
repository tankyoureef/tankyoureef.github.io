"use strict";
/* v1.254 · Login e segurança. Parte carregada só quando usada (OD_FILES.seg em nucleo.js).
   - #email "Trocar meu e-mail": confere a senha atual e pede à Supabase a troca (modelo "Change email address").
     A troca só vale depois do link; enquanto isso a conta mostra o e-mail novo como pendente (user.new_email).
   - #senha "Alterar minha senha": senha nova duas vezes, código de 6 dígitos por e-mail (auth.reauthenticate, modelo "Reauthentication"),
     conferido no banco (função reauth_check, supabase/seguranca.sql) e enviado junto como nonce ao salvar.
   O link de recuperação (Esqueci minha senha) e o convite continuam na tela vNewPass, sem código: o próprio link já prova o e-mail. */
const SEG_WAIT=60; /* a Supabase só deixa pedir outro código ou link depois de 60 s */
const SEG_MAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function segUser(){ return (S.session&&S.session.user)||{}; }
function segOff(){ return !!S.off||navigator.onLine===false; }
function segBack(){ return `<div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a>`; }
function segErr(t){ return t?`<div class="ac-delnote small" role="alert">${esc(t)}</div>`:""; }
/* segundos que a Supabase pede para esperar ("... only request this after 42 seconds") */
function segSecs(e){ const m=String((e&&e.message)||"").match(/after (\d+) second/); return m?+m[1]:0; }
function segAuthMsg(e){ const s=segSecs(e); if(s) return tt("Espere {n} segundos antes de pedir de novo.",{n:s}); return authErr(e); }
/* dados frescos da conta (o e-mail pode ter sido confirmado em outro aparelho) */
async function segRefresh(){ if(segOff()||!S.sb) return; try{ const {data}=await S.sb.auth.getUser(); if(data&&data.user&&S.session&&!S.session.offline&&S.session.user&&S.session.user.id===data.user.id){ S.session.user=data.user; if(S.view==="email") render(); } }catch(_){} }
window.addEventListener("hashchange",()=>{ if(location.hash!=="#email") S.emChk=false; if(location.hash!=="#senha"&&S.pw&&!S.pw.busy) S.pw=null; });

/* ---------- Trocar meu e-mail ---------- */
function vEmail(){ const u=segUser(), cur=u.email||"", pend=u.new_email||"", E=S.em||(S.em={mail:"",pass:"",busy:false,err:"",other:false}), off=segOff();
  if(!S.emChk){ S.emChk=true; setTimeout(segRefresh,0); }
  const pendCard=pend&&!E.other?`<div class="card" role="status"><h3>${tt("Falta confirmar o e-mail novo")}</h3>
      <span class="small">${tt("Enviamos um link para {n}. Abra o link para concluir a troca. Se chegar um e-mail também em {a}, abra o link dele também.",{n:`<b>${esc(pend)}</b>`,a:`<b>${esc(cur)}</b>`})}</span>
      <span class="small muted">${tt("Até lá, você continua entrando com {a}. Confira também o spam.",{a:esc(cur)})}</span>
      ${segErr(E.err)}
      <div class="row"><button type="button" class="btn" data-act="emresend" ${E.busy||off?"disabled":""}>${E.busy?tt("Enviando…"):tt("Reenviar o link")}</button><button type="button" class="btn ghost" data-act="emother" ${E.busy?"disabled":""}>${tt("Usar outro e-mail")}</button></div>
    </div>`:"";
  const form=!pend||E.other?`<form class="card" id="emform" autocomplete="off" novalidate>
      <span class="small muted">${tt("Vamos mandar um link para o e-mail novo. A troca só vale depois que você abrir esse link.")}</span>
      <div class="field"><label for="em-new">${tt("E-mail novo")}</label><input id="em-new" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required value="${esc(E.mail)}" placeholder="${tt("nome@exemplo.com")}" ${E.busy?"disabled":""}></div>
      <div class="field"><label for="em-pass">${tt("Sua senha atual")}</label><input id="em-pass" name="password" type="password" autocomplete="current-password" required value="${esc(E.pass)}" ${E.busy?"disabled":""}></div>
      ${segErr(E.err)}
      ${off?`<span class="small muted">${tt("Precisa de internet")}</span>`:""}
      <button class="btn primary" type="submit" data-act="emsend" ${E.busy||off?"disabled":""}>${E.busy?tt("Enviando…"):tt("Enviar link de confirmação")}</button>
      ${pend?`<button type="button" class="btn ghost sm" data-act="emkeep">${tt("Voltar para o pedido anterior")}</button>`:""}
      <span class="small muted">${tt("Esqueceu a senha?")}</span>
      <button type="button" class="btn ghost sm" data-act="sendreset" ${off?"disabled":""}>${tt("Receber um link para criar uma senha nova")}</button>
    </form>`:"";
  return `<section class="sec acct">
    ${segBack()}<h2>${tt("Trocar meu e-mail")}</h2></div>
    <div class="card"><span class="small muted">${tt("E-mail atual")}</span><b class="ac-mail">${esc(cur)}</b></div>
    ${pendCard}${form}
  </section>`; }
document.addEventListener("input",e=>{ const E=S.em; if(!E) return; if(e.target.id==="em-new") E.mail=e.target.value; else if(e.target.id==="em-pass") E.pass=e.target.value; });
document.addEventListener("submit",e=>{ if(e.target.id==="emform") A.emsend(); else if(e.target.id==="pwform") A.pwcode(); else if(e.target.id==="pwcform") A.pwsave(); });

/* ---------- Alterar minha senha ---------- */
function vSenha(){ const P=S.pw||(S.pw={step:1,a:"",b:"",code:"",busy:false,err:"",wait:0}), off=segOff(), mail=esc(segUser().email||"");
  const head=`${segBack()}<h2>${tt("Alterar minha senha")}</h2></div>`;
  if(P.step===2){ const left=segLeft();
    return `<section class="sec acct">${head}
    <form class="card" id="pwcform" autocomplete="off" novalidate>
      <h3>${tt("Digite o código")}</h3>
      <span class="small">${tt("Enviamos um código de 6 dígitos para {e}. Confira também o spam. Ele vale por 1 hora.",{e:`<b>${mail}</b>`})}</span>
      <div class="field"><label for="pw-code">${tt("Código de 6 dígitos")}</label><input id="pw-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" spellcheck="false" placeholder="000000" value="${esc(P.code)}" style="letter-spacing:.3em;font-size:1.25em" ${P.busy?"disabled":""}></div>
      ${segErr(P.err)}
      ${off?`<span class="small muted">${tt("Precisa de internet")}</span>`:""}
      <button class="btn primary" type="submit" data-act="pwsave" ${P.busy||off?"disabled":""}>${P.busy?tt("Salvando…"):tt("Salvar nova senha")}</button>
      <div class="row"><button type="button" class="btn ghost sm" id="pw-resend" data-act="pwresend" ${left||P.busy||off?"disabled":""}>${left?tt("Reenviar código em {n} s",{n:left}):tt("Reenviar código")}</button><button type="button" class="btn ghost sm" data-act="pwback" ${P.busy?"disabled":""}>${tt("Mudar a senha digitada")}</button></div>
    </form></section>`; }
  return `<section class="sec acct">${head}
    <form class="card" id="pwform" autocomplete="off" novalidate>
      <span class="small muted">${tt("Para proteger a sua conta, enviamos um código de 6 dígitos para {e} antes de salvar a senha nova.",{e:`<b>${mail}</b>`})}</span>
      <div class="field"><label for="pw-a">${tt("Nova senha")}</label><input id="pw-a" name="password" type="password" minlength="8" autocomplete="new-password" required value="${esc(P.a)}" ${P.busy?"disabled":""}></div>
      <div class="field"><label for="pw-b">${tt("Repita a nova senha")}</label><input id="pw-b" name="password2" type="password" minlength="8" autocomplete="new-password" required value="${esc(P.b)}" ${P.busy?"disabled":""}></div>
      <span class="small muted">${tt("Use pelo menos 8 caracteres.")}</span>
      ${segErr(P.err)}
      ${off?`<span class="small muted">${tt("Precisa de internet")}</span>`:""}
      <button class="btn primary" type="submit" data-act="pwcode" ${P.busy||off?"disabled":""}>${P.busy?tt("Enviando…"):tt("Enviar código")}</button>
      <button type="button" class="btn ghost sm" data-act="sendreset" ${off?"disabled":""}>${tt("Prefiro receber um link por e-mail")}</button>
    </form></section>`; }
function segLeft(){ const P=S.pw; return P&&P.wait?Math.max(0,Math.ceil((P.wait-Date.now())/1000)):0; }
/* contagem do Reenviar sem redesenhar a tela (não fecha o teclado do celular) */
setInterval(()=>{ if(S.view!=="senha"||!S.pw||S.pw.step!==2) return; const b=document.getElementById("pw-resend"); if(!b) return; const l=segLeft();
  const t=l?tt("Reenviar código em {n} s",{n:l}):tt("Reenviar código"); if(b.textContent!==t) b.textContent=t; b.disabled=!!l||S.pw.busy||segOff(); },1000);
document.addEventListener("input",e=>{ const P=S.pw; if(!P) return; if(e.target.id==="pw-a") P.a=e.target.value; else if(e.target.id==="pw-b") P.b=e.target.value; else if(e.target.id==="pw-code") P.code=e.target.value; });
function segFocus(id){ setTimeout(()=>{ const i=document.getElementById(id); if(i) i.focus(); },30); }

Object.assign(A,{
  async emsend(){ const E=S.em; if(!E||E.busy) return; const cur=String(segUser().email||"").toLowerCase();
    E.mail=String(($("#em-new")||{}).value||E.mail).trim(); E.pass=($("#em-pass")||{}).value||E.pass; E.err="";
    const nw=E.mail.toLowerCase();
    if(!SEG_MAIL.test(nw)){ E.err=tt("Confira o e-mail novo."); render(); segFocus("em-new"); return; }
    if(nw===cur){ E.err=tt("Este já é o seu e-mail atual."); render(); segFocus("em-new"); return; }
    if(!E.pass){ E.err=tt("Digite a sua senha atual."); render(); segFocus("em-pass"); return; }
    if(segOff()){ E.err=tt("Sem conexão. Tente de novo com internet."); render(); return; }
    E.busy=true; render();
    try{
      const r1=await S.sb.auth.signInWithPassword({email:cur,password:E.pass});
      if(r1.error){ E.busy=false; E.pass=""; E.err=r1.error.status===400||/invalid/i.test(r1.error.message||"")?tt("Senha incorreta. Nada mudou."):segAuthMsg(r1.error); if(window.tyUso) tyUso.ev("troca_email_erro","senha"); render(); segFocus("em-pass"); return; }
      const r2=await S.sb.auth.updateUser({email:nw,data:{lang:LANG}},{emailRedirectTo:location.origin+location.pathname});
      if(r2.error){ const ex=r2.error.code==="email_exists"||/already been registered|already registered/i.test(r2.error.message||"");
        E.busy=false; E.err=ex?tt("Este e-mail já tem uma conta no Tank You. Use outro."):r2.error.code==="email_address_invalid"?tt("Confira o e-mail novo."):segAuthMsg(r2.error); if(window.tyUso) tyUso.ev("troca_email_erro",ex?"existe":"outro"); render(); return; }
      if(r2.data&&r2.data.user&&S.session) S.session.user=r2.data.user;
      if(S.session&&S.session.user&&!S.session.user.new_email) S.session.user.new_email=nw;
      if(window.tyUso) tyUso.ev("pediu_troca_email");
      S.em={mail:"",pass:"",busy:false,err:"",other:false}; render(); toast(tt("Link enviado para {e}",{e:nw}));
    }catch(_){ E.busy=false; E.err=tt("Sem conexão. Tente de novo com internet."); render(); } },
  async emresend(){ const E=S.em||(S.em={}), pend=segUser().new_email; if(!pend||E.busy) return; E.err=""; E.busy=true; render();
    try{ const {error}=await S.sb.auth.updateUser({email:pend,data:{lang:LANG}},{emailRedirectTo:location.origin+location.pathname});
      E.busy=false; if(error){ E.err=segAuthMsg(error); render(); return; }
      if(window.tyUso) tyUso.ev("reenviou_troca_email"); render(); toast(tt("Link reenviado para {e}",{e:pend})); }
    catch(_){ E.busy=false; E.err=tt("Sem conexão. Tente de novo com internet."); render(); } },
  emother(){ const E=S.em||(S.em={}); E.other=true; E.err=""; render(); segFocus("em-new"); },
  emkeep(){ const E=S.em||(S.em={}); E.other=false; E.err=""; render(); },
  async pwcode(){ const P=S.pw; if(!P||P.busy) return;
    P.a=($("#pw-a")||{}).value||P.a; P.b=($("#pw-b")||{}).value||P.b; P.err="";
    if(String(P.a).length<8){ P.err=tt("A senha precisa ter pelo menos 8 caracteres."); render(); segFocus("pw-a"); return; }
    if(P.a!==P.b){ P.err=tt("As senhas não conferem."); render(); segFocus("pw-b"); return; }
    if(segOff()){ P.err=tt("Sem conexão. Tente de novo com internet."); render(); return; }
    /* código pedido há pouco ainda vale: vai direto para digitar */
    if(P.sent&&!P.dead&&Date.now()-P.sent<55*60*1000){ P.step=2; P.err=""; render(); segFocus("pw-code"); return; }
    P.busy=true; render(); await segSend(P,false); },
  async pwresend(){ const P=S.pw; if(!P||P.busy||segLeft()) return; P.err=""; P.code=""; P.busy=true; render(); await segSend(P,true); },
  pwback(){ const P=S.pw; if(!P||P.busy) return; P.step=1; P.err=""; render(); segFocus("pw-a"); },
  async pwsave(){ const P=S.pw; if(!P||P.busy) return; P.code=String(($("#pw-code")||{}).value||P.code); const code=P.code.replace(/\D/g,""); P.err="";
    if(code.length<6){ P.err=tt("Digite os 6 dígitos do código."); render(); segFocus("pw-code"); return; }
    if(segOff()){ P.err=tt("Sem conexão. Tente de novo com internet."); render(); return; }
    P.busy=true; render();
    const again=tt("Este código venceu. Toque em Reenviar código para receber outro.");
    try{
      const {data:ck,error:e1}=await S.sb.rpc("reauth_check",{code});
      if(e1) throw e1;
      if(ck!=="ok"){ P.busy=false;
        P.err=ck==="wrong"?tt("Código incorreto. Confira o e-mail e tente de novo."):ck==="locked"?tt("Muitas tentativas com este código. Toque em Reenviar código para receber outro."):ck==="login"?tt("Sua sessão expirou. Entre de novo e tente outra vez."):again;
        if(ck==="locked"||ck==="expired"||ck==="used"||ck==="none"){ P.wait=0; P.dead=true; }
        if(window.tyUso) tyUso.ev("codigo_senha_erro",ck); render(); segFocus("pw-code"); return; }
      const {error:e2}=await S.sb.auth.updateUser({password:P.a,nonce:code});
      if(e2){ P.busy=false; const c=e2.code||"";
        if(c==="same_password"||/different from the old/i.test(e2.message||"")){ P.step=1; P.err=tt("A senha nova precisa ser diferente da atual."); }
        else if(c==="weak_password"){ P.step=1; P.err=tt("Senha fraca. Use pelo menos 8 caracteres, com letras e números."); }
        else if(c==="reauthentication_not_valid"||/nonce/i.test(e2.message||"")){ P.err=again; P.wait=0; P.dead=true; }
        else P.err=segAuthMsg(e2);
        if(window.tyUso) tyUso.ev("codigo_senha_erro",c||"salvar"); render(); return; }
      try{ await S.sb.rpc("reauth_check",{code,done:true}); }catch(_){}
      if(window.tyUso) tyUso.ev("trocou_senha","codigo");
      S.pw=null; toast(tt("Senha alterada")); location.hash="#conta";
    }catch(_){ P.busy=false; P.err=tt("Sem conexão. Tente de novo com internet."); render(); } }
});
async function segSend(P,re){
  try{ const {error}=await S.sb.auth.reauthenticate(); P.busy=false;
    if(error){ const s=segSecs(error); if(s){ P.wait=Date.now()+s*1000; if(P.sent){ P.step=2; render(); return; } } P.err=segAuthMsg(error); render(); return; }
    P.sent=Date.now(); P.dead=false; P.wait=Date.now()+SEG_WAIT*1000; P.step=2; P.code="";
    if(window.tyUso) tyUso.ev(re?"reenviou_codigo_senha":"pediu_codigo_senha");
    render(); segFocus("pw-code"); if(re) toast(tt("Código reenviado")); }
  catch(_){ P.busy=false; P.err=tt("Sem conexão. Tente de novo com internet."); render(); } }
