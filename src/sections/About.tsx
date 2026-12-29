import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Lines from '../components/ui/Lines'
import { PROFILE, REPO_LINKS } from '../data/profile'
import { useCopy, useHref } from '../i18n'

/** About — who I am, what I'm looking for, the tools behind the projects and a short history. */
export default function About() {
  const { about: t } = useCopy()
  const href = useHref()
  return (
    <section id="about" className="page-x relative z-10 bg-bg py-[12vh]">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <Lines as="h2" lines={t.title} className="display-lg" />
          <div className="mt-8 space-y-5">
            {t.bio.map((p) => (
              <p key={p} className="max-w-[60ch] text-[1.05rem] leading-relaxed">
                {p}
              </p>
            ))}
          </div>
        </div>

        <aside className="self-start rounded-[22px] bg-accent p-6 text-white md:col-span-5 md:p-8 lg:col-span-4 lg:col-start-9">
          <h3 className="display-md">{t.open}</h3>
          <p className="mt-4 text-[0.95rem] leading-relaxed">{t.openText}</p>
          <ul className="mt-1.5 text-[1.05rem] font-semibold leading-relaxed">
            {t.roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={href('match')} className="pill btn-white !whitespace-normal text-center !leading-snug">
              {t.match}
              <ArrowRight size={16} aria-hidden />
            </a>
            <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className="pill btn-ghost">
              LinkedIn
              <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </aside>
      </div>

      <div className="mt-[10vh] grid gap-x-16 gap-y-[8vh] lg:grid-cols-2">
        <div>
          <h3 className="display-md">{t.toolsTitle}</h3>
          <dl className="mt-6 border-t border-line">
            {t.tools.map((tool) => (
              <div
                key={tool.name}
                className="grid gap-x-6 gap-y-0.5 border-b border-line py-3 text-[0.95rem] leading-snug sm:grid-cols-[13rem_1fr]"
              >
                <dt className="font-semibold">{tool.name}</dt>
                <dd className="text-muted">{tool.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid content-start gap-[8vh]">
          <div>
            <h3 className="display-md">{t.reposTitle}</h3>
            <ul className="mt-6 border-t border-line">
              {(Object.keys(REPO_LINKS) as Array<keyof typeof REPO_LINKS>).map((key) => (
                <li key={key} className="border-b border-line">
                  <a
                    href={REPO_LINKS[key]}
                    target="_blank"
                    rel="noreferrer"
                    className="group block py-3 text-[0.95rem] leading-snug"
                  >
                    <span className="flex items-center gap-1.5 font-semibold transition-colors group-hover:text-accent-ink">
                      {t.repos[key].name}
                      <ArrowUpRight size={14} aria-hidden />
                    </span>
                    <span className="mt-0.5 block text-muted">{t.repos[key].text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="display-md">{t.timelineTitle}</h3>
            <ol className="mt-6 border-t border-line">
              {t.timeline.map((row) => (
                <li
                  key={row.name}
                  className="grid grid-cols-[5rem_1fr] gap-x-4 border-b border-line py-3 text-[0.95rem] leading-snug"
                >
                  <span className="font-semibold">{row.name}</span>
                  <span className="text-muted">{row.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
