# Gera os modelos de e-mail da Supabase (Auth > Email Templates) em português, inglês e espanhol.
# Cada modelo tem as três versões; a Supabase escolhe pelo idioma salvo na conta (user_metadata.lang;
# no convite, lang_convite = idioma de quem convidou). Sem idioma salvo, vai em português.
# Rodar: python3 gerar.py  -> grava <modelo>.html e <modelo>.assunto.txt nesta pasta.
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ICON = "https://tankyoureef.github.io/icons/icon-v4-192.png"
UI = {
 "pt": dict(html="pt-BR", copy="Se o botão não abrir, copie este link no navegador:", foot="Você recebeu este e-mail porque ele foi usado no"),
 "en": dict(html="en-US", copy="If the button doesn't open, copy this link into your browser:", foot="You got this email because it was used on"),
 "es": dict(html="es-ES", copy="Si el botón no se abre, copia este enlace en el navegador:", foot="Has recibido este correo porque se ha usado en"),
}
P = lambda t, last=False: f'<p style="margin:0 0 {22 if last else 12}px 0;font-size:15px;line-height:1.55;color:#0a1a2a;">{t}</p>'
def btn(lang, label):
    return f'''<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td align="center">
<a href="{{{{ .ConfirmationURL }}}}" style="display:inline-block;background:#0b7f95;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:14px 28px;border-radius:12px;">{label}</a>
</td></tr></table>
<p style="margin:22px 0 0 0;font-size:13px;line-height:1.5;color:#4e6478;">{UI[lang]["copy"]}<br><a href="{{{{ .ConfirmationURL }}}}" style="color:#0b7f95;word-break:break-all;">{{{{ .ConfirmationURL }}}}</a></p>
'''
CODE = '''<div style="text-align:center;margin:0 0 6px 0;"><span style="display:inline-block;background:#f1f7fa;border:1px solid #d5e3ec;border-radius:12px;padding:12px 22px;font-family:'Courier New',monospace;font-size:26px;font-weight:700;letter-spacing:6px;color:#0a1a2a;">{{ .Token }}</span></div>
'''
def page(lang, title, body, mid, after):
    return f'''<!DOCTYPE html>
<html lang="{UI[lang]["html"]}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Tank You</title></head>
<body style="margin:0;padding:0;background:#f1f7fa;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f7fa;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
<tr><td align="center" style="padding:0 0 20px 0;">
<img src="{ICON}" width="64" height="64" alt="" style="display:block;border:0;border-radius:16px;">
<div style="margin-top:10px;font-family:'Nunito','Avenir Next',Arial,sans-serif;font-size:26px;font-weight:800;letter-spacing:-1px;line-height:1;"><span style="color:#c2187a;">Tank</span> <span style="color:#0b8fb0;">You</span></div>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #d5e3ec;border-radius:20px;padding:28px 24px;font-family:'DM Sans',Arial,Helvetica,sans-serif;color:#0a1a2a;">
<h1 style="margin:0 0 12px 0;font-family:'Nunito','Avenir Next',Arial,sans-serif;font-size:22px;font-weight:800;line-height:1.25;color:#0a1a2a;">{title}</h1>
{body}
{mid}<p style="margin:14px 0 0 0;font-size:13px;line-height:1.5;color:#4e6478;">{after}</p>
</td></tr>
<tr><td align="center" style="padding:18px 0 0 0;font-family:'DM Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#4e6478;">{UI[lang]["foot"]} <a href="{{{{ .SiteURL }}}}" style="color:#4e6478;">Tank You</a>.</td></tr>
</table>
</td></tr></table>
</body></html>'''
def pick(key, v):  # escolhe a versão pelo idioma salvo; sem idioma, português
    return (f'{{{{ $l := "pt" }}}}{{{{ with .Data.{key} }}}}{{{{ $l = . }}}}{{{{ end }}}}'
            f'{{{{ if eq $l "en" }}}}{v["en"]}{{{{ else if eq $l "es" }}}}{v["es"]}{{{{ else }}}}{v["pt"]}{{{{ end }}}}')
E = "<strong>{{ .Email }}</strong>"
N = "<strong>{{ .NewEmail }}</strong>"
X = "{{ .Data.convidado_por }}"
IF, ELSE, END = "{{ if .Data.convidado_por }}", "{{ else }}", "{{ end }}"
T = {}  # modelo -> (nome na Supabase, campo de idioma, {lang: (assunto, html)})
def simple(name, sb, key, d, code=False):
    out = {}
    for l, (subj, title, intro, b, after) in d.items():
        out[l] = (subj, page(l, title, P(intro, True), CODE if code else btn(l, b), after))
    T[name] = (sb, key, out)

simple("1-confirmar-cadastro", "Confirm sign up", "lang", {
 "pt": ("Confirme seu cadastro no Tank You", "Falta só confirmar seu e-mail", f"Oi, Aquarista! Você criou uma conta no Tank You com o e-mail {E}. Toque no botão abaixo para confirmar e começar a acompanhar o seu aquário.", "Confirmar meu e-mail", "Se você não criou essa conta, pode ignorar este e-mail."),
 "en": ("Confirm your Tank You sign-up", "Just confirm your email", f"Hi, Reefer! You created a Tank You account with the email {E}. Tap the button below to confirm it and start keeping track of your tank.", "Confirm my email", "If you didn't create this account, you can ignore this email."),
 "es": ("Confirma tu registro en Tank You", "Solo falta confirmar tu correo", f"¡Hola, Acuarista! Has creado una cuenta en Tank You con el correo {E}. Toca el botón de abajo para confirmarlo y empezar a seguir tu acuario.", "Confirmar mi correo", "Si no has creado esta cuenta, puedes ignorar este correo."),
})
simple("2-nova-senha", "Reset password", "lang", {
 "pt": ("Crie uma nova senha no Tank You", "Vamos criar uma nova senha", f"Oi, Aquarista! Recebemos um pedido para trocar a senha da conta {E} no Tank You. Toque no botão abaixo para escolher a nova senha.", "Criar minha nova senha", "Se você não pediu a troca, pode ignorar este e-mail. A sua senha continua a mesma."),
 "en": ("Create a new Tank You password", "Let's create a new password", f"Hi, Reefer! We got a request to change the password for the account {E} on Tank You. Tap the button below to choose your new password.", "Create my new password", "If you didn't ask for this, you can ignore this email. Your password stays the same."),
 "es": ("Crea una contraseña nueva en Tank You", "Vamos a crear una contraseña nueva", f"¡Hola, Acuarista! Hemos recibido una solicitud para cambiar la contraseña de la cuenta {E} en Tank You. Toca el botón de abajo para elegir la nueva contraseña.", "Crear mi contraseña nueva", "Si no lo has pedido, puedes ignorar este correo. Tu contraseña sigue siendo la misma."),
})
INV = {
 "pt": ("Seu convite para o Tank You",  # assunto sem o nome: a Supabase aceita até 255 caracteres no assunto
        f"{IF}{X} convidou você para cuidar junto{ELSE}Tem um aquário esperando por você{END}",
        f"{IF}" + P(f"Oi, Aquarista! {X} quer que você acompanhe {{{{ .Data.aquarios }}}} no Tank You.") + "\n" + P("Você vai poder ver e editar habitantes, testes e parâmetros, e receber os lembretes no celular. Toque no botão abaixo para aceitar e criar a sua senha.", True) + ELSE + P(f"Oi, Aquarista! Você recebeu um convite para usar o Tank You com o e-mail {E}. Toque no botão abaixo para aceitar e criar sua conta.", True) + END,
        "Aceitar meu convite",
        f"{IF}O link vale por 24 horas. Se ele expirar, peça para {X} reenviar o convite pelo app. {END}Se você não esperava este convite, pode ignorar este e-mail."),
 "en": ("Your Tank You invitation",
        f"{IF}{X} invited you to look after a tank together{ELSE}A tank is waiting for you{END}",
        f"{IF}" + P(f"Hi, Reefer! {X} wants you to follow {{{{ .Data.aquarios }}}} on Tank You.") + "\n" + P("You'll be able to view and edit livestock, tests and parameters, and get the reminders on your phone. Tap the button below to accept and create your password.", True) + ELSE + P(f"Hi, Reefer! You got an invitation to use Tank You with the email {E}. Tap the button below to accept and create your account.", True) + END,
        "Accept my invitation",
        f"{IF}The link is valid for 24 hours. If it expires, ask {X} to resend the invitation from the app. {END}If you weren't expecting this invitation, you can ignore this email."),
 "es": ("Tu invitación a Tank You",
        f"{IF}{X} te ha invitado a cuidar un acuario juntos{ELSE}Hay un acuario esperándote{END}",
        f"{IF}" + P(f"¡Hola, Acuarista! {X} quiere que sigas {{{{ .Data.aquarios }}}} en Tank You.") + "\n" + P("Podrás ver y editar habitantes, tests y parámetros, y recibir los recordatorios en el móvil. Toca el botón de abajo para aceptar y crear tu contraseña.", True) + ELSE + P(f"¡Hola, Acuarista! Has recibido una invitación para usar Tank You con el correo {E}. Toca el botón de abajo para aceptar y crear tu cuenta.", True) + END,
        "Aceptar mi invitación",
        f"{IF}El enlace vale 24 horas. Si caduca, pide a {X} que vuelva a enviar la invitación desde la app. {END}Si no esperabas esta invitación, puedes ignorar este correo."),
}
T["3-convite"] = ("Invite user", "lang_convite", {l: (s, page(l, t, body, btn(l, b), a)) for l, (s, t, body, b, a) in INV.items()})
simple("4-link-de-entrada", "Magic link", "lang", {
 "pt": ("Seu link para entrar no Tank You", "Entre no Tank You", f"Oi, Aquarista! Toque no botão abaixo para entrar no Tank You com o e-mail {E}. O link vale por pouco tempo e só funciona uma vez.", "Entrar no meu aquário", "Se você não pediu para entrar, pode ignorar este e-mail."),
 "en": ("Your link to sign in to Tank You", "Sign in to Tank You", f"Hi, Reefer! Tap the button below to sign in to Tank You with the email {E}. The link is valid for a short time and only works once.", "Open my tank", "If you didn't ask to sign in, you can ignore this email."),
 "es": ("Tu enlace para entrar en Tank You", "Entra en Tank You", f"¡Hola, Acuarista! Toca el botón de abajo para entrar en Tank You con el correo {E}. El enlace vale poco tiempo y solo funciona una vez.", "Entrar en mi acuario", "Si no has pedido entrar, puedes ignorar este correo."),
})
simple("5-troca-de-email", "Change email address", "lang", {
 "pt": ("Confirme seu novo e-mail no Tank You", "Confirme seu novo e-mail", f"Oi, Aquarista! Você pediu para trocar o e-mail da sua conta no Tank You de {E} para {N}. Toque no botão abaixo para confirmar a troca.", "Confirmar meu novo e-mail", "Se você não pediu a troca, pode ignorar este e-mail. O e-mail da sua conta continua o mesmo."),
 "en": ("Confirm your new email on Tank You", "Confirm your new email", f"Hi, Reefer! You asked to change your Tank You account email from {E} to {N}. Tap the button below to confirm the change.", "Confirm my new email", "If you didn't ask for this change, you can ignore this email. Your account email stays the same."),
 "es": ("Confirma tu nuevo correo en Tank You", "Confirma tu nuevo correo", f"¡Hola, Acuarista! Has pedido cambiar el correo de tu cuenta de Tank You de {E} a {N}. Toca el botón de abajo para confirmar el cambio.", "Confirmar mi nuevo correo", "Si no has pedido el cambio, puedes ignorar este correo. El correo de tu cuenta sigue siendo el mismo."),
})
simple("6-codigo-de-confirmacao", "Reauthentication", "lang", {
 "pt": ("Seu código de confirmação do Tank You", "Seu código de confirmação", "Oi, Aquarista! Use o código abaixo no Tank You para confirmar que é você antes de continuar.", "", "Se você não pediu este código, pode ignorar este e-mail."),
 "en": ("Your Tank You confirmation code", "Your confirmation code", "Hi, Reefer! Use the code below in Tank You to confirm it's you before you continue.", "", "If you didn't ask for this code, you can ignore this email."),
 "es": ("Tu código de confirmación de Tank You", "Tu código de confirmación", "¡Hola, Acuarista! Usa el código de abajo en Tank You para confirmar que eres tú antes de continuar.", "", "Si no has pedido este código, puedes ignorar este correo."),
}, code=True)

if __name__ == "__main__":
    lista = []
    for name, (sb, key, v) in T.items():
        subj = pick(key, {l: s for l, (s, h) in v.items()})
        assert len(subj) <= 255, name + ": assunto passa de 255 caracteres (limite da Supabase)"
        open(os.path.join(HERE, name + ".assunto.txt"), "w").write(subj + "\n")
        open(os.path.join(HERE, name + ".html"), "w").write(pick(key, {l: h for l, (s, h) in v.items()}) + "\n")
        lista.append(f"{name}: Supabase > Authentication > Emails > {sb}")
    open(os.path.join(HERE, "LEIA-ME.txt"), "w").write(
        "Modelos de e-mail do Tank You em português, inglês e espanhol (gerados por gerar.py).\n"
        "Para cada modelo: copie <modelo>.assunto.txt no campo Subject e <modelo>.html no corpo (Source).\n"
        "O idioma vem da conta (lang); no convite, do idioma de quem convidou (lang_convite). Sem idioma, vai em português.\n\n"
        + "\n".join(lista) + "\n")
