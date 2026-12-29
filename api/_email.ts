/** The message as it arrives in the inbox: a clean HTML mail and its plain-text twin. */
export interface Message {
  name: string
  email: string
  message: string
  lang: 'en' | 'de'
}

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const subjectOf = ({ name }: Message) => `New message from ${name}`

export function textOf({ name, email, message, lang }: Message, sentAt: string): string {
  return `${message}\n\n--\n${name}\n${email}\n${sentAt}, ${lang === 'de' ? 'German' : 'English'} page\n\nReply to this email to answer ${name}.`
}

export function htmlOf(m: Message, sentAt: string): string {
  const name = escape(m.name)
  const email = escape(m.email)
  const reply = escape(
    `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(m.lang === 'de' ? 'Ihre Nachricht über devhridoy.site' : 'Your message on devhridoy.site')}`,
  )
  const font = "font-family:'Plus Jakarta Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif;"
  const row = (label: string, value: string) =>
    `<tr><td style="${font}padding:6px 16px 6px 0;font-size:14px;color:#5b5c6b;white-space:nowrap;vertical-align:top">${label}</td><td style="${font}padding:6px 0;font-size:14px;color:#0a0a0e;word-break:break-word">${value}</td></tr>`
  /* tables and inline styles: that is what Gmail and Outlook render reliably */
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(subjectOf(m))}</title></head>
<body style="margin:0;padding:0;background:#f0f1fa">
<div style="display:none;max-height:0;overflow:hidden">${escape(m.message.slice(0, 140))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f1fa"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#1a2ffb;padding:28px 32px">
<p style="${font}margin:0 0 6px;font-size:14px;color:#ffffff">New message from your portfolio</p>
<h1 style="${font}margin:0;font-size:28px;line-height:1.2;font-weight:700;color:#ffffff;word-break:break-word">${name}</h1>
</td></tr>
<tr><td style="${font}padding:28px 32px 8px;font-size:17px;line-height:1.6;color:#0a0a0e;word-break:break-word">${escape(m.message).replace(/\r?\n/g, '<br>')}</td></tr>
<tr><td style="padding:20px 32px 28px"><a href="${reply}" style="${font}display:inline-block;background:#1a2ffb;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:14px 24px;border-radius:999px">Reply to ${name}</a></td></tr>
<tr><td style="padding:16px 32px 24px;border-top:1px solid #e1e3f2"><table role="presentation" cellpadding="0" cellspacing="0">
${row('Email', `<a href="mailto:${encodeURIComponent(m.email)}" style="color:#1a2ffb">${email}</a>`)}
${row('Sent', escape(sentAt))}
${row('Page', m.lang === 'de' ? 'German version' : 'English version')}
</table></td></tr>
</table>
<p style="${font}margin:16px 0 0;font-size:13px;color:#5b5c6b">Sent with the contact form on devhridoy.site</p>
</td></tr></table>
</body></html>`
}
