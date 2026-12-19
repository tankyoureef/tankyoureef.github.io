/* Tank You (teste): cliente Supabase SOMENTE LEITURA.
   Lê os dados e as fotos reais com o seu login, mas nenhuma gravação sai do navegador:
   upsert, insert, update, delete, upload e remove de fotos, funções e mudanças de conta são simulados e nunca chegam à rede.
   As alterações aparecem na tela até recarregar e depois somem. */
(function(){
  const real=window.supabase; if(!real||!real.createClient) return;
  let avisado=false;
  function aviso(){ if(avisado) return; avisado=true; const f=()=>{ const t=document.getElementById("toast"); const m="Modo teste: nada é gravado"; if(typeof window.toast==="function") try{ window.toast(m); }catch(e){} else if(t){ t.textContent=m; } }; setTimeout(f,60); }
  const ok=()=>{ aviso(); const r={data:null,error:null}; const p={eq:()=>p,in:()=>p,select:()=>p,single:()=>p,maybeSingle:()=>p,then:(a,b)=>Promise.resolve(r).then(a,b)}; return p; };
  window.supabase={ createClient(url,key,opts){
    const sb=real.createClient(url,key,opts);
    return {
      auth:{
        getSession:()=>sb.auth.getSession(),
        onAuthStateChange:(cb)=>sb.auth.onAuthStateChange(cb),
        signInWithPassword:(a)=>sb.auth.signInWithPassword(a),
        signOut:async()=>{ aviso(); return {error:null}; },
        signUp:async()=>({error:null}), updateUser:async()=>{ aviso(); return {error:null}; }, resetPasswordForEmail:async()=>({error:null})
      },
      from:(t)=>{ const b=sb.from(t); return { select:(...a)=>b.select(...a), insert:ok, upsert:ok, update:ok, delete:ok }; },
      storage:{ from:(bk)=>{ const s=sb.storage.from(bk); return {
        getPublicUrl:(p)=>s.getPublicUrl(p),
        createSignedUrls:(ps,ex)=>s.createSignedUrls(ps,ex), createSignedUrl:(p,ex)=>s.createSignedUrl(p,ex), download:(p)=>s.download(p), /* v1.255: fotos privadas (só leitura) */
        upload:async()=>{ aviso(); return {data:null,error:{message:"Modo teste: fotos não são enviadas."}}; },
        remove:async()=>{ aviso(); return {data:[],error:null}; } }; } },
      functions:{ invoke:async()=>({data:null,error:{message:"Indisponível no modo teste."}}) }
    };
  }};
})();
