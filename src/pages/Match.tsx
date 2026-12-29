import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import Shell from '../components/layout/Shell'
import { useCopy, useHref, useLang } from '../i18n'
import { findSkills, type Found } from '../match/skills'

/** Compares a pasted job ad with the skills shown on this site. Nothing leaves the page. */
export default function Match() {
  const t = useCopy().match
  const lang = useLang()
  const href = useHref()
  const [ad, setAd] = useState('')
  const [result, setResult] = useState<Found[] | null>(null)
  const [error, setError] = useState('')
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const resultRef = useRef<HTMLHeadingElement>(null)

  const compare = (e: FormEvent) => {
    e.preventDefault()
    if (!ad.trim()) {
      setError(t.needText)
      setResult(null)
      fieldRef.current?.focus()
      return
    }
    const found = findSkills(ad, lang)
    setError(found.length ? '' : t.empty)
    setResult(found.length ? found : null)
    if (found.length) requestAnimationFrame(() => resultRef.current?.focus())
  }

  const shown = result?.filter((s) => s.seen.length) ?? []
  const near = result?.filter((s) => !s.seen.length && s.near) ?? []
  const missing = result?.filter((s) => !s.seen.length && !s.near) ?? []

  return (
    <Shell>
      <div className="page-x pb-24 pt-32">
        <h1 className="display-xl max-w-[16ch]">{t.title}</h1>
        <p className="mt-5 max-w-[60ch] text-[1.05rem] leading-relaxed">{t.intro}</p>

        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {/* no action: without JavaScript there is no form at all */}
            <form onSubmit={compare} className="needs-js" noValidate>
              <label htmlFor="ad" className="text-[0.95rem] font-semibold">
                {t.label}
              </label>
              <textarea
                ref={fieldRef}
                id="ad"
                rows={11}
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder={t.placeholder}
                autoComplete="off"
                spellCheck={false}
                aria-describedby="ad-status"
                aria-invalid={!!error && !ad.trim()}
                className="field mt-2 resize-y"
              />
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button type="submit" className="pill btn-solid !px-6 !py-4 !text-[0.95rem]">
                  {t.button}
                </button>
                {ad && (
                  <button
                    type="button"
                    onClick={() => {
                      setAd('')
                      setResult(null)
                      setError('')
                      fieldRef.current?.focus()
                    }}
                    className="pill !px-6 !py-4 !text-[0.95rem]"
                  >
                    {t.clear}
                  </button>
                )}
              </div>
              <p id="ad-status" role="status" className="mt-4 font-semibold">
                {error}
              </p>
            </form>

            {result && (
              <section className="mt-6">
                <h2 ref={resultRef} tabIndex={-1} className="display-md outline-none">
                  {result.length === 1 ? t.resultOne(shown.length) : t.result(shown.length, result.length)}
                </h2>
                <div aria-hidden className="mt-6 flex h-3 overflow-hidden rounded-full bg-line">
                  <span className="bg-accent-ink" style={{ width: `${(100 * shown.length) / result.length}%` }} />
                </div>
                <Group title={t.found} items={shown.map((s) => [s.name, `${t.seenIn} ${s.seen.join(', ')}`])} />
                <Group title={t.related} items={near.map((s) => [s.name, t.relatedTo(s.near!)])} />
                <Group title={t.missing} items={missing.map((s) => [s.name, ''])} note={t.missingNote} />
                <a href={href('home', '#contact')} className="pill btn-solid mt-10 !px-6 !py-4 !text-[0.95rem]">
                  {t.contact}
                  <ArrowRight size={16} aria-hidden />
                </a>
              </section>
            )}
          </div>

          <section className="self-start lg:col-span-5">
            <h2 className="display-md">{t.howTitle}</h2>
            <ul className="mt-5 space-y-4 leading-relaxed">
              {t.how.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </Shell>
  )
}

function Group({ title, items, note }: { title: string; items: string[][]; note?: string }) {
  if (!items.length) return null
  return (
    <div className="mt-9">
      <h3 className="text-[1.05rem] font-semibold">{title}</h3>
      <ul className="mt-3 border-t border-line">
        {items.map(([name, detail]) => (
          <li key={name} className="grid gap-x-6 border-b border-line py-2.5 text-[0.95rem] leading-snug sm:grid-cols-[14rem_1fr]">
            <span className="font-semibold">{name}</span>
            <span className="text-muted">{detail}</span>
          </li>
        ))}
      </ul>
      {note && <p className="small mt-3">{note}</p>}
    </div>
  )
}
