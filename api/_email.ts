import { TOPICS, type Topic } from './_topics.js'

/** The message as it arrives in the inbox: a designed HTML mail and its plain-text twin.
    The topic decides the colour, so the kind of message is clear at a glance. */
export interface Message {
  name: string
  email: string
  topic: Topic
  message: string
  lang: 'en' | 'de'
}

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** from the inbox owner's side "my work" is "your work" */
const headline = (topic: Topic) => TOPICS[topic].en.replace('my work', 'your work')

export const subjectOf = ({ name, topic }: Message) => `${headline(topic)}: ${name}`

export function textOf({ name, email, topic, message, lang }: Message, sentAt: string): string {
  return `${headline(topic)}\n\n${message}\n\n--\n${name}\n${email}\n${sentAt}, ${lang === 'de' ? 'German' : 'English'} page\n\nReply to this email to answer ${name}.`
}

const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean)
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return picked.map((w) => [...w][0]).join('').toUpperCase()
}

export function htmlOf(m: Message, sentAt: string): string {
  const { color, ink, tint } = TOPICS[m.topic]
  const name = escape(m.name)
  const email = escape(m.email)
  const mail = `mailto:${encodeURIComponent(m.email)}`
  const reply = escape(`${mail}?subject=${encodeURIComponent(`Re: ${m.lang === 'de' ? 'Ihre Nachricht an' : 'Your message to'} S M Tanvir Hasan Hridoy`)}`)
  const font = "font-family:'Plus Jakarta Sans','Google Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif;"
  const table = '<table role="presentation" cellpadding="0" cellspacing="0" border="0"'
  /* tables, inline styles and `bgcolor`: that is what Gmail and Outlook render reliably */
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escape(subjectOf(m))}</title></head>
<body style="margin:0;padding:0;background:${tint}">
<div style="display:none;max-height:0;overflow:hidden">${escape(m.message.slice(0, 140))}</div>
${table} width="100%" bgcolor="${tint}" style="background:${tint}"><tr><td align="center" style="padding:32px 12px">
${table} width="100%" style="max-width:600px;border-radius:24px;overflow:hidden;background:#ffffff" bgcolor="#ffffff">

<tr><td bgcolor="${color}" style="background:${color};padding:36px 32px 34px">
<p style="${font}margin:0 0 40px;font-size:14px;line-height:1.4;font-weight:600;color:${ink}">devhridoy.site</p>
<h1 style="${font}margin:0;font-size:38px;line-height:1.08;letter-spacing:-1px;font-weight:800;color:${ink}">${escape(headline(m.topic))}</h1>
</td></tr>

<tr><td style="padding:28px 32px 0">
${table} width="100%"><tr>
<td width="52" valign="middle" style="width:52px">${table}><tr><td width="52" height="52" align="center" valign="middle" bgcolor="${color}" style="${font}width:52px;height:52px;border-radius:26px;background:${color};font-size:18px;font-weight:700;color:${ink}">${escape(initials(m.name))}</td></tr></table></td>
<td valign="middle" style="${font}padding-left:16px;font-size:15px;line-height:1.45;color:#0a0a0e;word-break:break-word"><strong style="font-size:18px">${name}</strong><br><a href="${mail}" style="color:#4b4d5e;text-decoration:none">${email}</a></td>
</tr></table>
</td></tr>

<tr><td style="${font}padding:26px 32px 4px;font-size:17px;line-height:1.65;color:#0a0a0e;word-break:break-word">${escape(m.message).replace(/\r?\n/g, '<br>')}</td></tr>

<tr><td style="padding:26px 32px 36px">
${table}><tr><td bgcolor="${color}" style="border-radius:999px;background:${color}"><a href="${reply}" style="${font}display:inline-block;padding:16px 30px;font-size:16px;font-weight:700;color:${ink};text-decoration:none">Reply to ${name}</a></td></tr></table>
</td></tr>
</table>

<p style="${font}margin:20px 0 0;font-size:13px;line-height:1.6;color:#4b4d5e">${escape(sentAt)}<br>Written on the ${m.lang === 'de' ? 'German' : 'English'} version of your portfolio</p>
</td></tr></table>
</body></html>`
}
