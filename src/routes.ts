/**
 * Every page of the site. Each one exists in English and, under /de, in German.
 * `scripts/prerender.mjs` writes one HTML file per entry and language; the
 * browser then picks the same page from the address (`parsePath`).
 */
export type Lang = 'en' | 'de'
export const LANGS: readonly Lang[] = ['en', 'de']

export const WORK_SLUGS = ['jobflow', 'co-doku', 'naptrip'] as const
export type WorkSlug = (typeof WORK_SLUGS)[number]

/** newest first */
export const NOTE_SLUGS = ['making-of', 'alarm-that-rings', 'when-the-api-is-down'] as const
export type NoteSlug = (typeof NOTE_SLUGS)[number]

export type RouteKey =
  | 'home'
  | 'lab'
  | 'match'
  | 'notes'
  | 'impressum'
  | 'privacy'
  | `work/${WorkSlug}`
  | `notes/${NoteSlug}`

export const ROUTES: readonly RouteKey[] = [
  'home',
  ...WORK_SLUGS.map((s) => `work/${s}` as const),
  'notes',
  ...NOTE_SLUGS.map((s) => `notes/${s}` as const),
  'match',
  'lab',
  'impressum',
  'privacy',
]

/** site-relative address of a page, optionally with a section anchor */
export function pathFor(key: RouteKey, lang: Lang, hash = ''): string {
  const path = (lang === 'de' ? '/de' : '') + (key === 'home' ? '' : `/${key}`)
  return (path || '/') + hash
}

export function parsePath(pathname: string): { key: RouteKey; lang: Lang } {
  const parts = pathname.replace(/\.html$/, '').split('/').filter(Boolean)
  const lang: Lang = parts[0] === 'de' ? 'de' : 'en'
  if (lang === 'de') parts.shift()
  const key = (parts.join('/') || 'home') as RouteKey
  return { key: ROUTES.includes(key) ? key : 'home', lang }
}

/** the Lab is a dark room whatever the visitor's theme is */
export const alwaysDark = (key: RouteKey): boolean => key === 'lab'
