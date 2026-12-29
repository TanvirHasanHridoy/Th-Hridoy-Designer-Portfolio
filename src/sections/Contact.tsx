import { useEffect, useRef, useState, type FormEvent, type ChangeEvent } from 'react'
import { ArrowUpRight, Check, ChevronDown, LoaderCircle, Send, TriangleAlert } from 'lucide-react'
import { LinkedinMark } from '../components/ui/BrandIcons'
import { PROFILE } from '../data/profile'
import { useCopy, useHref, useLang } from '../i18n'
import { TOPIC_KEYS, TOPICS } from '../../api/_topics'
import { prepareGuard, sendMessage, type MessageForm, type SendProblem } from '../utils/sendMessage'

const EMPTY: MessageForm = { name: '', email: '', topic: '', message: '' }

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

  /* checked by api/contact.ts first (see utils/sendMessage.ts); LinkedIn is the
     fallback, also without JavaScript, when `.contact-form` is hidden. */
  const [form, setForm] = useState<MessageForm>(EMPTY)
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | SendProblem>('idle')
  const problem = status !== 'idle' && status !== 'sending' && status !== 'sent' ? status : null
  const sentRef = useRef<HTMLHeadingElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const again = useRef(false)

  const setField =
    (key: keyof MessageForm) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      if (problem) setStatus('idle')
    }

  const onFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setStatus((await sendMessage(form, trap, lang)) ?? 'sent')
  }

  /* the confirmation replaces the form: move there, and back for another one */
  useEffect(() => {
    if (status === 'sent') sentRef.current?.focus()
    else if (again.current) {
      again.current = false
      nameRef.current?.focus()
    }
  }, [status])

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

        {status === 'sent' && (
          <div className="message-sent no-print md:col-span-7">
            <span className="message-sent-mark" aria-hidden>
              <Check size={34} strokeWidth={3} />
            </span>
            <h3 ref={sentRef} tabIndex={-1} className="display-lg outline-none">
              {t.sentTitle}
            </h3>
            <p className="max-w-[44ch] text-[1.05rem] leading-relaxed">
              {t.sentText(form.name.trim())} <strong className="break-words">{form.email.trim()}</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                again.current = true
                setForm((f) => ({ ...f, topic: '', message: '' }))
                setStatus('idle')
              }}
              className="pill btn-ghost !px-5 !py-3.5"
            >
              {t.sentAgain}
            </button>
          </div>
        )}
        <p className="contact-no-js no-print text-[1.05rem] md:col-span-7">
          {t.noScript}{' '}
          <a href={PROFILE.links.linkedin} className="underline underline-offset-4">
            LinkedIn
          </a>
          .
        </p>
        <form
          hidden={status === 'sent'}
          onSubmit={onFormSubmit}
          onFocus={() => void prepareGuard()}
          /* does nothing if sent before the page is running, instead of putting the text in the address */
          method="dialog"
          className="contact-form no-print content-start gap-4 not-[[hidden]]:grid md:col-span-7"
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
                ref={nameRef}
                name="name"
                required
                maxLength={100}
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
                maxLength={200}
                value={form.email}
                onChange={setField('email')}
                autoComplete="email"
                placeholder={t.emailPlaceholder}
                className="field"
              />
            </label>
          </div>
          <label className="grid gap-2 text-[0.95rem] font-semibold">
            {t.topic}
            {/* the dot is the colour the email will have */}
            <span className="topic-field">
              <span
                aria-hidden
                className="topic-dot"
                style={form.topic ? { background: TOPICS[form.topic].color } : undefined}
              />
              <select
                name="topic"
                required
                value={form.topic}
                onChange={setField('topic')}
                className="field"
                data-empty={form.topic ? undefined : ''}
              >
                <option value="" disabled>
                  {t.topicPlaceholder}
                </option>
                {TOPIC_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {TOPICS[key][lang]}
                  </option>
                ))}
              </select>
              <ChevronDown size={20} aria-hidden />
            </span>
          </label>
          <label className="grid gap-2 text-[0.95rem] font-semibold">
            {t.message}
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={form.message}
              onChange={setField('message')}
              placeholder={t.messagePlaceholder}
              className="field resize-none"
            />
          </label>
          {problem && (
            <p role="alert" className="flex items-start gap-3 rounded-[14px] bg-white p-4 text-[0.95rem] font-semibold text-black">
              <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
              {t.problems[problem]}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              aria-disabled={status === 'sending'}
              className="pill btn-white !px-6 !py-4 !text-[0.95rem]"
            >
              {status === 'sending' ? t.sending : t.send}
              {status === 'sending' ? (
                <LoaderCircle size={16} className="animate-spin" aria-hidden />
              ) : (
                <Send size={16} aria-hidden />
              )}
            </button>
            {(problem === 'error' || problem === 'blocked' || problem === 'limit') && (
              <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className="pill btn-ghost !px-5 !py-4">
                {t.linkedin}
                <LinkedinMark aria-hidden />
              </a>
            )}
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
