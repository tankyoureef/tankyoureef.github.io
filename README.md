# Tank You

Controle de aquário marinho (display, nano ou mudário): parâmetros da água com faixas-alvo, habitantes (corais, peixes, invertebrados, anêmonas, macroalgas) com fotos 1:1 em luz azul e branca, mudas, contagem de pólipos e vitrine.

- Página estática no GitHub Pages; dados e fotos no Supabase (plano gratuito).
- Só a conta dona lê e edita os dados (regras de acesso no banco). A chave no código é a chave pública do Supabase.
- Instalável na tela inicial do celular (PWA).
- `.github/workflows/keepalive.yml` consulta o banco a cada 3 dias para o projeto gratuito não pausar.

## Fotos e backup (desde v1.160)
- Foto removida de um habitante ou aquário vai para a **Lixeira de fotos** (Conta → Lixeira de fotos) e pode ser restaurada por 30 dias. O arquivo não é apagado na hora; a tabela `photo_trash` guarda de onde ele saiu.
- Todo domingo às 03:00 (Brasília) a Edge Function `weekly-backup` salva o banco em `backups/db/AAAA-MM-DD.json` (últimas 12 semanas), copia toda foto nova para `backups/photos/` (essa cópia nunca é apagada) e só então tira do bucket `photos` o que está na lixeira há mais de 30 dias.
- Código: `supabase/weekly-backup.ts`; SQL: `supabase/photo_trash_backup.sql`. Nenhum segredo no repositório.

## Modo offline (desde v1.164)
- Com internet, o app guarda no aparelho (IndexedDB `tankyou-off:<pasta>`) uma cópia dos aquários, habitantes, testes e das fotos em uso, reduzidas a 640 px. A cópia é atualizada ao abrir o app e depois de cada Salvar. Fotos da lixeira não entram.
- Sem internet, o app abre essa cópia só para leitura, com o aviso "Sem conexão · dados de … · só leitura". Botões de editar ficam escondidos e gravações são recusadas. Quando a internet volta, os dados do banco substituem a cópia sozinhos.
- A cópia é apagada ao sair da conta ou se outra conta entrar no mesmo aparelho. O link de visitante (`?s=`) não grava cópia.
- O `sw.js` busca o `index.html` na rede primeiro e usa a cópia guardada se a rede falhar ou demorar mais de 4 s.
- Nada mudou no banco. Edição offline (fila de gravações) ainda não existe.

## Arquivos do app (desde v1.223)
- `index.html` só tem a estrutura da página. O visual está em `css/app.css` e o código em `js/`.
- Entram ao abrir, nesta ordem: `js/nucleo.js` (configuração, ajudantes, salvar, ações dos botões), `js/painel.js` (Painel, Parâmetros, Lembretes, alvos, primeiro uso), `js/habitantes.js` (Habitantes, Wishlist, filtros, fichas), `js/conta.js` (Conta, aquários, compartilhar, convites, sino, menu) e `js/inicio.js` (rotas, dados do Supabase, início).
- Entram só quando usados: `js/biblioteca.js` (com `fotos.js`), `js/icp.js` (leitura do laudo ICP) e `js/tour.js`. O carregador fica no fim de `js/nucleo.js` (`odNeed`).
- O `sw.js` guarda todos os arquivos para o app abrir sem internet.
- Ao mudar um arquivo, aumente o `?v=` dele em todos os lugares onde aparece (`index.html`, `OD_FILES` em `js/nucleo.js` e `sw.js`).
- Funções usadas ao carregar um arquivo precisam estar num arquivo carregado antes dele.

## Idiomas (desde v1.226)

O app fala português do Brasil, inglês dos EUA e espanhol da Espanha. O texto em português escrito no código é a própria chave: `tt("Meus aquários")`, `ttn(n,"{n} aquário","{n} aquários")`, `tNum(n)`. Os dicionários `i18n/en.js` e `i18n/es.js` trazem só as traduções, e o app baixa apenas o do idioma ativo (português não precisa de dicionário). Textos fixos do `index.html` usam `data-i18n` e `data-i18n-aria`.

Ordem da escolha: idioma salvo na conta (user_metadata.lang) → escolha do aparelho (localStorage `ty-lang`) → idioma do celular → inglês. Trocar em Conta → Idioma recarrega o app.

Ao criar ou mudar um texto, rode `node teste/idiomas.js`: ele aponta frase sem tradução, `{variável}` diferente e tradução vazia. `node teste/idiomas.js --pendentes` estima quantas frases ainda estão fora do `tt()`. Ao mudar um dicionário, suba `I18N_V` em `js/idioma.js` e o `?v=` dele no `sw.js`.

Dados das espécies (desde v1.227): `i18n/especies-en.js` e `especies-es.js` trazem `TY_SP` (texto em português de especies.js, pragas e regiões → tradução) e `TY_SPN` (nome científico normalizado → nomes populares, o primeiro é o principal). Nas telas, `tsp(texto)` traduz o dado e `tspName(chave)` dá os nomes; a lógica continua comparando o português. Ao mudar esses arquivos, suba `SP_I18N_V` em `js/idioma.js` e o `?v=` no `sw.js`. Moeda: `$` nos três idiomas.

E-mails e avisos (desde v1.228): os modelos da Supabase ficam em `supabase/emails/` (gerados por `gerar.py`, com as três versões em cada modelo; ver `LEIA-ME.txt`). A Supabase escolhe a versão pelo `lang` salvo na conta; o convite usa `lang_convite`, o idioma de quem convidou. Sem idioma, sai em português. Os avisos de lembrete (`send-reminders`) usam o `lang` de quem recebe. No português o tratamento é "Aquarista"; em inglês "Reefer" e em espanhol "Acuarista", sempre com maiúscula.

## Tendências em frase (desde v1.246)
A tela de Parâmetros tem um período global (7, 30, 90 dias ou personalizado, guardado em `ty-tper`) que vale para o gráfico e para o texto. `tAnalyze(p, pontos, período)` em `js/painel.js` separa seis dimensões: direção (reta pelos pontos, não só primeiro e último), adequação ao alvo, aproximação ou afastamento do alvo, estabilidade (oscilação pelos resíduos), recência e confiabilidade (1 ou 2 testes, ou testes colados, são variação, não tendência). A tolerância usa a precisão do teste (`T_PREC`) e a largura do alvo. Alertas vêm antes da tendência: sem teste no período, detecção nova de amônia ou nitrito, resultado acima do que o teste mede e mudança brusca no último teste. A frase principal tem uma linha; valores, número de testes e período ficam na linha secundária. `window.tyTrend` expõe o resultado para o futuro indicador de estabilidade. Textos em `i18n/en.js` e `i18n/es.js`.
