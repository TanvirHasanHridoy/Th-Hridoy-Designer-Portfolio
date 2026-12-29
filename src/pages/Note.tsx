import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import Shell from '../components/layout/Shell'
import type { Note as NoteData } from '../content/notes/types'
import { useCopy, useHref, useLang } from '../i18n'

export default function Note({ note }: { note: NoteData }) {
  const copy = useCopy()
  const href = useHref()
  const lang = useLang()
  const date = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(note.date),
  )
  return (
    <Shell>
      <article className="page-x pb-24 pt-28">
        <a href={href('notes')} className="no-print inline-flex items-center gap-2 py-2 text-[0.95rem] font-semibold underline-offset-4 hover:underline">
          <ArrowLeft size={16} aria-hidden />
          {copy.page.allNotes}
        </a>
        <h1 className="display-lg mt-6 max-w-[22ch]">{note.title}</h1>
        <p className="small mt-5">
          <time dateTime={note.date}>{date}</time>, {copy.page.minutes(note.minutes)}
        </p>
        <div className="prose mt-10">
          {note.body}
          <p>
            <a href={note.source.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold">
              {note.source.label}
              <ArrowUpRight size={16} aria-hidden />
            </a>
          </p>
        </div>
      </article>
    </Shell>
  )
}
