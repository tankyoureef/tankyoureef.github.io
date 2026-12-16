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
