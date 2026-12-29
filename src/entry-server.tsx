import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { loadPage } from './page'
import type { Lang, RouteKey } from './routes'

export { LANGS, ROUTES, alwaysDark, pathFor } from './routes'
export { metaFor, personJsonLd } from './meta'

/** the HTML of one page (used by scripts/prerender.mjs, never by the browser) */
export async function render(route: RouteKey, lang: Lang): Promise<string> {
  return renderToString(<StrictMode>{await loadPage(route, lang)}</StrictMode>)
}
