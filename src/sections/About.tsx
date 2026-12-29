import { ArrowUpRight } from 'lucide-react'
import MaskedLines from '../components/ui/MaskedLines'
import { PROFILE, REPOS, TIMELINE, TOOLS } from '../data/profile'

/**
 * About — who I am, what I'm looking for, the tools behind the projects and a
 * short history. All copy lives in `src/data/profile.ts`.
 */
export default function About() {
  return (
    <section id="about" className="page-x relative py-[14vh]">
      <p className="eyebrow">About</p>
      <MaskedLines
        as="h2"
        lines={['Full-stack developer,', 'based in Chemnitz.']}
        className="display-lg mt-5"
      />

      <div className="mt-12 grid gap-10 md:grid-cols-12">
        <div className="space-y-5 md:col-span-7">
          {PROFILE.bio.map((p) => (
            <p key={p} className="max-w-[60ch] text-[1.05rem] leading-relaxed">
              {p}
            </p>
          ))}
        </div>

        <aside className="self-start border-t border-line pt-5 md:col-span-5 lg:col-span-4 lg:col-start-9">
          <p className="flex items-center gap-2 text-[0.95rem] font-semibold">
            <span className="size-2 rounded-full" style={{ background: '#2ECC71' }} aria-hidden />
            Open to work
          </p>
          <p className="mt-3 text-[0.95rem] leading-relaxed">
            Working-student and entry-level roles in Germany:
          </p>
          <ul className="mt-1.5 text-[0.95rem] font-semibold leading-relaxed">
            {PROFILE.roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <a
            href={PROFILE.links.linkedin}
            target="_blank"
            rel="noreferrer"
            className="pill btn-blank mt-5"
          >
            LinkedIn
            <ArrowUpRight size={14} />
          </a>
        </aside>
      </div>

      <div className="mt-[10vh] grid gap-x-16 gap-y-[8vh] lg:grid-cols-2">
        <div>
          <h3 className="display-md">What I work with</h3>
          <dl className="mt-6 border-t border-line">
            {TOOLS.map((tool) => (
              <div
                key={tool.name}
                className="grid gap-x-6 gap-y-0.5 border-b border-line py-3 text-[0.95rem] leading-snug sm:grid-cols-[13rem_1fr]"
              >
                <dt className="font-semibold">{tool.name}</dt>
                <dd className="text-muted">{tool.usedIn}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid content-start gap-[8vh]">
          <div>
            <h3 className="display-md">Code to look at</h3>
            <ul className="mt-6 border-t border-line">
              {REPOS.map((repo) => (
                <li key={repo.href} className="border-b border-line">
                  <a
                    href={repo.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group block py-3 text-[0.95rem] leading-snug"
                  >
                    <span className="flex items-center gap-1.5 font-semibold transition-colors group-hover:text-accent-ink">
                      {repo.name}
                      <ArrowUpRight size={14} aria-hidden />
                    </span>
                    <span className="mt-0.5 block text-muted">{repo.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="display-md">So far</h3>
            <ol className="mt-6 border-t border-line">
              {TIMELINE.map((row) => (
                <li
                  key={row.year}
                  className="grid grid-cols-[5rem_1fr] gap-x-4 border-b border-line py-3 text-[0.95rem] leading-snug"
                >
                  <span className="font-semibold">{row.year}</span>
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
