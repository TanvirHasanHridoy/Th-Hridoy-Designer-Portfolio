import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react'
import { ArrowUpRight, Send } from 'lucide-react'
import { LinkedinMark } from '../components/ui/BrandIcons'
import { CONTACT_ENDPOINT, PROFILE } from '../data/profile'
import { useCopy, useHref, useLang } from '../i18n'

/** live clock — Chemnitz runs on Europe/Berlin; appears once the page is running */
function LocalTime() {
  const t = useCopy().contact
  const lang = useLang()
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 10_000)
    return () => window.clearInterval(id)
  }, [])
  if (!now) return null
  const time = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now)
  return <p className="mt-1 text-[0.95rem] tabular-nums">{t.localTime(time)}</p>
}

/** Contact — message form and where to find me, on cobalt in both themes. */
export default function Contact() {
  const copy = useCopy()
  const t = copy.contact
  const href = useHref()
  const lang = useLang()

  /* posts to CONTACT_ENDPOINT (Formspree); LinkedIn is the fallback if a
     submission fails. Without JavaScript the form posts there directly. */
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const inboxReady = CONTACT_ENDPOINT.length > 0

  const setField =
    (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      if (status !== 'idle' && status !== 'sending') setStatus('idle')
    }

  const onFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!inboxReady || status === 'sending') return
    /* honeypot — silently accept without forwarding obvious bots */
    if (trap) {
      setStatus('sent')
      return
    }
    setStatus('sending')
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
          _subject: `Portfolio inquiry — ${form.name.trim() || 'someone from the site'}`,
          source: `portfolio (${lang})`,
        }),
      })
      if (!res.ok) throw new Error(`Contact endpoint returned ${res.status}`)
      setForm({ name: '', email: '', message: '' })
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contact" className="on-cobalt page-x relative z-10 pb-[8vh] pt-[12vh]">
      <div className="grid gap-x-16 gap-y-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <h2 className="display-xl">{t.title}</h2>
          <p className="mt-6 max-w-[42ch] text-[1.05rem] leading-relaxed">{t.text}</p>

          <div className="mt-10 grid grid-cols-2 gap-6 text-[0.95rem] max-md:hidden">
            <Elsewhere />
          </div>
        </div>

        <form
          onSubmit={onFormSubmit}
          action={CONTACT_ENDPOINT}
          method="POST"
          className="no-print grid content-start gap-4 md:col-span-7"
        >
          {/* honeypot: visually hidden, never tabbable */}
          <label aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
            <span>{t.trap}</span>
            <input
              name="_gotcha"
              tabIndex={-1}
              autoComplete="off"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-[0.95rem] font-semibold">
              {t.name}
              <input
                name="name"
                required
                value={form.name}
                onChange={setField('name')}
                autoComplete="name"
                placeholder={t.namePlaceholder}
                className="field"
              />
            </label>
            <label className="grid gap-2 text-[0.95rem] font-semibold">
              {t.email}
              <input
                name="email"
                type="email"
                required
                value={form.email}
                onChange={setField('email')}
                autoComplete="email"
                placeholder={t.emailPlaceholder}
                className="field"
              />
            </label>
          </div>
          <label className="grid gap-2 text-[0.95rem] font-semibold">
            {t.message}
            <textarea
              name="message"
              required
              rows={5}
              value={form.message}
              onChange={setField('message')}
              placeholder={t.messagePlaceholder}
              className="field resize-none"
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!inboxReady || status === 'sending'}
              className="pill btn-white !px-6 !py-4 !text-[0.95rem] disabled:opacity-60"
            >
              {status === 'sending' ? t.sending : t.send}
              <Send size={16} aria-hidden />
            </button>
            {(!inboxReady || status === 'error') && (
              <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className="pill btn-ghost !px-5 !py-4">
                {t.linkedin}
                <LinkedinMark aria-hidden />
              </a>
            )}
            <span className="text-[0.95rem]" role="status">
              {inboxReady ? t.status[status] : t.status.offline}
            </span>
          </div>
          <p className="text-[0.9rem]">
            {t.privacy}{' '}
            <a href={href('privacy')} className="underline underline-offset-4">
              {t.privacyLink}
            </a>
            .
          </p>
        </form>

        <div className="grid grid-cols-2 gap-6 text-[0.95rem] md:hidden">
          <Elsewhere />
        </div>
      </div>
    </section>
  )
}

function Elsewhere() {
  const copy = useCopy()
  const link = 'flex w-fit items-center gap-1.5 py-1 font-semibold underline-offset-4 hover:underline'
  return (
    <>
      <div>
        <h3>{copy.contact.basedIn}</h3>
        <p className="mt-1 font-semibold">{copy.place}</p>
        <LocalTime />
      </div>
      <div>
        <h3>{copy.contact.elsewhere}</h3>
        <a href={PROFILE.links.github} target="_blank" rel="noreferrer" className={link}>
          GitHub <ArrowUpRight size={14} aria-hidden />
        </a>
        <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className={link}>
          LinkedIn <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </>
  )
}
