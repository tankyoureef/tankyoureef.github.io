import sys
BTN = '''<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td align="center">
<a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#0b7f95;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:14px 28px;border-radius:12px;">§BTN§</a>
</td></tr></table>
<p style="margin:22px 0 0 0;font-size:13px;line-height:1.5;color:#4e6478;">Se o botão não abrir, copie este link no navegador:<br><a href="{{ .ConfirmationURL }}" style="color:#0b7f95;word-break:break-all;">{{ .ConfirmationURL }}</a></p>
'''
CODE = '''<div style="text-align:center;margin:0 0 6px 0;"><span style="display:inline-block;background:#f1f7fa;border:1px solid #d5e3ec;border-radius:12px;padding:12px 22px;font-family:'Courier New',monospace;font-size:26px;font-weight:700;letter-spacing:6px;color:#0a1a2a;">{{ .Token }}</span></div>
'''
ICON="https://alvarodsz.github.io/TankYou/icons/icon-v3-192.png"
def page(title, intro, btn, after, code=False):
    mid = CODE if code else BTN.replace('§BTN§', btn)
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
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
<p style="margin:0 0 22px 0;font-size:15px;line-height:1.55;color:#0a1a2a;">{intro}</p>
{mid}<p style="margin:14px 0 0 0;font-size:13px;line-height:1.5;color:#4e6478;">{after}</p>
</td></tr>
<tr><td align="center" style="padding:18px 0 0 0;font-family:'DM Sans',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#4e6478;">Você recebeu este e-mail porque ele foi usado no <a href="{{{{ .SiteURL }}}}" style="color:#4e6478;">Tank You</a>.</td></tr>
</table>
</td></tr></table>
</body></html>
'''

E=[
 ("1-confirmar-cadastro","Confirm sign up","Confirme seu cadastro no Tank You","Falta só confirmar seu e-mail",
  "Oi, Aquarista! Você criou uma conta no Tank You com o e-mail <strong>{{ .Email }}</strong>. Toque no botão abaixo para confirmar e começar a acompanhar o seu aquário.",
  "Confirmar meu e-mail","Se você não criou essa conta, pode ignorar este e-mail.",False),
 ("2-nova-senha","Reset password","Crie uma nova senha no Tank You","Vamos criar uma nova senha",
  "Oi, Aquarista! Recebemos um pedido para trocar a senha da conta <strong>{{ .Email }}</strong> no Tank You. Toque no botão abaixo para escolher a nova senha.",
  "Criar minha nova senha","Se você não pediu a troca, pode ignorar este e-mail. A sua senha continua a mesma.",False),
 ("3-convite","Invite user","Você recebeu um convite para o Tank You","Tem um aquário esperando por você",
  "Oi, Aquarista! Você recebeu um convite para usar o Tank You com o e-mail <strong>{{ .Email }}</strong>. Toque no botão abaixo para aceitar e criar sua conta.",
  "Aceitar meu convite","Se você não esperava este convite, pode ignorar este e-mail.",False),
 ("4-link-de-entrada","Magic link or OTP","Seu link para entrar no Tank You","Entre no Tank You",
  "Oi, Aquarista! Toque no botão abaixo para entrar no Tank You com o e-mail <strong>{{ .Email }}</strong>. O link vale por pouco tempo e só funciona uma vez.",
  "Entrar no meu aquário","Se você não pediu para entrar, pode ignorar este e-mail.",False),
 ("5-troca-de-email","Change email address","Confirme seu novo e-mail no Tank You","Confirme seu novo e-mail",
  "Oi, Aquarista! Você pediu para trocar o e-mail da sua conta no Tank You de <strong>{{ .Email }}</strong> para <strong>{{ .NewEmail }}</strong>. Toque no botão abaixo para confirmar a troca.",
  "Confirmar meu novo e-mail","Se você não pediu a troca, pode ignorar este e-mail. O e-mail da sua conta continua o mesmo.",False),
 ("6-codigo-de-confirmacao","Reauthentication","Seu código de confirmação do Tank You","Seu código de confirmação",
  "Oi, Aquarista! Use o código abaixo no Tank You para confirmar que é você antes de continuar.",
  "","Se você não pediu este código, pode ignorar este e-mail.",True),
]
import json
json.dump([(a,b,c) for a,b,c,*_ in E],open('lista.json','w'),ensure_ascii=False)
for f,tpl,subj,t,i,b,a,c in E:
    open(f+'.txt','w').write(page(t,i,b,a,code=c))
