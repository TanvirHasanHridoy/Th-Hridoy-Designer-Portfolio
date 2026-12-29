import Shell from '../components/layout/Shell'
import type { Notes as NotesData } from '../content/notes/types'
import { useCopy, useHref } from '../i18n'
import { NOTE_SLUGS } from '../routes'

export default function Notes({ notes }: { notes: NotesData }) {
  const copy = useCopy()
  const href = useHref()
  return (
    <Shell>
      <div className="page-x pb-24 pt-32">
        <h1 className="display-xl">{copy.notes.title}</h1>
        <p className="mt-5 max-w-[56ch] text-[1.05rem] leading-relaxed">{copy.notes.intro}</p>
        <ul className="mt-12 border-t border-line">
          {NOTE_SLUGS.map((slug) => (
            <li key={slug} className="border-b border-line">
              <a href={href(`notes/${slug}`)} className="group grid gap-x-12 gap-y-2 py-7 md:grid-cols-12">
                <h2 className="display-md transition-colors group-hover:text-accent-ink md:col-span-6">{notes[slug].title}</h2>
                <span className="md:col-span-6">
                  <span className="block leading-relaxed">{notes[slug].summary}</span>
                  <span className="small mt-1.5 block">{copy.page.minutes(notes[slug].minutes)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}
