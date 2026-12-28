import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react'
import { Send } from 'lucide-react'
import MaskedLines from '../components/ui/MaskedLines'
import RollLink from '../components/ui/RollLink'
import { LinkedinMark } from '../components/ui/BrandIcons'
import PrivacyNotice from '../components/ui/PrivacyNotice'
import { CONTACT_ENDPOINT, PROFILE } from '../data/profile'

/**
 * Footer — contact: headline, message form and where to find me.
 */
export default function Footer() {
  const [now, setNow] = useState(() => new Date())

  /* live clock — Chemnitz runs on Europe/Berlin */
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now)

  /* contact form — posts to CONTACT_ENDPOINT (Formspree); LinkedIn is the
     fallback if a submission fails. */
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
          source: 'portfolio',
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
    <footer
      id="contact"
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pb-10 pt-[16vh] md:px-10"
    >
      {/* CTA */}
      <div>
        <span className="eyebrow">contact</span>
        <MaskedLines
          as="h2"
          start="top 86%"
          lines={["Let's Build", 'Something Great.']}
          className="display-xl mt-6"
        />
        <p className="mt-6 max-w-[46ch] text-[1.05rem] leading-relaxed text-muted">
          {PROFILE.openTo}: software developer, software engineer or IT specialist.
        </p>
      </div>

      {/* info grid — located / socials / direct-message form */}
      <div className="mt-[7vh] grid gap-10 border-t border-line pt-8 md:grid-cols-4">
        <div>
          <span className="eyebrow">located</span>
          <p className="mt-3 text-[0.95rem] font-semibold">Chemnitz, Germany</p>
          <p className="eyebrow mt-1">{PROFILE.timezone}</p>
          <p
            className="mt-2 font-mono text-[1.15rem] font-bold tracking-tight"
            style={{ color: 'var(--c-accent-ink)', fontVariantNumeric: 'tabular-nums' }}
          >
            {timeStr}
          </p>
        </div>

        <div>
          <span className="eyebrow">elsewhere</span>
          <div className="mt-3 flex flex-col items-start gap-2">
            <RollLink
              label="GitHub"
              href="https://github.com/TanvirHasanHridoy/"
              target="_blank"
              rel="noreferrer"
              className="text-[0.95rem] font-semibold"
            />
            <RollLink
              label="LinkedIn"
              href="https://www.linkedin.com/in/th-hridoy/"
              target="_blank"
              rel="noreferrer"
              className="text-[0.95rem] font-semibold"
            />
          </div>
          <span className="eyebrow mt-6 hidden md:block">© 2026 S M Tanvir Hasan Hridoy</span>
        </div>

        {/* direct-message form — first on phones */}
        <div className="max-md:order-first md:col-span-2">
          <span className="eyebrow">direct message</span>
          <div
            className="mt-3 rounded-[20px] border border-line p-5 md:p-6"
            style={{
              background: 'color-mix(in srgb, var(--c-bg) 74%, transparent)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <form onSubmit={onFormSubmit} className="grid gap-3.5">
              {/* honeypot: visually hidden, never tabbable */}
              <label
                aria-hidden="true"
                className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
              >
                <span>Website</span>
                <input
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                />
              </label>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="grid gap-2">
                  <span className="eyebrow">name</span>
                  <input
                    name="name"
                    required
                    value={form.name}
                    onChange={setField('name')}
                    autoComplete="name"
                    placeholder="Your name"
                    className="field"
                  />
                </label>
                <label className="grid gap-2">
                  <span className="eyebrow">email</span>
                  <input
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={setField('email')}
                    autoComplete="email"
                    placeholder="you@company.com"
                    className="field"
                  />
                </label>
              </div>
              <label className="grid gap-2">
                <span className="eyebrow">message</span>
                <textarea
                  name="message"
                  required
                  rows={4}
                  value={form.message}
                  onChange={setField('message')}
                  placeholder="What should we build together?"
                  className="field resize-none"
                />
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={!inboxReady || status === 'sending'}
                  data-cursor={inboxReady ? 'SEND' : undefined}
                  data-cursor-variant="magnetic"
                  className="pill btn-solid !py-3.5 !text-[0.9rem] !px-6 disabled:!opacity-40"
                >
                  {status === 'sending' ? 'Sending…' : 'Send message'}
                  <Send size={15} />
                </button>
                {(!inboxReady || status === 'error') && (
                  <a
                    href={PROFILE.links.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN"
                    data-cursor-variant="magnetic"
                    className="pill !px-5 !py-3.5 !text-[0.9rem]"
                  >
                    Message on LinkedIn
                    <LinkedinMark />
                  </a>
                )}
                <span className="eyebrow" role="status" aria-live="polite">
                  {!inboxReady
                    ? 'the form is offline — LinkedIn reaches me directly.'
                    : status === 'sending'
                      ? 'sending your message…'
                      : status === 'sent'
                        ? 'message received — thanks for reaching out.'
                        : status === 'error'
                          ? 'could not send — please message me on LinkedIn instead.'
                          : 'goes straight to my inbox.'}
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* mobile legal line — the socials column carries it on md+ */}
      <span className="eyebrow mt-8 md:hidden">© 2026 S M Tanvir Hasan Hridoy</span>

      <PrivacyNotice />
    </footer>
  )
}
