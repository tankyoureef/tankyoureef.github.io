#!/bin/sh
# Gera a cópia de teste (teste/index.html, teste/js/, teste/sw.js, teste/manifest.webmanifest) a partir da versão principal.
# Modo teste SOMENTE LEITURA: lê o Supabase real, mas teste/readonly.js bloqueia qualquer gravação.
# Uso: sh teste/gerar.sh   (na raiz do repositório). Não altera nenhum arquivo fora de teste/.
# v1.223: o código fica em js/ e o visual em css/app.css. A cópia de teste usa o css/ principal e uma cópia própria de js/ (com os ajustes abaixo).
set -e
cd "$(dirname "$0")/.."
URL=$(sed -n 's/^const SB_URL="\(.*\)";/\1/p' js/nucleo.js); KEY=$(sed -n 's/^const SB_KEY="\(.*\)";/\1/p' js/nucleo.js)
VER=$(sed -n 's/^const APP_VERSION="\(.*\)";/\1/p' js/nucleo.js)
sed -e 's#\(href\|src\)="icons/#\1="../icons/#g' \
    -e 's#src="supabase.js"></script>#src="../supabase.js"></script><script src="readonly.js"></script>#' \
    -e 's#src="especies.js#src="../especies.js#' \
    -e 's#href="css/app.css#href="../css/app.css#' -e 's#href="fonts/#href="../fonts/#' \
    -e 's#</head>#<link rel="stylesheet" href="visual-foco.css?v='"$(cksum < teste/visual-foco.css | cut -d" " -f1)"'">\n</head>#' index.html > teste/index.html
rm -rf teste/js; mkdir teste/js
for f in js/*.js; do
  sed -e "s#^const SB_URL=.*#const SB_URL=\"$URL\";#" \
      -e "s#^const SB_KEY=.*#const SB_KEY=\"$KEY\";#" \
      -e "s#^const APP_VERSION=\"[^\"]*\";#const APP_VERSION=\"$VER-teste\";#" \
      -e 's#SB_URL+"/functions/v1/fetch-image"#"about:blank\#bloqueado"#' \
      -e 's#new URL("vendor/pdfjs/"#new URL("../vendor/pdfjs/"#' \
      -e 's#src="i18n/#src="../i18n/#' -e 's#"fotos.js?v=#"../fotos.js?v=#' -e 's#"origens.js?v=#"../origens.js?v=#' "$f" > "teste/$f"
done
sed -e 's#"Tank You"#"Tank You (teste)"#' -e 's#"short_name": "Tank You (teste)"#"short_name": "TY teste"#' \
    -e 's#"src": "icons/#"src": "../icons/#g' manifest.webmanifest > teste/manifest.webmanifest
sed -e 's#^const CACHE = "[^"]*";#const CACHE = "tankyou-teste-'"$VER"'";#' \
    -e 's#"supabase.js"#"../supabase.js", "readonly.js"#' -e 's#"icons/#"../icons/#g' -e 's#"especies.js#"../especies.js#' -e 's#"fonts/#"../fonts/#g' \
    -e 's#"fotos.js#"../fotos.js#' -e 's#"origens.js#"../origens.js#' -e 's#"uso.js#"../uso.js#' -e 's#"i18n/#"../i18n/#g' -e 's#"css/app.css#"../css/app.css#' \
    -e 's#"manifest.webmanifest"#"manifest.webmanifest"#' \
    -e 's#ks.filter(k => k !== CACHE)#ks.filter(k => k.startsWith("tankyou-teste-") \&\& k !== CACHE)#' sw.js > teste/sw.js
grep -q "readonly.js" teste/index.html && grep -q "about:blank#bloqueado" teste/js/*.js && ! grep -q 'functions/v1/fetch-image"' teste/js/*.js && grep -q "$VER-teste" teste/js/nucleo.js || { echo "ERRO: ajuste do modo somente leitura não aplicado"; exit 1; }
echo "Cópia de teste gerada ($VER-teste)."
