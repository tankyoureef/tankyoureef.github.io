"use strict";
/* v1.226: idiomas do app (português do Brasil, inglês dos EUA, espanhol da Espanha).
   Como funciona:
   - O português fica escrito no próprio código e serve de chave. Para mostrar um texto, use tt("Texto em português").
     Com variáveis: tt("Conta desde {d}",{d:data}). Com número: ttn(n,"{n} aquário","{n} aquários") devolve "3 aquários" já traduzido.
     O nome é tt (e não t) porque t já é usado como variável em muitos lugares do código.
   - As traduções ficam em i18n/en.js e i18n/es.js (TY_I18N = {"Texto em português":"Tradução"}). Só o arquivo do idioma ativo é baixado.
   - Texto fixo do index.html: data-i18n="Texto" (conteúdo) e data-i18n-aria="Texto" (aria-label), traduzidos ao abrir.
   - Escolha: 1) a que está salva na conta (user_metadata.lang), 2) a deste aparelho (localStorage ty-lang),
     3) o idioma do celular/navegador; se não for nenhum dos três idiomas, inglês.
   - Trocar de idioma salva nos dois lugares e reabre o app (os textos são montados ao carregar).
   - teste/idiomas.js confere se toda frase com tt() ou ttn() tem tradução em inglês e espanhol. Rode: node teste/idiomas.js */
const LANGS={
  pt:{loc:"pt-BR",nome:"Português (Brasil)",
    flag:'<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#009c3b"/><path d="M10 1.7 18.3 7 10 12.3 1.7 7z" fill="#ffdf00"/><circle cx="10" cy="7" r="3.4" fill="#002776"/><path d="M6.7 6.2c2.2-.4 4.6.1 6.6 1.5" stroke="#fff" stroke-width=".7" fill="none"/></svg>'},
  en:{loc:"en-US",nome:"English (US)",
    flag:'<svg viewBox="0 0 19 13" aria-hidden="true"><rect width="19" height="13" fill="#fff"/><path d="M0 0h19v1H0zM0 2h19v1H0zM0 4h19v1H0zM0 6h19v1H0zM0 8h19v1H0zM0 10h19v1H0zM0 12h19v1H0z" fill="#b22234"/><rect width="8" height="7" fill="#3c3b6e"/><g fill="#fff"><circle cx="1.3" cy="1.2" r=".45"/><circle cx="3.3" cy="1.2" r=".45"/><circle cx="5.3" cy="1.2" r=".45"/><circle cx="7.1" cy="1.2" r=".45"/><circle cx="2.3" cy="2.9" r=".45"/><circle cx="4.3" cy="2.9" r=".45"/><circle cx="6.2" cy="2.9" r=".45"/><circle cx="1.3" cy="4.6" r=".45"/><circle cx="3.3" cy="4.6" r=".45"/><circle cx="5.3" cy="4.6" r=".45"/><circle cx="7.1" cy="4.6" r=".45"/><circle cx="2.3" cy="6.1" r=".45"/><circle cx="4.3" cy="6.1" r=".45"/><circle cx="6.2" cy="6.1" r=".45"/></g></svg>'},
  es:{loc:"es-ES",nome:"Español (España)",
    flag:'<svg viewBox="0 0 21 14" aria-hidden="true"><rect width="21" height="14" fill="#aa151b"/><rect y="3.5" width="21" height="7" fill="#f1bf00"/></svg>'}};
const LANG_ORDER=["pt","en","es"];
const I18N_V={en:18,es:18}; /* ao mudar i18n/en.js ou i18n/es.js, aumente o número aqui e em sw.js */
const SP_I18N_V={en:1,es:1}; /* v1.227: i18n/especies-en.js e especies-es.js (textos e nomes das espécies); mesmo cuidado com sw.js */
function langDetect(){ const L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""]);
  for(const l of L){ const p=String(l||"").toLowerCase().slice(0,2); if(LANGS[p]) return p; } return "en"; }
const LANG=(()=>{ let l=null; try{ l=localStorage.getItem("ty-lang"); }catch(e){} return LANGS[l]?l:langDetect(); })();
const LOC=LANGS[LANG].loc;
document.documentElement.lang=LOC;
/* baixa o dicionário do idioma ativo antes dos outros arquivos do app (o português não precisa de dicionário) */
if(LANG!=="pt") document.write('<script src="../i18n/'+LANG+'.js?v='+I18N_V[LANG]+'"><\/script><script src="i18n/especies-'+LANG+'.js?v='+SP_I18N_V[LANG]+'"><\/script>');
function tt(s,v){ let r=s; if(LANG!=="pt"){ const D=window.TY_I18N; if(D&&Object.prototype.hasOwnProperty.call(D,s)) r=D[s]; }
  if(v) r=r.replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m); return r; }
/* v1.227: textos que vêm dos dados das espécies (especies.js, pragas, regiões do mapa). O código continua comparando o português;
   só o que aparece na tela passa por tsp(). Sem tradução, mostra o português. */
function tsp(s){ if(LANG==="pt"||!s||typeof s!=="string") return s; const D=window.TY_SP; return D&&Object.prototype.hasOwnProperty.call(D,s)?D[s]:s; }
/* nomes populares no idioma ativo: chave = nome científico normalizado (spKeyNorm); devolve null quando não há */
function tspName(key){ if(LANG==="pt") return null; const D=window.TY_SPN; return D&&Object.prototype.hasOwnProperty.call(D,key)?D[key]:null; }
function tNum(n,o){ return Number(n).toLocaleString(LOC,o); }
function ttn(n,one,many,v){ return tt(n===1?one:many,Object.assign({n:tNum(n)},v||{})); }
/* datas e nomes de dias/meses no formato do idioma (pt: 16/12/26, en: 12/16/26, es: 16/12/26) */
function tDate(iso,short,o){ if(!iso) return "—"; const d=new Date(String(iso).length<=10?iso+"T12:00:00":iso); if(isNaN(d)) return "—";
  return d.toLocaleDateString(LOC,o||(short?{day:"2-digit",month:"2-digit"}:{day:"2-digit",month:"2-digit",year:"2-digit"})); }
function tTime(d){ return new Date(d).toLocaleTimeString(LOC,{hour:"2-digit",minute:"2-digit"}); }
/* dia da semana (0=domingo) e mês (0=janeiro): forma "long", "short" ou "narrow" */
function tWd(i,f){ return new Date(2023,0,1+i,12).toLocaleDateString(LOC,{weekday:f||"short"}).replace(/\.$/,""); }
function tMon(i,f){ return new Date(2023,i,1,12).toLocaleDateString(LOC,{month:f||"short"}).replace(/\.$/,""); }
/* separador decimal do idioma ("," em pt e es, "." em en) */
const DEC=(1.5).toLocaleString(LOC).charAt(1);
/* ordem alfabética no idioma */
function tCmp(a,b){ return String(a).localeCompare(String(b),LOC,{sensitivity:"base"}); }
function langFlag(l){ return `<span class="flag">${(LANGS[l]||LANGS.en).flag}</span>`; }
/* se o dicionário chegar depois da primeira tela (navegador que atrasa o document.write), traduz o que já está na tela */
function i18nLate(){ i18nDom(); try{ if(typeof render==="function"&&typeof S!=="undefined"&&S.authReady) render(); }catch(e){} }
/* textos fixos do index.html */
function i18nDom(root){ if(LANG==="pt") return; (root||document).querySelectorAll("[data-i18n]").forEach(e=>{ e.textContent=tt(e.dataset.i18n); });
  (root||document).querySelectorAll("[data-i18n-aria]").forEach(e=>{ e.setAttribute("aria-label",tt(e.dataset.i18nAria)); }); }
/* troca de idioma: salva no aparelho e na conta e reabre o app.
   Sem login (tela de entrada) ou sem internet, a escolha fica pendente e vai para a conta no próximo login. */
function langSet(l,sb,logged){ if(!LANGS[l]) return Promise.resolve(false);
  try{ localStorage.setItem("ty-lang",l); localStorage.setItem("ty-lang-pend",l); }catch(e){}
  const save=logged&&sb&&navigator.onLine!==false?sb.auth.updateUser({data:{lang:l}}).then(r=>{ if(!(r&&r.error)) try{ localStorage.removeItem("ty-lang-pend"); }catch(e){} },()=>{}):Promise.resolve();
  return save.then(()=>{ if(l!==LANG) location.reload(); return true; }); }
/* ao entrar: a escolha salva na conta vale em todos os aparelhos; sem escolha salva, guarda a deste aparelho (servirá para os e-mails e avisos) */
function langSync(sb,session){ const u=session&&session.user; if(!sb||!u||session.offline||session.ro) return;
  const meta=u.user_metadata||{}; let pend=null; try{ pend=localStorage.getItem("ty-lang-pend"); }catch(e){}
  if(pend&&LANGS[pend]){ sb.auth.updateUser({data:{lang:pend}}).then(r=>{ if(!(r&&r.error)) try{ localStorage.removeItem("ty-lang-pend"); }catch(e){} },()=>{}); return; }
  if(LANGS[meta.lang]&&meta.lang!==LANG){ try{ localStorage.setItem("ty-lang",meta.lang); }catch(e){} location.reload(); return; }
  if(!LANGS[meta.lang]) sb.auth.updateUser({data:{lang:LANG}}).then(()=>{},()=>{}); }
