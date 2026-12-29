import { checkBotId } from 'botid/server'
import { htmlOf, subjectOf, textOf, type Message } from './_email.js'
import { isTopic } from './_topics.js'

/**
 * The gate in front of the inbox. Vercel BotID turns bots away without showing
 * anybody a puzzle; after that come limits on length, links and frequency.
 *
 * With RESEND_API_KEY and CONTACT_TO set in Vercel the message is sent from here
 * as a designed email. Without them the answer is `sent: false`, and the form
 * hands the checked message to Formspree itself.
 */
const MAX_PER_HOUR = 3
const HOUR = 60 * 60 * 1000
/* kept in memory, so a new instance starts from zero: a speed bump, not a wall */
const recent = new Map<string, number[]>()

const answer = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

const oneLine = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : ''

function read(body: unknown): Message | null {
  if (typeof body !== 'object' || body === null) return null
  const b = body as Record<string, unknown>
  const name = oneLine(b.name, 100)
  const email = oneLine(b.email, 200)
  const message = typeof b.message === 'string' ? b.message.trim() : ''
  if (!name || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return null
  if (message.length < 10 || message.length > 5000) return null
  return { name, email, topic: isTopic(b.topic) ? b.topic : 'other', message, lang: b.lang === 'de' ? 'de' : 'en' }
}

function tooMany(ip: string): boolean {
  const now = Date.now()
  if (recent.size > 5000) recent.clear()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < HOUR)
  if (times.length >= MAX_PER_HOUR) return true
  recent.set(ip, [...times, now])
  return false
}

async function isBot(): Promise<boolean> {
  try {
    return (await checkBotId({ advancedOptions: { checkLevel: 'basic' } })).isBot
  } catch (error) {
    /* the check itself is down: better one spam message than a lost job offer */
    console.error('BotID check failed', error)
    return false
  }
}

export async function POST(request: Request): Promise<Response> {
  /* the logs say what happened, never who wrote or what */
  if (await isBot()) {
    console.log('contact: blocked')
    return answer(403, { error: 'blocked' })
  }

  const body: unknown = await request.json().catch(() => null)
  /* the field nobody can see was filled in: let the bot think it worked */
  if ((body as { trap?: unknown } | null)?.trap) return answer(200, { sent: true })

  const message = read(body)
  if (!message) return answer(400, { error: 'invalid' })
  if ((message.message.match(/https?:\/\/|www\./gi) ?? []).length > 3) return answer(400, { error: 'links' })
  if (tooMany(request.headers.get('x-real-ip') ?? 'unknown')) return answer(429, { error: 'limit' })

  const key = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO
  if (!key || !to) {
    console.log('contact: passed on to Formspree')
    return answer(200, { sent: false })
  }

  const sentAt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date())
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM ?? 'Portfolio <onboarding@resend.dev>',
      to: [to],
      reply_to: message.email,
      subject: subjectOf(message),
      html: htmlOf(message, sentAt),
      text: textOf(message, sentAt),
    }),
  }).catch(() => null)
  if (!res?.ok) {
    console.error('Resend did not accept the message', res?.status)
    return answer(200, { sent: false })
  }
  console.log('contact: sent')
  return answer(200, { sent: true })
}
