import type { ReactElement } from 'react'
import { PageProvider, type Copy } from './i18n'
import type { Lang, NoteSlug, RouteKey, WorkSlug } from './routes'

/**
 * Loads everything one page needs, in one language, and returns it ready to
 * render. The browser and the prerender script both go through here, so they
 * always produce the same markup.
 */
export async function loadPage(route: RouteKey, lang: Lang): Promise<ReactElement> {
  const [copy, page] = await Promise.all([loadCopy(lang), loadContent(route, lang)])
  return (
    <PageProvider copy={copy} lang={lang} route={route}>
      {page}
    </PageProvider>
  )
}

const loadCopy = (lang: Lang): Promise<Copy> =>
  lang === 'de' ? import('./i18n/de').then((m) => m.de) : import('./i18n/en').then((m) => m.en)

async function loadContent(route: RouteKey, lang: Lang): Promise<ReactElement> {
  if (route.startsWith('work/')) {
    const slug = route.slice(5) as WorkSlug
    const [{ default: Work }, { studies }] = await Promise.all([
      import('./pages/Work'),
      lang === 'de' ? import('./content/work/de') : import('./content/work/en'),
    ])
    const Play = slug === 'co-doku' ? (await import('./play/Sudoku')).default : null
    return <Work slug={slug} study={studies[slug]} extra={Play && <Play />} />
  }
  if (route.startsWith('notes/')) {
    const slug = route.slice(6) as NoteSlug
    const [{ default: Note }, { notes }] = await Promise.all([
      import('./pages/Note'),
      lang === 'de' ? import('./content/notes/de') : import('./content/notes/en'),
    ])
    return <Note note={notes[slug]} />
  }
  switch (route) {
    case 'notes': {
      const [{ default: Notes }, { notes }] = await Promise.all([
        import('./pages/Notes'),
        lang === 'de' ? import('./content/notes/de') : import('./content/notes/en'),
      ])
      return <Notes notes={notes} />
    }
    case 'match': {
      const { default: Match } = await import('./pages/Match')
      return <Match />
    }
    case 'lab': {
      const { default: Lab } = await import('./pages/Lab')
      return <Lab />
    }
    case 'impressum':
    case 'privacy': {
      const { default: Legal } = await import('./pages/Legal')
      return <Legal kind={route} />
    }
    default: {
      const { default: Home } = await import('./pages/Home')
      return <Home />
    }
  }
}
