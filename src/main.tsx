import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/syne'
import '@fontsource-variable/plus-jakarta-sans'
import './styles/index.css'
import { loadPage } from './page'
import { alwaysDark, parsePath } from './routes'

const { key, lang } = parsePath(window.location.pathname)
const root = document.getElementById('root')!

void loadPage(key, lang).then((page) => {
  const app = <StrictMode>{page}</StrictMode>
  if (root.firstElementChild) {
    hydrateRoot(root, app) // prerendered (every real build)
    return
  }
  /* the dev server sends an empty page */
  document.documentElement.lang = lang
  if (alwaysDark(key)) {
    document.documentElement.setAttribute('data-theme-fixed', '')
    document.documentElement.dataset.theme = 'dark'
  }
  createRoot(root).render(app)
})

/* Cookie-free page counts (Vercel Web Analytics), on the live site only. The
   privacy notice describes them; change both together. */
if (/(^|\.)devhridoy\.site$/.test(window.location.hostname)) {
  const w = window as unknown as { va?: (...args: unknown[]) => void; vaq?: unknown[] }
  w.va ??= (...args) => {
    ;(w.vaq ??= []).push(args)
  }
  const script = document.createElement('script')
  script.src = '/_vercel/insights/script.js'
  script.defer = true
  document.head.append(script)
}
