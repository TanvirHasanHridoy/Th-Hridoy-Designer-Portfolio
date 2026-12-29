import { CONTACT_ENDPOINT, CONTACT_GATE } from '../data/profile'
import { TOPICS, type Topic } from '../../api/_topics'
import type { Lang } from '../routes'

export interface MessageForm {
  name: string
  email: string
  topic: Topic | ''
  message: string
}
export type SendProblem = 'blocked' | 'invalid' | 'links' | 'limit' | 'error'

/** An ad blocker can stop the bot check from loading, and its request then waits
    forever. After this long the message goes the other way. */
const GATE_MS = 8000

let guard: Promise<void> | null = null

/** Loads the invisible bot check. Called once somebody starts filling in the
    form, so visitors who only read the page never meet it. */
export function prepareGuard(): Promise<void> {
  guard ??= import('botid/client/core')
    .then(({ initBotId }) =>
      initBotId({
        protect: [{ path: CONTACT_GATE, method: 'POST', advancedOptions: { checkLevel: 'basic' } }],
      }),
    )
    .catch(() => undefined)
  return guard
}

/** Sends the message; resolves to null when it went through, else to the reason. */
export async function sendMessage(form: MessageForm, trap: string, lang: Lang): Promise<SendProblem | null> {
  const topic = form.topic || 'other'
  const data = { topic, name: form.name.trim(), email: form.email.trim(), message: form.message.trim() }
  const post = (url: string, body: object, signal?: AbortSignal) =>
    fetch(url, {
      signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })

  const giveUp = new AbortController()
  let timer = 0
  const checked = await Promise.race([
    prepareGuard()
      .then(() => post(CONTACT_GATE, { ...data, trap, lang }, giveUp.signal))
      .catch(() => null),
    new Promise<null>((resolve) => {
      timer = window.setTimeout(() => resolve(null), GATE_MS)
    }),
  ])
  window.clearTimeout(timer)
  /* too late now: it must not send the same message a second time */
  if (!checked) giveUp.abort()
  if (checked && checked.status < 500 && checked.status !== 404) {
    const reply = (await checked.json().catch(() => null)) as { sent?: boolean; error?: SendProblem } | null
    if (!checked.ok) return reply?.error ?? 'error'
    if (reply?.sent) return null
  }

  /* checked, but not sent from our side (or the check is down): Formspree delivers it */
  if (trap || !CONTACT_ENDPOINT) return trap ? null : 'error'
  const res = await post(CONTACT_ENDPOINT, {
    topic: TOPICS[topic].en,
    name: data.name,
    email: data.email,
    message: data.message,
    page: lang === 'de' ? 'German version' : 'English version',
    _subject: `${TOPICS[topic].en}: ${data.name}`,
  }).catch(() => null)
  return res?.ok ? null : 'error'
}
