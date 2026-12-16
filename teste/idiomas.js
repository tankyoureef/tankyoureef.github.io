#!/usr/bin/env node
/* v1.224: confere as traduções do app.
   Uso (na raiz do repositório):  node teste/idiomas.js            confere e sai com erro se faltar algo
                                  node teste/idiomas.js --pendentes  mostra também frases em português que ainda não passam por tt()
   Confere:
   1) toda frase usada em tt("…"), ttn(n,"…","…") e data-i18n / data-i18n-aria do index.html existe em i18n/en.js e i18n/es.js;
   2) as variáveis {assim} são as mesmas na frase e nas traduções;
   3) nenhuma tradução está vazia;
   4) os textos e nomes das espécies existem em i18n/especies-en.js e especies-es.js;
   5) avisa (sem erro) sobre traduções que sobraram e chamadas tt() sem frase escrita no código. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const opt = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
/* --arquivos js/a.js,js/b.js  confere só esses arquivos (e não avisa sobre traduções que sobraram)
   --tsv lista.tsv             soma traduções ainda fora dos dicionários (linhas: "frase em JSON"<TAB>inglês<TAB>espanhol)
   --listar                    com --pendentes, mostra cada frase pendente com a linha */
const ONLY = opt("--arquivos"), TSV = opt("--tsv"), LIST = process.argv.includes("--listar");
const FILES = ONLY ? ONLY.split(",") : ["uso.js", ...fs.readdirSync(path.join(ROOT, "js")).filter(f => f.endsWith(".js") && f !== "idioma.js").map(f => "js/" + f)];
const EXTRA = { en: {}, es: {} };
if (TSV) for (const line of fs.readFileSync(TSV, "utf8").split("\n")) { if (!line.trim() || line.startsWith("#")) continue;
  const c = line.split("\t"); let k; try { k = JSON.parse(c[0]); } catch (e) { console.log("✗ linha do tsv com chave inválida: " + line.slice(0, 80)); continue; }
  if (c.length !== 3) { console.log("✗ linha do tsv sem 3 colunas: " + line.slice(0, 80)); continue; } EXTRA.en[k] = c[1]; EXTRA.es[k] = c[2]; }
const LANGS = ["en", "es"];
const PEND = process.argv.includes("--pendentes");

/* lê um literal de string JS começando em s[i] (aspas simples, duplas ou crase sem ${}) */
function readStr(s, i) {
  const q = s[i]; let out = "", j = i + 1;
  while (j < s.length && s[j] !== q) {
    if (s[j] === "\\") { const c = s[j + 1]; out += c === "n" ? "\n" : c === "t" ? "\t" : c === "u" ? String.fromCharCode(parseInt(s.substr(j + 2, 4), 16)) : c; j += c === "u" ? 6 : 2; continue; }
    if (q === "`" && s[j] === "$" && s[j + 1] === "{") return { end: skipTpl(s, i), dyn: true };
    out += s[j]; j++;
  }
  return { str: out, end: j + 1 };
}
function skipTpl(s, i) { let j = i + 1, d = 0;
  while (j < s.length) { const c = s[j];
    if (c === "\\") { j += 2; continue; }
    if (d === 0 && c === "`") return j + 1;
    if (c === "$" && s[j + 1] === "{") { d++; j += 2; continue; }
    if (d > 0 && c === "}") { d--; j++; continue; }
    if (d > 0 && (c === '"' || c === "'")) { j = readStr(s, j).end; continue; }
    if (d > 0 && c === "`") { j = skipTpl(s, j); continue; }
    j++; }
  return j; }
/* separa os argumentos de uma chamada a partir de "(" e devolve, para cada um, as frases literais que aparecem nele */
function args(s, i) { const out = [[]]; let d = 0, j = i + 1, dyn = [false];
  while (j < s.length) { const c = s[j];
    if (c === '"' || c === "'" || c === "`") { const r = readStr(s, j); if (r.dyn) dyn[dyn.length - 1] = true; else out[out.length - 1].push(r.str); j = r.end; continue; }
    if (c === "(" || c === "[" || c === "{") d++;
    else if (c === ")" || c === "]" || c === "}") { if (d === 0) break; d--; }
    else if (c === "," && d === 0) { out.push([]); dyn.push(false); }
    j++; }
  return { list: out, dyn }; }
const lineOf = (s, i) => s.slice(0, i).split("\n").length;

const used = new Map(); /* frase -> [onde] */
const warn = [];
const add = (k, at) => { if (!used.has(k)) used.set(k, []); used.get(k).push(at); };
for (const f of FILES) {
  const s = fs.readFileSync(path.join(ROOT, f), "utf8");
  const re = /(?<![\w$.])(ttn|tt)\(/g; let m;
  while ((m = re.exec(s))) {
    if (/function\s+$/.test(s.slice(Math.max(0, m.index - 12), m.index))) continue; /* a própria definição */
    const a = args(s, m.index + m[0].length - 1), at = f + ":" + lineOf(s, m.index);
    const pick = m[1] === "tt" ? [0] : [1, 2];
    for (const k of pick) { const lits = a.list[k] || [];
      if (!lits.length || a.dyn[k]) { if (!/i18n:\s*din[aâ]mico/.test(s.slice(m.index, s.indexOf("\n", m.index)))) warn.push(`${at}  ${m[1]}() sem frase escrita no código (marque com /* i18n: dinâmico */ se for de propósito)`); continue; }
      lits.forEach(l => add(l, at)); } }
}
/* v1.228: mensagens em português que o servidor devolve e o app mostra com tt() (raise exception nos .sql e error: "..." nas funções) */
if (!ONLY) for (const d of ["supabase", "supabase/functions"]) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(f => d === "supabase" ? f.endsWith(".sql") : f.endsWith(".ts"))) {
  const s = fs.readFileSync(path.join(ROOT, d, f), "utf8"); const re = /raise exception '([^']+)'|error: "([^"]+)"/g; let m;
  while ((m = re.exec(s))) { const k = m[1] || m[2]; if (/[à-ú]|\b(na|sua|de|do|da|um|uma|com|sem)\b/.test(k)) add(k, d + "/" + f + ":" + lineOf(s, m.index)); } }
{ const s = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"); const re = /data-i18n(?:-aria)?="([^"]*)"/g; let m;
  while ((m = re.exec(s))) add(m[1], "index.html:" + lineOf(s, m.index)); }

const vars = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(x => x[1]).sort().join(",");
let errors = 0;
for (const L of LANGS) {
  const p = path.join(ROOT, "i18n", L + ".js"); const ctx = { window: {} };
  try { vm.runInNewContext(fs.readFileSync(p, "utf8"), ctx); } catch (e) { console.log(`✗ i18n/${L}.js não abre: ${e.message}`); errors++; continue; }
  const D = Object.assign({}, ctx.window.TY_I18N || {}, EXTRA[L]);
  const miss = [...used.keys()].filter(k => !Object.prototype.hasOwnProperty.call(D, k));
  const bad = [...used.keys()].filter(k => Object.prototype.hasOwnProperty.call(D, k) && vars(k) !== vars(D[k]));
  const empty = Object.keys(D).filter(k => !String(D[k]).trim());
  const extra = ONLY ? [] : Object.keys(D).filter(k => !used.has(k));
  miss.forEach(k => console.log(`✗ [${L}] falta tradução: ${JSON.stringify(k)}  (${used.get(k)[0]})`));
  bad.forEach(k => console.log(`✗ [${L}] variáveis diferentes: ${JSON.stringify(k)} → ${JSON.stringify(D[k])}`));
  empty.forEach(k => console.log(`✗ [${L}] tradução vazia: ${JSON.stringify(k)}`));
  extra.forEach(k => console.log(`· [${L}] tradução que não é mais usada: ${JSON.stringify(k)}`));
  errors += miss.length + bad.length + empty.length;
  console.log(`${miss.length + bad.length + empty.length ? "✗" : "✓"} ${L}: ${used.size - miss.length} de ${used.size} frases traduzidas`);
}
/* v1.227: dados das espécies (especies.js, pragas da Biblioteca, regiões do mapa e nomes populares de SPECIES).
   Textos: i18n/especies-<lang>.js → TY_SP (chave = texto em português). Nomes: TY_SPN (chave = nome científico normalizado). */
if (!ONLY) {
  const normTxt = x => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[-_/]/g, " ").toLowerCase();
  const key = x => normTxt(x).replace(/\s+/g, " ").trim();
  const T = new Set(), addT = v => { if (typeof v === "string" && /[a-zà-ú]{2}/i.test(v)) T.add(v); };
  const w = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "especies.js"), "utf8"), { window: w });
  for (const o of Object.values(w.SPINFO.data)) { if (!o) continue;
    ["tip", "tnote", "terr", "eaten", "role", "fn"].forEach(f => addT(o[f])); (o.risks || []).forEach(addT);
    if (o.pos) { addT(o.pos.note); (o.pos.needs || []).forEach(addT); } if (o.leg) addT(o.leg.t); }
  const bi = fs.readFileSync(path.join(ROOT, "js/biblioteca.js"), "utf8"), pa = bi.indexOf("const PRAGAS=["), pb = bi.indexOf("\n];", pa);
  vm.runInNewContext("(" + bi.slice(pa + 13, pb + 2) + ")", { tt: x => x }).forEach(p => ["n", "r", "f", "c"].forEach(f => addT(p[f])));
  const wo = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "origens.js"), "utf8"), { window: wo });
  Object.values(wo.SPORIG.R).forEach(r => { addT(r[0]); addT(r[4]); });
  const nu = fs.readFileSync(path.join(ROOT, "js/nucleo.js"), "utf8"), na = nu.indexOf("const SPECIES = {"), nb = nu.indexOf("\n};", na);
  const SP = vm.runInNewContext("(" + nu.slice(na + 16, nb + 2) + ")"), N = new Set();
  for (const g in SP) SP[g].forEach(x => { const m = /^(.*?) \((.*)\)$/.exec(x); if (m) N.add(key(m[1])); });
  for (const L of LANGS) {
    const ctx = { window: {} };
    try { vm.runInNewContext(fs.readFileSync(path.join(ROOT, "i18n", "especies-" + L + ".js"), "utf8"), ctx); } catch (e) { console.log(`✗ i18n/especies-${L}.js não abre: ${e.message}`); errors++; continue; }
    const D = ctx.window.TY_SP || {}, DN = ctx.window.TY_SPN || {};
    const miss = [...T].filter(k => !Object.prototype.hasOwnProperty.call(D, k) || !String(D[k]).trim());
    const missN = [...N].filter(k => !DN[k]);
    miss.forEach(k => console.log(`✗ [${L}] espécie sem tradução: ${JSON.stringify(k)}`));
    missN.forEach(k => console.log(`· [${L}] sem nome popular (aparece só o científico): ${k}`));
    errors += miss.length;
    console.log(`${miss.length ? "✗" : "✓"} ${L}: ${T.size - miss.length} de ${T.size} textos de espécies; ${N.size - missN.length} de ${N.size} nomes populares`);
  }
}
warn.forEach(w => console.log("· " + w));

if (PEND) { /* frases em português ainda fora de tt(): literais com letras e jeito de português */
  const PT = /[ãõçáéíóúâêôà]|\b(de|do|da|para|não|com|sem|uma?|os|as|no|na|ao|seu|sua|meus?|minhas?|toque|salvar|excluir|apagar|aquário)\b/i;
  let total = 0; const per = [];
  for (const f of FILES) {
    const s = fs.readFileSync(path.join(ROOT, f), "utf8"); let n = 0;
    /* tira comentários e as chamadas já traduzidas, depois olha o texto que sobra entre aspas e entre tags */
    const clean = s.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, " ")).replace(/(?<![\w$.:])\/\/[^\n]*/g, "");
    const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|>([^<>`${}]{3,})</g; let m;
    while ((m = re.exec(clean))) { const txt = (m[1] || m[2] || m[3] || "").trim();
      if (txt.length < 3 || !/[a-zà-ú]{2}/i.test(txt) || !PT.test(txt)) continue;
      const before = clean.slice(Math.max(0, m.index - 5), m.index);
      if (/(?<![\w$.])tt\($|ttn\($|,\s*$/.test(before) && /tt/.test(clean.slice(Math.max(0, m.index - 60), m.index))) continue;
      if (/^[\w.-]+$/.test(txt) && !/[ãõçáéíóúâêô]/.test(txt)) continue; /* nomes internos */
      n++; if (LIST) console.log(`  ${f}:${lineOf(clean, m.index)}  ${txt.slice(0, 90)}`); }
    per.push(`${f}: ~${n}`); total += n; }
  console.log(`\nFrases em português ainda fora de tt() (estimativa): ~${total}\n  ` + per.join("\n  "));
}
process.exit(errors ? 1 : 0);
