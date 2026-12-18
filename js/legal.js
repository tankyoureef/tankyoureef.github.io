"use strict";
/* v1.231: Política de privacidade, Termos de uso e Excluir minha conta. Parte carregada só quando usada (OD_FILES.legal em nucleo.js).
   Telas: #politica e #termos (abrem também sem login, pela tela de entrar) e #excluir (Conta → Excluir minha conta).
   Os textos legais ficam aqui em pt, en e es (não passam pela função de tradução: cada idioma tem o texto inteiro). Mini-formato de cada linha:
   "## " título de seção, "- " item de lista, resto parágrafo. {RESP}, {MAIL} e {DATA} são trocados na hora de mostrar.
   A exclusão chama a função delete-account (supabase/functions/delete-account.ts), que confere a senha de novo e apaga tudo na hora. */
const LG_RESP="Álvaro de Souza"; /* nome completo do responsável pelo app: preencher antes de publicar */
const LG_MAIL="tankyoureefapp@gmail.com";
const LG_DATA={pt:"18 de dezembro de 2026",en:"December 18, 2026",es:"18 de diciembre de 2026"};
const LG_WORD={pt:"EXCLUIR",en:"DELETE",es:"ELIMINAR"};
const LG_TXT={
pt:{
nota:"Texto em revisão: ele descreve o app como funciona hoje e ainda pode mudar depois de uma revisão jurídica.",
upd:"Última atualização: {DATA}",
politica:`Esta política explica quais dados o Tank You guarda, para que usa, com quem compartilha e como você pode ver, levar ou apagar esses dados. Ela foi escrita com base na Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).
## 1. Quem cuida dos seus dados
O Tank You é mantido por {RESP}, que é o controlador dos dados nos termos da LGPD.
Contato para qualquer assunto de privacidade, que também é o canal do encarregado: {MAIL}.
## 2. Quais dados o app guarda
- Sua conta: e-mail, senha (guardada pelo serviço de login apenas em forma cifrada; ninguém consegue lê-la), idioma escolhido, data de criação da conta e do último acesso.
- Registros técnicos de acesso, como endereço IP, data e hora, mantidos pelo serviço de hospedagem para segurança.
- Aquários: nome, tipo, litragem, faixas-alvo de parâmetros e foto.
- Testes de água: valores, datas e laudos de ICP que você importar. O PDF é lido no seu aparelho; o app guarda só os valores que você escolher.
- Habitantes e Wishlist: nome, espécie, origem, datas, valores pagos ou previstos, mudas, notas e fotos.
- Lembretes: título, frequência, horário, até quando repetem e se estão pausados.
- Links de compartilhamento: quais páginas o link mostra e até quando vale.
- Convidados: o nome e o e-mail de quem você convida para cuidar junto e quais aquários essa pessoa pode editar.
- Histórico de alterações: o que mudou, quando, por quem e uma cópia de cada item apagado, para que ele possa ser recuperado.
- Reportes: o que você escreve ao reportar um problema, a tela em que estava, a versão do app, o tipo de aparelho e o print, se você enviar um.
- Fotos: as fotos que você envia ou baixa de um link ficam guardadas em tamanho reduzido, com uma miniatura. Quando você cola o link de uma foto, o servidor do Tank You acessa aquele endereço para baixar a imagem; o site de origem recebe a visita do servidor, não do seu aparelho. Hoje, quem tiver o endereço exato de um arquivo de foto consegue abri-lo, mesmo sem login. Esses endereços só aparecem dentro da sua conta e nos links que você compartilhar.
- Avisos no celular: se você ativar, o app guarda o endereço de entrega que o navegador cria para isso (da Apple, do Google ou da Mozilla, conforme o aparelho), as chaves que cifram o aviso e o tipo de aparelho.
- No seu aparelho: preferências como tema, idioma e último aquário aberto, e uma cópia dos seus dados e das fotos reduzidas para consulta sem internet. Essa cópia é apagada quando você sai da conta. O app não usa cookies de publicidade nem de rastreamento.
- Estatísticas de uso: o app conta quais telas e botões são usados, junto com o tipo de aparelho, o sistema, o navegador e a versão do app. Cada aparelho é identificado só por um código aleatório, sem ligação com a sua conta. Seu nome, seu e-mail e nada do que você cadastra são enviados. Você pode desligar em Conta → Privacidade → Estatísticas de uso.
## 3. Para que usamos os dados
- Fazer o app funcionar: guardar e mostrar seus aquários, testes, habitantes, fotos e lembretes em qualquer aparelho em que você entrar.
- Enviar os avisos de lembrete e os e-mails de conta e de convite.
- Fazer backup e permitir recuperar fotos e itens apagados.
- Manter a segurança da conta, investigar problemas e entender quais partes do app são usadas, para melhorá-lo.
- Responder quando você entrar em contato ou reportar um problema.
O Tank You não vende seus dados, não usa seus dados para publicidade e não monta perfil seu para terceiros.
## 4. Bases legais (art. 7º da LGPD)
- Execução do contrato: conta, cadastro, fotos, backup, lembretes, convidados e compartilhamento, que são o próprio serviço que você pediu.
- Consentimento: avisos no celular, que só funcionam depois que você permite no aparelho. Você pode desligar a qualquer momento.
- Legítimo interesse: segurança, prevenção de abuso, reportes e estatísticas de uso para melhorar o app.
- Cumprimento de obrigação legal: guarda de registros de acesso quando a lei exigir.
## 5. Com quem os dados são compartilhados
- Supabase: banco de dados, login, armazenamento de fotos, backups, funções do servidor e envio de e-mails. Servidores nos Estados Unidos.
- GitHub Pages: hospeda o app. Ao abrir o app, o GitHub recebe dados técnicos da conexão, como o endereço IP.
- Serviços de aviso da Apple, do Google ou da Mozilla, só se você ativar os avisos, para entregar a notificação.
- Pessoas que você convidou: veem e editam os aquários que você liberou para elas, até você remover o acesso.
- Links de compartilhamento: quem tiver um link que você criou vê as páginas que você escolheu, sem valores pagos ou previstos, até você apagar o link ou ele vencer.
- Sites externos: se você tocar num link para outro site (por exemplo FishBase, Wikipedia ou a página de uma foto), você sai do app e passa a valer a política daquele site.
- Autoridades: só quando houver ordem judicial ou obrigação legal.
## 6. Transferência para outros países
Como o Supabase e o GitHub guardam e processam dados nos Estados Unidos, há transferência internacional de dados (art. 33 da LGPD). Esses serviços oferecem cláusulas contratuais de proteção de dados aos seus clientes.
## 7. Por quanto tempo os dados ficam guardados
- Conta, tudo o que você cadastrou e o histórico de alterações: enquanto a conta existir.
- Fotos na lixeira: 30 dias, depois saem do armazenamento principal.
- Backup semanal do banco: 12 semanas.
- Cópia das fotos no backup: enquanto a conta existir.
- Endereço de avisos no celular: até você desligar os avisos ou o aparelho deixar de aceitá-los.
- Links de compartilhamento: até você apagar ou o link vencer.
- Estatísticas de uso: não ficam ligadas à conta e não são apagadas com ela.
- Registros técnicos de acesso: pelo prazo do serviço de hospedagem e da lei.
## 8. Excluir a conta
Você pode excluir a conta em Conta → Excluir minha conta. O app pede a sua senha e uma confirmação e então apaga, na hora, aquários, testes, habitantes, Wishlist, lembretes, links, convites, histórico, reportes, fotos, avisos cadastrados e as suas linhas e fotos nas cópias de backup. O login é apagado por último. Não dá para desfazer.
Se você era convidado no aquário de outra pessoa, o que você cadastrou lá continua com o dono do aquário. As estatísticas de uso não são apagadas porque não estão ligadas à conta.
Antes de excluir, você pode baixar uma cópia dos seus dados em Conta → Backup → Exportar backup.
## 9. Seus direitos (art. 18 da LGPD)
- Confirmar se tratamos seus dados e ter acesso a eles.
- Corrigir dados incompletos ou errados (a maior parte você corrige no próprio app).
- Levar seus dados para outro serviço (Exportar backup, em formato JSON).
- Pedir a eliminação dos dados (Excluir minha conta).
- Saber com quem os dados são compartilhados (seção 5).
- Revogar o consentimento dos avisos, desligando no app ou no aparelho.
- Reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
Para qualquer pedido que o app não resolva sozinho, escreva para {MAIL}. A resposta vem em até 15 dias.
## 10. Segurança
Toda comunicação usa conexão cifrada (HTTPS). No banco, regras de acesso fazem cada conta ler só os próprios dados e os aquários para os quais foi convidada. Os backups ficam numa área privada. Nenhum sistema é totalmente imune a falhas; se houver um incidente que possa trazer risco a você, avisaremos você e a ANPD como a lei manda.
## 11. Menores de idade
O Tank You não é feito para menores de 18 anos.
## 12. Mudanças nesta política
Se esta política mudar de forma importante, o app avisa antes de a mudança valer. A data no topo mostra a versão em vigor.`,
termos:`Ao criar uma conta ou usar o Tank You, você concorda com estes termos e com a Política de privacidade. Se não concordar, não use o app.
## 1. Quem oferece o app
O Tank You é oferecido por {RESP}. Contato: {MAIL}.
## 2. O que é o Tank You
O Tank You é um app para registrar e acompanhar aquários marinhos: parâmetros da água, laudos de ICP, habitantes, Wishlist, fotos, lembretes de manutenção, uma biblioteca de espécies com informações de compatibilidade, convites para cuidar junto e links para mostrar o aquário a outras pessoas.
O app está em fase de testes. Recursos podem mudar, ser incluídos ou retirados.
## 3. Sua conta
- Você precisa ter pelo menos 18 anos para criar uma conta.
- Use um e-mail que seja seu e mantenha a senha em segredo. Tudo o que for feito com a sua conta é de sua responsabilidade.
- Se perceber uso indevido da sua conta, troque a senha e avise pelo contato da seção 1.
## 4. Seus dados e suas fotos são seus
- Tudo o que você cadastra (aquários, testes, habitantes, notas e fotos) continua sendo seu.
- Para o app funcionar, você autoriza o Tank You a guardar, copiar para backup, reduzir o tamanho e mostrar esse conteúdo para você, para as pessoas que você convidar e para quem tiver um link que você criou. Essa autorização acaba quando você apaga o conteúdo ou exclui a conta, como descrito na Política de privacidade.
- Só envie fotos que você tirou ou que tem direito de usar. Fotos baixadas de sites de terceiros servem para o seu uso pessoal; se forem compartilhadas por link, a responsabilidade pelos direitos é sua.
## 5. Convidados e links de compartilhamento
- Quem você convidar pode ver e editar os aquários que você liberou, até você remover o acesso. O que essa pessoa cadastra nos seus aquários fica com você.
- Quem tiver um link que você criou vê as páginas que você escolheu, sem precisar de conta. Você pode apagar o link ou mudar o prazo a qualquer momento. Antes de enviar um link, confira o que ele mostra.
## 6. Biblioteca, farol de compatibilidade e lembretes
- A Biblioteca e o farol de compatibilidade reúnem informações de fontes abertas e regras gerais do hobby. Eles ajudam a decidir, mas não garantem que um animal vai se adaptar ou conviver bem no seu aquário. Confirme com fontes e profissionais de confiança antes de comprar ou introduzir um animal.
- Faixas de parâmetros e alertas são referências, não orientação veterinária.
- Os avisos de lembrete dependem do seu aparelho, do navegador e do serviço de avisos do fabricante. Eles podem chegar alguns minutos depois do horário ou não chegar. Não dependa só deles para tarefas críticas.
## 7. O que não é permitido
- Usar o app para algo ilegal ou para guardar conteúdo de terceiros sem autorização.
- Tentar acessar dados de outras contas, burlar as regras de acesso ou sobrecarregar o serviço de propósito.
- Usar o download de fotos por link para acessar endereços que não sejam imagens ou para baixar em massa.
- Copiar a Biblioteca para outro produto sem respeitar as licenças de cada fonte.
## 8. Disponibilidade e backup
- O Tank You se esforça para manter o app no ar e fazer backup semanal, mas não garante funcionamento contínuo nem que nenhum dado se perca.
- De tempos em tempos, baixe uma cópia em Conta → Backup → Exportar backup.
## 9. Preço
Hoje o Tank You é gratuito. Se um dia houver plano pago, as condições serão mostradas antes da compra, e o que já é gratuito não passa a ser cobrado sem aviso de pelo menos 30 dias.
## 10. Propriedade intelectual
O nome Tank You, o código, o visual e os textos do app pertencem ao responsável indicado na seção 1. Partes de terceiros seguem suas próprias licenças, listadas em Conta → Sobre e créditos.
## 11. Responsabilidade
Na medida permitida pela lei, o Tank You não responde por perdas de animais, equipamentos ou investimentos decorrentes de decisões tomadas com base nas informações do app, nem por falhas causadas por terceiros, como provedor de internet, fabricante do aparelho ou serviços de hospedagem. Nada nestes termos tira direitos que você tenha pelo Código de Defesa do Consumidor.
## 12. Encerramento
- Você pode excluir a conta a qualquer momento em Conta → Excluir minha conta. Os dados são apagados como descrito na Política de privacidade.
- O Tank You pode suspender ou encerrar uma conta que descumpra estes termos, avisando antes por e-mail, salvo quando a demora causar dano a terceiros ou ao serviço.
- Se o app for descontinuado, você será avisado com pelo menos 30 dias de antecedência para exportar seus dados.
## 13. Mudanças nestes termos
Se os termos mudarem de forma importante, o app avisa antes de a mudança valer. Continuar usando depois disso significa concordar com a nova versão.
## 14. Lei aplicável
Estes termos seguem a lei brasileira. Fica eleito o foro do domicílio do usuário.`},
en:{
nota:"Text under review: it describes the app as it works today and may still change after a legal review.",
upd:"Last updated: {DATA}",
politica:`This policy explains what data Tank You keeps, what it uses it for, who it shares it with, and how you can see, take or delete it. It was written based on Brazil's General Data Protection Law (Law 13,709/2018, the LGPD).
## 1. Who looks after your data
Tank You is run by {RESP}, who is the data controller under the LGPD.
Contact for any privacy matter, which is also the data protection officer's channel: {MAIL}.
## 2. What data the app keeps
- Your account: email, password (kept by the login service only in encrypted form; no one can read it), chosen language, account creation date and last sign-in.
- Technical access logs, such as IP address, date and time, kept by the hosting service for security.
- Tanks: name, type, volume, parameter target ranges and photo.
- Water tests: values, dates and ICP reports you import. The PDF is read on your device; the app keeps only the values you pick.
- Inhabitants and Wishlist: name, species, source, dates, amounts paid or planned, frags, notes and photos.
- Reminders: title, frequency, time, when they stop repeating and whether they are paused.
- Share links: which pages the link shows and until when it works.
- Guests: the name and email of the people you invite to care for your tanks with you, and which tanks each one can edit.
- Change history: what changed, when, by whom, and a copy of each deleted item so it can be restored.
- Reports: what you write when you report a problem, the screen you were on, the app version, the type of device and the screenshot, if you send one.
- Photos: photos you upload or download from a link are stored at a reduced size, with a thumbnail. When you paste a photo link, the Tank You server visits that address to download the image; the source site sees the server, not your device. Today, anyone with the exact address of a photo file can open it, even without signing in. Those addresses only appear inside your account and in links you share.
- Phone notifications: if you turn them on, the app keeps the delivery address your browser creates for this (from Apple, Google or Mozilla, depending on the device), the keys that encrypt the notification and the type of device.
- On your device: preferences such as theme, language and last tank opened, and a copy of your data and reduced photos for offline use. That copy is deleted when you sign out. The app uses no advertising or tracking cookies.
- Usage statistics: the app counts which screens and buttons are used, along with the type of device, system, browser and app version. Each device is identified only by a random code, with no link to your account. Your name, your email and nothing you enter are sent. You can turn this off in Account → Privacy → Usage statistics.
## 3. What we use the data for
- Making the app work: storing and showing your tanks, tests, inhabitants, photos and reminders on any device you sign in on.
- Sending reminder notifications and account and invitation emails.
- Making backups and letting you restore deleted photos and items.
- Keeping your account secure, investigating problems and understanding which parts of the app are used, to improve it.
- Replying when you contact us or report a problem.
Tank You does not sell your data, does not use it for advertising and does not build a profile of you for third parties.
## 4. Legal bases (LGPD, art. 7)
- Performance of a contract: account, records, photos, backup, reminders, guests and sharing, which are the service you asked for.
- Consent: phone notifications, which only work after you allow them on the device. You can turn them off at any time.
- Legitimate interest: security, abuse prevention, reports and usage statistics to improve the app.
- Legal obligation: keeping access logs when the law requires it.
## 5. Who the data is shared with
- Supabase: database, login, photo storage, backups, server functions and email delivery. Servers in the United States.
- GitHub Pages: hosts the app. When you open the app, GitHub receives technical connection data, such as the IP address.
- Apple, Google or Mozilla notification services, only if you turn notifications on, to deliver them.
- People you invited: they see and edit the tanks you opened to them, until you remove their access.
- Share links: anyone with a link you created sees the pages you chose, without amounts paid or planned, until you delete the link or it expires.
- External sites: if you tap a link to another site (for example FishBase, Wikipedia or a photo's page), you leave the app and that site's policy applies.
- Authorities: only under a court order or legal obligation.
## 6. Transfers to other countries
Because Supabase and GitHub store and process data in the United States, there is an international data transfer (LGPD, art. 33). These services offer their customers contractual data protection clauses.
## 7. How long the data is kept
- Account, everything you entered and the change history: while the account exists.
- Photos in the trash: 30 days, then they leave the main storage.
- Weekly database backup: 12 weeks.
- Copy of photos in the backup: while the account exists.
- Notification address: until you turn notifications off or the device stops accepting them.
- Share links: until you delete them or they expire.
- Usage statistics: not linked to the account and not deleted with it.
- Technical access logs: for the period set by the hosting service and the law.
## 8. Deleting your account
You can delete your account in Account → Delete my account. The app asks for your password and a confirmation and then immediately deletes tanks, tests, inhabitants, Wishlist, reminders, links, invitations, history, reports, photos, registered notifications, and your rows and photos in the backup copies. The login is deleted last. This cannot be undone.
If you were a guest in someone else's tank, what you entered there stays with the tank's owner. Usage statistics are not deleted because they are not linked to the account.
Before deleting, you can download a copy of your data in Account → Backup → Export backup.
## 9. Your rights (LGPD, art. 18)
- Confirm whether we process your data and access it.
- Correct incomplete or wrong data (you can fix most of it in the app).
- Take your data to another service (Export backup, in JSON format).
- Ask for your data to be deleted (Delete my account).
- Know who the data is shared with (section 5).
- Withdraw consent for notifications, by turning them off in the app or on the device.
- Complain to Brazil's National Data Protection Authority (ANPD).
For any request the app doesn't handle by itself, write to {MAIL}. You will get an answer within 15 days.
## 10. Security
All communication uses an encrypted connection (HTTPS). In the database, access rules let each account read only its own data and the tanks it was invited to. Backups are kept in a private area. No system is completely immune to failures; if an incident may put you at risk, we will notify you and the ANPD as the law requires.
## 11. Minors
Tank You is not made for people under 18.
## 12. Changes to this policy
If this policy changes in an important way, the app will let you know before the change takes effect. The date at the top shows the version in force.`,
termos:`By creating an account or using Tank You, you agree to these terms and to the Privacy policy. If you don't agree, don't use the app.
## 1. Who provides the app
Tank You is provided by {RESP}. Contact: {MAIL}.
## 2. What Tank You is
Tank You is an app to record and follow saltwater aquariums: water parameters, ICP reports, inhabitants, Wishlist, photos, maintenance reminders, a species library with compatibility information, invitations to care for a tank together, and links to show the tank to other people.
The app is in testing. Features may change, be added or be removed.
## 3. Your account
- You must be at least 18 to create an account.
- Use an email that is yours and keep your password secret. Everything done with your account is your responsibility.
- If you notice misuse of your account, change your password and let us know through the contact in section 1.
## 4. Your data and photos are yours
- Everything you enter (tanks, tests, inhabitants, notes and photos) remains yours.
- For the app to work, you allow Tank You to store, back up, resize and show this content to you, to the people you invite and to anyone with a link you created. This permission ends when you delete the content or the account, as described in the Privacy policy.
- Only upload photos you took or have the right to use. Photos downloaded from third-party sites are for your personal use; if you share them through a link, you are responsible for the rights.
## 5. Guests and share links
- People you invite can see and edit the tanks you opened to them, until you remove their access. What they enter in your tanks stays with you.
- Anyone with a link you created sees the pages you chose, without needing an account. You can delete the link or change its expiry at any time. Before sending a link, check what it shows.
## 6. Library, compatibility light and reminders
- The Library and the compatibility light gather information from open sources and general hobby rules. They help you decide but don't guarantee an animal will adapt or get along in your tank. Check with trusted sources and professionals before buying or adding an animal.
- Parameter ranges and alerts are references, not veterinary advice.
- Reminder notifications depend on your device, browser and the manufacturer's notification service. They may arrive a few minutes late or not at all. Don't rely on them alone for critical tasks.
## 7. What is not allowed
- Using the app for anything illegal or to store third-party content without permission.
- Trying to access other accounts' data, bypass access rules or overload the service on purpose.
- Using photo download by link to access addresses that aren't images or to download in bulk.
- Copying the Library into another product without respecting each source's license.
## 8. Availability and backup
- Tank You works to keep the app online and make weekly backups, but doesn't guarantee continuous operation or that no data will ever be lost.
- From time to time, download a copy in Account → Backup → Export backup.
## 9. Price
Tank You is free today. If there is ever a paid plan, its conditions will be shown before purchase, and what is free today won't start being charged without at least 30 days' notice.
## 10. Intellectual property
The Tank You name, code, design and texts belong to the person named in section 1. Third-party parts follow their own licenses, listed in Account → About and credits.
## 11. Liability
To the extent allowed by law, Tank You is not liable for losses of animals, equipment or investments resulting from decisions based on information in the app, nor for failures caused by third parties, such as internet providers, device manufacturers or hosting services. Nothing in these terms takes away rights you have under consumer protection law.
## 12. Ending
- You can delete your account at any time in Account → Delete my account. The data is deleted as described in the Privacy policy.
- Tank You may suspend or close an account that breaks these terms, with prior notice by email, unless the delay would harm third parties or the service.
- If the app is discontinued, you will be notified at least 30 days in advance so you can export your data.
## 13. Changes to these terms
If the terms change in an important way, the app will let you know before the change takes effect. Continuing to use it afterwards means you agree to the new version.
## 14. Governing law
These terms are governed by Brazilian law. The courts of the user's place of residence have jurisdiction.`},
es:{
nota:"Texto en revisión: describe la app tal como funciona hoy y aún puede cambiar después de una revisión jurídica.",
upd:"Última actualización: {DATA}",
politica:`Esta política explica qué datos guarda Tank You, para qué los usa, con quién los comparte y cómo puedes verlos, llevártelos o borrarlos. Se escribió con base en la Ley General de Protección de Datos de Brasil (Ley 13.709/2018, la LGPD).
## 1. Quién cuida tus datos
Tank You lo mantiene {RESP}, que es el responsable del tratamiento según la LGPD.
Contacto para cualquier asunto de privacidad, que también es el canal del encargado de protección de datos: {MAIL}.
## 2. Qué datos guarda la app
- Tu cuenta: correo, contraseña (la guarda el servicio de inicio de sesión solo cifrada; nadie puede leerla), idioma elegido, fecha de creación de la cuenta y del último acceso.
- Registros técnicos de acceso, como dirección IP, fecha y hora, que guarda el servicio de alojamiento por seguridad.
- Acuarios: nombre, tipo, litros, rangos objetivo de parámetros y foto.
- Pruebas de agua: valores, fechas e informes ICP que importes. El PDF se lee en tu dispositivo; la app guarda solo los valores que elijas.
- Habitantes y Lista de deseos: nombre, especie, origen, fechas, importes pagados o previstos, esquejes, notas y fotos.
- Recordatorios: título, frecuencia, hora, hasta cuándo se repiten y si están en pausa.
- Enlaces para compartir: qué páginas muestra el enlace y hasta cuándo vale.
- Invitados: el nombre y el correo de quien invitas a cuidar contigo y qué acuarios puede editar.
- Historial de cambios: qué cambió, cuándo, quién lo cambió y una copia de cada elemento borrado, para poder recuperarlo.
- Reportes: lo que escribes al reportar un problema, la pantalla en la que estabas, la versión de la app, el tipo de dispositivo y la captura, si envías una.
- Fotos: las fotos que subes o descargas de un enlace se guardan en tamaño reducido, con una miniatura. Cuando pegas el enlace de una foto, el servidor de Tank You visita esa dirección para descargar la imagen; el sitio de origen ve al servidor, no a tu dispositivo. Hoy, quien tenga la dirección exacta de un archivo de foto puede abrirlo, incluso sin iniciar sesión. Esas direcciones solo aparecen dentro de tu cuenta y en los enlaces que compartas.
- Avisos en el móvil: si los activas, la app guarda la dirección de entrega que crea el navegador para ello (de Apple, Google o Mozilla, según el dispositivo), las claves que cifran el aviso y el tipo de dispositivo.
- En tu dispositivo: preferencias como tema, idioma y último acuario abierto, y una copia de tus datos y de las fotos reducidas para consultar sin internet. Esa copia se borra al cerrar sesión. La app no usa cookies de publicidad ni de seguimiento.
- Estadísticas de uso: la app cuenta qué pantallas y botones se usan, junto con el tipo de dispositivo, el sistema, el navegador y la versión de la app. Cada dispositivo se identifica solo con un código aleatorio, sin relación con tu cuenta. No se envían tu nombre, tu correo ni nada de lo que registras. Puedes desactivarlo en Cuenta → Privacidad → Estadísticas de uso.
## 3. Para qué usamos los datos
- Hacer funcionar la app: guardar y mostrar tus acuarios, pruebas, habitantes, fotos y recordatorios en cualquier dispositivo en el que inicies sesión.
- Enviar los avisos de recordatorio y los correos de cuenta e invitación.
- Hacer copias de seguridad y permitir recuperar fotos y elementos borrados.
- Mantener la seguridad de la cuenta, investigar problemas y entender qué partes de la app se usan, para mejorarla.
- Responder cuando nos contactes o reportes un problema.
Tank You no vende tus datos, no los usa para publicidad y no crea un perfil tuyo para terceros.
## 4. Bases legales (art. 7 de la LGPD)
- Ejecución del contrato: cuenta, registros, fotos, copias de seguridad, recordatorios, invitados y enlaces, que son el propio servicio que pediste.
- Consentimiento: avisos en el móvil, que solo funcionan después de que los permites en el dispositivo. Puedes desactivarlos cuando quieras.
- Interés legítimo: seguridad, prevención de abusos, reportes y estadísticas de uso para mejorar la app.
- Cumplimiento de una obligación legal: conservación de registros de acceso cuando la ley lo exija.
## 5. Con quién se comparten los datos
- Supabase: base de datos, inicio de sesión, almacenamiento de fotos, copias de seguridad, funciones del servidor y envío de correos. Servidores en Estados Unidos.
- GitHub Pages: aloja la app. Al abrirla, GitHub recibe datos técnicos de la conexión, como la dirección IP.
- Servicios de avisos de Apple, Google o Mozilla, solo si activas los avisos, para entregarlos.
- Las personas que invitaste: ven y editan los acuarios que les abriste, hasta que quites el acceso.
- Enlaces para compartir: quien tenga un enlace que creaste ve las páginas que elegiste, sin importes pagados o previstos, hasta que borres el enlace o caduque.
- Sitios externos: si tocas un enlace a otro sitio (por ejemplo FishBase, Wikipedia o la página de una foto), sales de la app y se aplica la política de ese sitio.
- Autoridades: solo con orden judicial u obligación legal.
## 6. Transferencia a otros países
Como Supabase y GitHub guardan y procesan datos en Estados Unidos, hay una transferencia internacional de datos (art. 33 de la LGPD). Estos servicios ofrecen a sus clientes cláusulas contractuales de protección de datos.
## 7. Cuánto tiempo se guardan los datos
- Cuenta, todo lo que registraste y el historial de cambios: mientras exista la cuenta.
- Fotos en la papelera: 30 días; después salen del almacenamiento principal.
- Copia de seguridad semanal de la base de datos: 12 semanas.
- Copia de las fotos en la copia de seguridad: mientras exista la cuenta.
- Dirección de avisos: hasta que desactives los avisos o el dispositivo deje de aceptarlos.
- Enlaces para compartir: hasta que los borres o caduquen.
- Estadísticas de uso: no están ligadas a la cuenta y no se borran con ella.
- Registros técnicos de acceso: durante el plazo del servicio de alojamiento y de la ley.
## 8. Eliminar la cuenta
Puedes eliminar la cuenta en Cuenta → Eliminar mi cuenta. La app pide tu contraseña y una confirmación y entonces borra en el acto acuarios, pruebas, habitantes, Lista de deseos, recordatorios, enlaces, invitaciones, historial, reportes, fotos, avisos registrados y tus filas y fotos en las copias de seguridad. El inicio de sesión se borra al final. No se puede deshacer.
Si eras invitado en el acuario de otra persona, lo que registraste allí se queda con el dueño del acuario. Las estadísticas de uso no se borran porque no están ligadas a la cuenta.
Antes de eliminarla, puedes descargar una copia de tus datos en Cuenta → Copia de seguridad → Exportar copia de seguridad.
## 9. Tus derechos (art. 18 de la LGPD)
- Confirmar si tratamos tus datos y acceder a ellos.
- Corregir datos incompletos o erróneos (la mayoría los corriges en la propia app).
- Llevar tus datos a otro servicio (Exportar copia de seguridad, en formato JSON).
- Pedir que se borren tus datos (Eliminar mi cuenta).
- Saber con quién se comparten los datos (sección 5).
- Retirar el consentimiento de los avisos, desactivándolos en la app o en el dispositivo.
- Reclamar ante la Autoridad Nacional de Protección de Datos de Brasil (ANPD).
Para cualquier solicitud que la app no resuelva sola, escribe a {MAIL}. Recibirás respuesta en un plazo de 15 días.
## 10. Seguridad
Toda la comunicación usa una conexión cifrada (HTTPS). En la base de datos, las reglas de acceso hacen que cada cuenta lea solo sus propios datos y los acuarios a los que fue invitada. Las copias de seguridad están en un área privada. Ningún sistema es totalmente inmune a fallos; si ocurre un incidente que pueda ponerte en riesgo, te avisaremos a ti y a la ANPD como manda la ley.
## 11. Menores de edad
Tank You no está hecho para menores de 18 años.
## 12. Cambios en esta política
Si esta política cambia de forma importante, la app avisará antes de que el cambio entre en vigor. La fecha de arriba muestra la versión vigente.`,
termos:`Al crear una cuenta o usar Tank You, aceptas estos términos y la Política de privacidad. Si no estás de acuerdo, no uses la app.
## 1. Quién ofrece la app
Tank You lo ofrece {RESP}. Contacto: {MAIL}.
## 2. Qué es Tank You
Tank You es una app para registrar y seguir acuarios marinos: parámetros del agua, informes ICP, habitantes, Lista de deseos, fotos, recordatorios de mantenimiento, una biblioteca de especies con información de compatibilidad, invitaciones para cuidar juntos y enlaces para mostrar el acuario a otras personas.
La app está en fase de pruebas. Las funciones pueden cambiar, añadirse o retirarse.
## 3. Tu cuenta
- Debes tener al menos 18 años para crear una cuenta.
- Usa un correo que sea tuyo y mantén la contraseña en secreto. Todo lo que se haga con tu cuenta es tu responsabilidad.
- Si notas un uso indebido de tu cuenta, cambia la contraseña y avísanos por el contacto de la sección 1.
## 4. Tus datos y tus fotos son tuyos
- Todo lo que registras (acuarios, pruebas, habitantes, notas y fotos) sigue siendo tuyo.
- Para que la app funcione, autorizas a Tank You a guardar, copiar en las copias de seguridad, reducir de tamaño y mostrar ese contenido a ti, a las personas que invites y a quien tenga un enlace que creaste. Esta autorización termina cuando borras el contenido o eliminas la cuenta, como se describe en la Política de privacidad.
- Sube solo fotos que hayas hecho o que tengas derecho a usar. Las fotos descargadas de sitios de terceros son para tu uso personal; si las compartes por enlace, eres responsable de los derechos.
## 5. Invitados y enlaces para compartir
- Quien invites puede ver y editar los acuarios que le abriste, hasta que quites el acceso. Lo que esa persona registre en tus acuarios se queda contigo.
- Quien tenga un enlace que creaste ve las páginas que elegiste, sin necesidad de cuenta. Puedes borrar el enlace o cambiar su plazo cuando quieras. Antes de enviar un enlace, revisa lo que muestra.
## 6. Biblioteca, semáforo de compatibilidad y recordatorios
- La Biblioteca y el semáforo de compatibilidad reúnen información de fuentes abiertas y reglas generales de la afición. Ayudan a decidir, pero no garantizan que un animal se adapte o conviva bien en tu acuario. Confírmalo con fuentes y profesionales de confianza antes de comprar o introducir un animal.
- Los rangos de parámetros y las alertas son referencias, no consejo veterinario.
- Los avisos de recordatorio dependen de tu dispositivo, del navegador y del servicio de avisos del fabricante. Pueden llegar unos minutos tarde o no llegar. No dependas solo de ellos para tareas críticas.
## 7. Qué no está permitido
- Usar la app para algo ilegal o para guardar contenido de terceros sin autorización.
- Intentar acceder a datos de otras cuentas, saltarse las reglas de acceso o sobrecargar el servicio a propósito.
- Usar la descarga de fotos por enlace para acceder a direcciones que no sean imágenes o para descargas masivas.
- Copiar la Biblioteca a otro producto sin respetar las licencias de cada fuente.
## 8. Disponibilidad y copias de seguridad
- Tank You se esfuerza por mantener la app en línea y hacer copias semanales, pero no garantiza un funcionamiento continuo ni que nunca se pierdan datos.
- De vez en cuando, descarga una copia en Cuenta → Copia de seguridad → Exportar copia de seguridad.
## 9. Precio
Hoy Tank You es gratuito. Si algún día hay un plan de pago, sus condiciones se mostrarán antes de la compra, y lo que ya es gratuito no empezará a cobrarse sin un aviso de al menos 30 días.
## 10. Propiedad intelectual
El nombre Tank You, el código, el diseño y los textos de la app pertenecen a la persona indicada en la sección 1. Las partes de terceros siguen sus propias licencias, listadas en Cuenta → Acerca de y créditos.
## 11. Responsabilidad
En la medida en que lo permita la ley, Tank You no responde por pérdidas de animales, equipos o inversiones derivadas de decisiones tomadas con base en la información de la app, ni por fallos causados por terceros, como el proveedor de internet, el fabricante del dispositivo o los servicios de alojamiento. Nada en estos términos te quita los derechos que tengas como consumidor.
## 12. Cierre
- Puedes eliminar la cuenta en cualquier momento en Cuenta → Eliminar mi cuenta. Los datos se borran como se describe en la Política de privacidad.
- Tank You puede suspender o cerrar una cuenta que incumpla estos términos, avisando antes por correo, salvo cuando la demora cause daño a terceros o al servicio.
- Si la app se cierra, recibirás un aviso con al menos 30 días de antelación para exportar tus datos.
## 13. Cambios en estos términos
Si los términos cambian de forma importante, la app avisará antes de que el cambio entre en vigor. Seguir usándola después significa aceptar la nueva versión.
## 14. Ley aplicable
Estos términos se rigen por la ley brasileña. Son competentes los tribunales del domicilio del usuario.`}};

function lgFill(s){ const L=LG_TXT[LANG]?LANG:"pt";
  const resp=LG_RESP?esc(LG_RESP):`<mark class="lg-todo">${L==="en"?"[full name of the person responsible, to confirm]":L==="es"?"[nombre completo del responsable, por confirmar]":"[nome completo do responsável, a confirmar]"}</mark>`;
  return esc(s).replace(/\{RESP\}/g,resp).replace(/\{MAIL\}/g,`<a href="mailto:${LG_MAIL}">${LG_MAIL}</a>`).replace(/\{DATA\}/g,esc(LG_DATA[L])); }
function lgHtml(src){ let out="", ul=false;
  for(const line of src.split("\n")){ const t=line.trim(); if(!t) continue;
    if(t.startsWith("- ")){ if(!ul){ out+="<ul>"; ul=true; } out+=`<li>${lgFill(t.slice(2))}</li>`; continue; }
    if(ul){ out+="</ul>"; ul=false; }
    out+=t.startsWith("## ")?`<h3>${lgFill(t.slice(3))}</h3>`:`<p>${lgFill(t)}</p>`; }
  return out+(ul?"</ul>":""); }
/* política ou termos; sem login, a seta volta para a tela de entrar */
function vLegal(kind){ const L=LG_TXT[LANG]||LG_TXT.pt, out=!S.session;
  const back=out?"#":S.view==="politica"?"#privacidade":"#conta", lab=out?tt("Voltar para entrar"):S.view==="politica"?tt("Voltar para Privacidade"):tt("Voltar para Conta");
  return `<section class="sec acct lg-doc">
    <div class="lg-top"><a class="btn sm ghost" href="${back}" aria-label="${lab}">←</a><h2>${kind==="termos"?tt("Termos de uso"):tt("Política de privacidade")}</h2></div>
    <div class="card lg-text" lang="${LANGS[LANG]?LANGS[LANG].loc:"pt-BR"}">
      <p class="lg-note small">${esc(L.nota)}</p>
      <p class="small muted">${lgFill(L.upd)}</p>
      ${lgHtml(L[kind==="termos"?"termos":"politica"])}
      <p class="small muted lg-other"><a href="#${kind==="termos"?"politica":"termos"}">${kind==="termos"?tt("Política de privacidade"):tt("Termos de uso")}</a></p>
    </div>
  </section>`; }

/* ---------- Excluir minha conta (#excluir) ---------- */
function lgWord(){ return LG_WORD[LANG]||LG_WORD.pt; }
function vExcluir(){ const D=S.delf||(S.delf={pass:"",word:"",busy:false,err:""}), off=S.off||navigator.onLine===false;
  const mine=(S.tanks||[]).filter(t=>!tankShared(t.id)).length, guest=(S.tanks||[]).length-mine;
  const nOwnGuests=(window.cvList?cvList():[]).filter(r=>r.owner_id===myUid()).length;
  return `<section class="sec acct del-pg">
    <div class="lg-top"><a class="btn sm ghost" href="#conta" aria-label="${tt("Voltar para Conta")}">←</a><h2>${tt("Excluir minha conta")}</h2></div>
    <div class="card del-warn" role="note"><h3>${tt("Isso apaga tudo na hora e não dá para desfazer")}</h3>
      <span class="small">${tt("Ao excluir, o app apaga:")}</span>
      <ul class="small del-list">
        <li>${tt("seus aquários, testes, habitantes, Wishlist e lembretes")}</li>
        <li>${tt("suas fotos, inclusive as cópias de backup")}</li>
        <li>${tt("seus links de compartilhamento e convites")}</li>
        <li>${tt("o histórico de alterações, os reportes e os avisos no celular")}</li>
        <li>${tt("o seu login ({e})",{e:esc((S.session&&S.session.user&&S.session.user.email)||"")})}</li>
      </ul>
      ${mine?`<span class="small">${ttn(mine,"Você tem {n} aquário seu.","Você tem {n} aquários seus.")}${nOwnGuests?" "+ttn(nOwnGuests,"{n} pessoa convidada perde o acesso a eles.","{n} pessoas convidadas perdem o acesso a eles."):""}</span>`:""}
      ${guest?`<span class="small">${tt("O que você cadastrou nos aquários de outras pessoas continua com os donos.")}</span>`:""}
    </div>
    <div class="card"><h3>${tt("Antes, baixe uma cópia")}</h3>
      <span class="small muted">${tt("O backup tem aquários, habitantes, testes, lembretes, links, convidados e histórico, em formato JSON.")}</span>
      <div class="row"><button type="button" class="btn" data-act="exportar">${tt("Exportar meus dados")}</button></div></div>
    <form class="card" id="delform" autocomplete="off">
      <h3>${tt("Confirmar exclusão")}</h3>
      <div class="field"><label for="del-pass">${tt("Sua senha")}</label><input id="del-pass" name="password" type="password" autocomplete="current-password" required value="${esc(D.pass)}" ${D.busy?"disabled":""}></div>
      <div class="field"><label for="del-word">${tt("Digite {w} para confirmar",{w:`<b>${lgWord()}</b>`})}</label><input id="del-word" name="word" type="text" autocapitalize="characters" spellcheck="false" required value="${esc(D.word)}" ${D.busy?"disabled":""}></div>
      ${D.err?`<div class="ac-delnote small" role="alert">${esc(D.err)}</div>`:""}
      ${off?`<span class="small muted">${tt("Precisa de internet")}</span>`:""}
      <button class="btn del-go" type="submit" data-act="delgo" ${D.busy||off?"disabled":""}>${D.busy?tt("Excluindo…"):tt("Excluir minha conta")}</button>
      <span class="small muted">${tt("Esqueceu a senha? Saia da conta e use Esqueci minha senha na tela de entrar.")}</span>
    </form>
  </section>`; }
document.addEventListener("input",e=>{ if(!S.delf) return; if(e.target.id==="del-pass") S.delf.pass=e.target.value; else if(e.target.id==="del-word") S.delf.word=e.target.value; });
document.addEventListener("submit",e=>{ if(e.target.id!=="delform") return; e.preventDefault(); A.delgo(); });
async function delErr(error){ try{ const j=error&&error.context&&await error.context.json(); if(j&&j.error) return j.error; }catch(_){} return ""; }
Object.assign(A,{
  async delgo(){ const D=S.delf; if(!D||D.busy) return;
    const p=($("#del-pass")||{}).value||D.pass, w=String(($("#del-word")||{}).value||D.word).trim().toUpperCase();
    D.pass=p; D.word=w; D.err="";
    if(!p){ D.err=tt("Digite a sua senha."); render(); return; }
    if(w!==lgWord()){ D.err=tt("Digite {w} para confirmar.",{w:lgWord()}); render(); return; }
    if(S.off||navigator.onLine===false){ D.err=tt("Sem conexão. Tente de novo com internet."); render(); return; }
    D.busy=true; render();
    let code="";
    try{ const {data,error}=await S.sb.functions.invoke("delete-account",{body:{password:p,confirm:true}});
      if(error) code=(await delErr(error))||"net"; else if(!data||!data.ok) code=(data&&data.error)||"net"; }
    catch(_){ code="net"; }
    if(code){ D.busy=false; D.pass="";
      D.err=code==="password"?tt("Senha incorreta. Nada foi apagado."):code==="login"?tt("Sua sessão expirou. Entre de novo e tente outra vez. Nada foi apagado."):tt("Não deu para excluir agora. Nada foi apagado. Tente de novo em alguns minutos.");
      render(); return; }
    if(window.tyUso) tyUso.ev("excluiu_conta");
    S.delf=null; S.delDone=true;
    try{ const u=Q.uid(); await OFF.qClear(u).catch(()=>{}); Q.items=Q.items.filter(i=>i.uid!==u); }catch(_){}
    if(window.tyUso) tyUso.forget();
    try{ await OFF.clear(); }catch(_){}
    ["ty-tank","ty-layout","ty-rm-open"].forEach(k=>{ try{ localStorage.removeItem(k); }catch(_){} });
    try{ await S.sb.auth.signOut({scope:"local"}); }catch(_){}
    location.hash="#"; }
});
