import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, Square } from 'lucide-react'
import Shell from '../components/layout/Shell'
import ProjectLinks from '../components/ui/ProjectLinks'
import type { Study } from '../content/work/types'
import { videoFor } from '../data/media'
import { PROJECTS } from '../data/projects'
import { useCopy, useHref, useLang } from '../i18n'
import type { WorkSlug } from '../routes'

/** One project: what it is, the hard part, the choices, and where to check it. */
export default function Work({ slug, study, extra }: { slug: WorkSlug; study: Study; extra?: ReactNode }) {
  const copy = useCopy()
  const t = copy.page
  const href = useHref()
  const lang = useLang()
  const index = PROJECTS.findIndex((p) => p.slug === slug)
  const project = PROJECTS[index]
  const next = PROJECTS[(index + 1) % PROJECTS.length]
  const video = videoFor(slug)

  return (
    <Shell>
      <article data-project={slug}>
        <header className="band page-x">
          <div className="grid items-center gap-x-12 gap-y-6 md:grid-cols-12">
            <div className="md:col-span-7">
              <a href={href('home', '#work')} className="no-print inline-flex items-center gap-2 py-2 text-[0.95rem] font-semibold underline-offset-4 hover:underline">
                <ArrowLeft size={16} aria-hidden />
                {copy.nav.work}
              </a>
              <h1 className="display-xl mt-4">{project.title}</h1>
              <p className="mt-5 max-w-[48ch] text-[1.15rem] font-medium leading-relaxed md:text-[1.3rem]">{study.lead}</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <ProjectLinks project={project} className="btn-ink min-h-11 !border-transparent" />
              </div>
            </div>
            <img
              src={`/objects/${slug}.webp`}
              alt={t.objectAlt(project.title)}
              width={720}
              height={720}
              fetchPriority="high"
              className="mx-auto w-full max-w-[17rem] md:col-span-5 md:max-w-[28rem]"
            />
          </div>
        </header>

        <div className="page-x">
          <Part title={t.whatFor}>
            <div className="prose">
              {study.what.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <dl className="mt-8 facts grid max-w-[68ch] gap-x-6 gap-y-0.5 sm:gap-y-3 border-t border-line pt-5 text-[0.95rem] leading-snug sm:grid-cols-[7rem_1fr]">
              <dt className="font-semibold">{t.who}</dt>
              <dd>{study.who}</dd>
              <dt className="font-semibold">{t.status}</dt>
              <dd>{study.status}</dd>
              <dt className="font-semibold">{t.year}</dt>
              <dd>{project.year}</dd>
              <dt className="font-semibold">{copy.work.builtWith}</dt>
              <dd>{project.tech.join(', ')}</dd>
            </dl>
          </Part>

          {video && (
            <Part title={copy.work.video}>
              <video controls preload="metadata" playsInline poster={video.poster} className="w-full rounded-[22px] bg-void">
                <source src={video.src} />
                {video.captions.map((c) => (
                  <track key={c.lang} kind="captions" srcLang={c.lang} src={c.src} default={c.lang === lang} />
                ))}
              </video>
            </Part>
          )}
        </div>

        <section className="on-project mt-20">
          <div className="page-x grid gap-x-12 gap-y-6 py-16 md:grid-cols-12 md:py-24">
            <div className="md:col-span-6">
              <h2 className="text-[0.95rem] font-semibold">{t.hard}</h2>
              <p className="display-lg mt-3">{study.hardTitle}</p>
            </div>
            <div className="space-y-5 text-[1.0625rem] leading-[1.7] md:col-span-6 md:pt-8">
              {study.hard.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </section>

        <div className="page-x">
          <Tour slug={slug} study={study} features={copy.projects[project.id].features} />
          {extra}

          <Part title={t.choices}>
            <dl className="border-t border-line">
              {study.choices.map((c) => (
                <div key={c.title} className="grid gap-x-8 gap-y-1 border-b border-line py-5 lg:grid-cols-[2fr_3fr]">
                  <dt className="font-semibold leading-snug">{c.title}</dt>
                  <dd className="leading-relaxed">{c.text}</dd>
                </div>
              ))}
            </dl>
          </Part>

          <Part title={t.proof}>
            <ul className="border-t border-line">
              {study.proof.map((p) => (
                <li key={p.title} className="border-b border-line py-5 leading-relaxed">
                  {p.href ? (
                    <a href={p.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-accent-ink underline underline-offset-4">
                      {p.title}
                      <ArrowUpRight size={16} aria-hidden />
                    </a>
                  ) : (
                    <span className="font-semibold">{p.title}</span>
                  )}
                  <p className="mt-0.5">{p.text}</p>
                </li>
              ))}
            </ul>
          </Part>
        </div>

        <a href={href(`work/${next.slug}`)} data-project={next.slug} className="next-project no-print group page-x">
          <span className="min-w-0">
            <span className="block text-[0.95rem] font-semibold">{t.nextProject}</span>
            <span className="display-lg mt-1 flex items-center gap-3 whitespace-nowrap">
              {next.title}
              <ArrowRight size={34} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-2" />
            </span>
          </span>
          <img src={`/objects/${next.slug}.webp`} alt="" width={720} height={720} loading="lazy" className="w-28 shrink-0 md:w-52" />
        </a>
      </article>
    </Shell>
  )
}

/** a titled part of the page: heading on the left, content on the right */
export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 pt-20 md:grid-cols-12 md:pt-24">
      <h2 className="display-md md:col-span-4">{title}</h2>
      <div className="min-w-0 md:col-span-8">{children}</div>
    </section>
  )
}

const STEP_MS = 5000

/** The five features, one picture each. Without JavaScript they are a plain list. */
function Tour({ slug, study, features }: { slug: WorkSlug; study: Study; features: string[] }) {
  const { page: t } = useCopy()
  const href = useHref()
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const total = features.length

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (step + 1 < total) setStep(step + 1)
      else setPlaying(false)
    }, STEP_MS)
    return () => clearTimeout(timer)
  }, [playing, step, total])

  const go = (to: number) => {
    setPlaying(false)
    setStep((to + total) % total)
  }

  return (
    <section className="pt-20 md:pt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="display-md">{t.tour}</h2>
        <a href={href('home', '#work')} className="no-print inline-flex items-center gap-2 py-2 text-[0.95rem] font-semibold text-accent-ink underline-offset-4 hover:underline">
          {t.seeIn3d}
          <ArrowRight size={16} aria-hidden />
        </a>
      </div>
      <ol className="tour mt-6">
        {features.map((text, i) => (
          <li key={text} className="tour-step" data-current={i === step ? '' : undefined}>
            <img src={`/objects/${slug}-${i + 1}.webp`} alt="" width={900} height={675} loading="lazy" className="tour-image" />
            <div className="tour-text" aria-live={playing ? 'off' : 'polite'}>
              <p className="text-[0.875rem] font-medium">{t.tourStep(i + 1, total)}</p>
              <h3 className="display-md mt-2">{study.tour[i]}</h3>
              <p className="mt-3 leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="needs-js no-print mt-5 flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={() => go(step - 1)} aria-label={t.tourPrev} className="pill min-h-11">
          <ArrowLeft size={17} aria-hidden />
        </button>
        <button type="button" onClick={() => go(step + 1)} aria-label={t.tourNext} className="pill min-h-11">
          <ArrowRight size={17} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => {
            if (!playing && step === total - 1) setStep(0)
            setPlaying(!playing)
          }}
          className="pill min-h-11"
        >
          {playing ? <Square size={13} aria-hidden /> : <Play size={14} aria-hidden />}
          {playing ? t.tourStop : t.tourAuto}
        </button>
      </div>
    </section>
  )
}
