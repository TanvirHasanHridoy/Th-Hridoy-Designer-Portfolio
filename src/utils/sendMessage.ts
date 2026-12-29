import { CONTACT_GATE } from '../data/profile'
import type { Topic } from '../../api/_topics'
import type { Lang } from '../routes'

export interface MessageForm {
  name: string
  email: string
  topic: Topic | ''
  message: string
}
export type SendProblem = 'blocked' | 'invalid' | 'links' | 'limit' | 'error'

/** An ad blocker can stop the bot check from loading, and its request then waits
    forever. After this long the visitor is told that it did not work. */
const GATE_MS = 15000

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
  const data = {
    topic: form.topic || 'other',
    name: form.name.trim(),
    email: form.email.trim(),
    message: form.message.trim(),
    trap,
    lang,
  }
  const giveUp = new AbortController()
  let timer = 0
  const res = await Promise.race([
    prepareGuard()
      .then(() =>
        fetch(CONTACT_GATE, {
          signal: giveUp.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        }),
      )
      .catch(() => null),
    new Promise<null>((resolve) => {
      timer = window.setTimeout(() => resolve(null), GATE_MS)
    }),
  ])
  window.clearTimeout(timer)
  /* too late now: it must not go out after the visitor was told it didn't */
  if (!res) giveUp.abort()
  const reply = (await res?.json().catch(() => null)) as { sent?: boolean; error?: SendProblem } | null | undefined
  return res?.ok && reply?.sent ? null : (reply?.error ?? 'error')
}
