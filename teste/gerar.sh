#!/bin/sh
# Gera a cópia de teste (teste/index.html, teste/sw.js, teste/manifest.webmanifest) a partir da versão principal.
# Modo teste SOMENTE LEITURA: lê o Supabase real, mas teste/readonly.js bloqueia qualquer gravação.
# Uso: sh teste/gerar.sh   (na raiz do repositório). Não altera nenhum arquivo fora de teste/.
set -e
cd "$(dirname "$0")/.."
URL=$(sed -n 's/^const SB_URL="\(.*\)";/\1/p' index.html); KEY=$(sed -n 's/^const SB_KEY="\(.*\)";/\1/p' index.html)
VER=$(sed -n 's/^const APP_VERSION="\(.*\)";/\1/p' index.html)
sed -e "s#^const SB_URL=.*#const SB_URL=\"$URL\";#" \
    -e "s#^const SB_KEY=.*#const SB_KEY=\"$KEY\";#" \
    -e "s#^const APP_VERSION=\"[^\"]*\";#const APP_VERSION=\"$VER-teste\";#" \
    -e 's#href="manifest.webmanifest"#href="manifest.webmanifest"#' \
    -e 's#\(href\|src\)="icons/#\1="../icons/#g' \
    -e 's#src="supabase.js"></script>#src="../supabase.js"></script><script src="readonly.js"></script>#' \
    -e 's#SB_URL+"/functions/v1/fetch-image"#"about:blank\#bloqueado"#' \
    -e 's#src="especies.js#src="../especies.js#' \
    -e 's#url(fonts/#url(../fonts/#g' -e 's#href="fonts/#href="../fonts/#' \
    -e 's#new URL("vendor/pdfjs/"#new URL("../vendor/pdfjs/"#' \
    -e 's#</head>#<link rel="stylesheet" href="visual-foco.css?v='"$(cksum < teste/visual-foco.css | cut -d" " -f1)"'">\n</head>#' index.html > teste/index.html
sed -e 's#"Tank You"#"Tank You (teste)"#' -e 's#"short_name": "Tank You (teste)"#"short_name": "TY teste"#' \
    -e 's#"src": "icons/#"src": "../icons/#g' manifest.webmanifest > teste/manifest.webmanifest
sed -e 's#^const CACHE = "[^"]*";#const CACHE = "tankyou-teste-'"$VER"'";#' \
    -e 's#"supabase.js"#"../supabase.js", "readonly.js"#' -e 's#"icons/#"../icons/#g' -e 's#"especies.js#"../especies.js#' -e 's#"fonts/#"../fonts/#g' \
    -e 's#"manifest.webmanifest"#"manifest.webmanifest"#' \
    -e 's#ks.filter(k => k !== CACHE)#ks.filter(k => k.startsWith("tankyou-teste-") \&\& k !== CACHE)#' sw.js > teste/sw.js
grep -q "readonly.js" teste/index.html && grep -q "about:blank#bloqueado" teste/index.html || { echo "ERRO: ajuste do modo somente leitura não aplicado"; exit 1; }
echo "Cópia de teste gerada ($VER-teste)."
