import { PROFILE } from './data/profile'
import { pathFor, type Lang, type NoteSlug, type RouteKey, type WorkSlug } from './routes'

/** Titles and descriptions for search engines and shared links (build time only). */
export interface Meta {
  title: string
  description: string
  noindex?: boolean
}
const NAME = PROFILE.name

const PAGES: Record<Lang, Record<'home' | 'notes' | 'match' | 'lab' | 'impressum' | 'privacy', Meta>> = {
  en: {
    home: {
      title: `${NAME}, full-stack developer in Chemnitz`,
      description:
        'Full-stack developer in Chemnitz, Germany. Three projects you can open: a job-application helper, multiplayer Sudoku and a travel alarm.',
    },
    notes: { title: `Notes · ${NAME}`, description: 'Short articles about the harder parts of my projects, each with the public code behind it.' },
    match: { title: `Check me against your job ad · ${NAME}`, description: 'Paste a job ad and see which of the skills it names appear in my projects. The text stays in your browser.' },
    lab: { title: `Lab · ${NAME}`, description: 'Shapes with weight that you can pick up and throw, calculated in your browser.' },
    impressum: { title: `Impressum · ${NAME}`, description: `Legal notice for the website of ${NAME}.`, noindex: true },
    privacy: { title: `Privacy notice · ${NAME}`, description: 'What data this website processes, and why.', noindex: true },
  },
  de: {
    home: {
      title: `${NAME}, Full-Stack-Entwicklung in Chemnitz`,
      description:
        'Full-Stack-Entwicklung aus Chemnitz. Drei Projekte zum Ausprobieren: eine Bewerbungshilfe, Sudoku für mehrere und ein Reisewecker.',
    },
    notes: { title: `Notizen · ${NAME}`, description: 'Kurze Artikel über die schwierigeren Teile meiner Projekte, jeweils mit dem öffentlichen Code dazu.' },
    match: { title: `Mit Ihrer Stellenanzeige abgleichen · ${NAME}`, description: 'Stellenanzeige einfügen und sehen, welche der genannten Fähigkeiten in meinen Projekten vorkommen. Der Text bleibt in Ihrem Browser.' },
    lab: { title: `Labor · ${NAME}`, description: 'Formen mit Gewicht, die man greifen und werfen kann, berechnet in Ihrem Browser.' },
    impressum: { title: `Impressum · ${NAME}`, description: `Impressum der Website von ${NAME}.`, noindex: true },
    privacy: { title: `Datenschutzerklärung · ${NAME}`, description: 'Welche Daten diese Website verarbeitet und warum.', noindex: true },
  },
}

export async function metaFor(route: RouteKey, lang: Lang): Promise<Meta> {
  if (route.startsWith('work/')) {
    const { studies } = lang === 'de' ? await import('./content/work/de') : await import('./content/work/en')
    const study = studies[route.slice(5) as WorkSlug]
    return { title: `${study.metaTitle} · ${NAME}`, description: study.metaDescription }
  }
  if (route.startsWith('notes/')) {
    const { notes } = lang === 'de' ? await import('./content/notes/de') : await import('./content/notes/en')
    const note = notes[route.slice(6) as NoteSlug]
    return { title: `${note.title} · ${NAME}`, description: note.summary }
  }
  return PAGES[lang][route as keyof (typeof PAGES)['en']]
}

/** who this site is about, for search engines */
export const personJsonLd = (origin: string, lang: Lang) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: NAME,
  url: origin + pathFor('home', lang),
  jobTitle: lang === 'de' ? 'Full-Stack-Entwicklung' : 'Full-stack developer',
  address: { '@type': 'PostalAddress', addressLocality: 'Chemnitz', addressCountry: 'DE' },
  sameAs: Object.values(PROFILE.links),
})
