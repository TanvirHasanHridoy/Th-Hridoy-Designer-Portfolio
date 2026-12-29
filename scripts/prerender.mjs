/**
 * Runs after both Vite builds: writes one finished HTML file per page and
 * language into dist, plus the sitemap. `vercel.json` serves them without .html.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ORIGIN = 'https://www.devhridoy.site'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const site = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')))
const template = await readFile(resolve(dist, 'index.html'), 'utf8')
const manifest = JSON.parse(await readFile(resolve(dist, '.vite/manifest.json'), 'utf8'))

/* the 3D code has to load after the page, never with it */
if (/assets\/(three|rapier)-/.test(template)) throw new Error('prerender: the entry file pulls in the 3D code')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** the chunks a page needs before it can take over, so they load in parallel */
function modules(route, lang) {
  const page = route.startsWith('work/') ? 'Work' : route.startsWith('notes/') ? 'Note'
    : route === 'impressum' || route === 'privacy' ? 'Legal'
    : route[0].toUpperCase() + route.slice(1)
  const entries = [`src/i18n/${lang}.ts`, `src/pages/${page}.tsx`]
  if (page === 'Work') entries.push(`src/content/work/${lang}.ts`)
  if (route === 'work/co-doku') entries.push('src/play/Sudoku.tsx')
  if (page.startsWith('Note')) entries.push(`src/content/notes/${lang}.tsx`)
  const files = new Set()
  const add = (key) => {
    const chunk = manifest[key]
    if (!chunk) throw new Error(`prerender: ${key} is not in the build manifest`)
    if (chunk.isEntry || files.has(chunk.file)) return
    files.add(chunk.file)
    chunk.imports?.forEach(add)
  }
  entries.forEach(add)
  /* whatever index.html already preloads */
  return [...files].filter((f) => !template.includes(f))
}

const fonts = Object.values(manifest)
  .flatMap((c) => c.assets ?? [])
  .filter((f, i, all) => /-latin-wght-normal.*\.woff2$/.test(f) && all.indexOf(f) === i)
if (fonts.length !== 2) throw new Error(`prerender: expected 2 Latin fonts, found ${fonts.length}`)

function head(route, lang, meta) {
  const url = (l) => ORIGIN + site.pathFor(route, l)
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    meta.noindex && '<meta name="robots" content="noindex, follow" />',
    `<link rel="canonical" href="${url(lang)}" />`,
    ...site.LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${url('en')}" />`,
    `<meta property="og:type" content="${route.startsWith('notes/') ? 'article' : 'website'}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url(lang)}" />`,
    `<meta property="og:image" content="${ORIGIN}/og.jpg" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_GB'}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    ...fonts.map((f) => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin />`),
    ...modules(route, lang).map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`),
    route === 'home' &&
      `<script type="application/ld+json">${JSON.stringify(site.personJsonLd(ORIGIN, lang)).replace(/</g, '\\u003c')}</script>`,
  ]
  return tags.filter(Boolean).join('\n    ')
}

const sitemap = []
let count = 0
for (const lang of site.LANGS) {
  for (const route of site.ROUTES) {
    const meta = await site.metaFor(route, lang)
    const body = await site.render(route, lang)
    const html = template
      .replace('<html lang="en">', `<html lang="${lang}"${site.alwaysDark(route) ? ' data-theme-fixed data-theme="dark"' : ''}>`)
      .replace('<!--head-->', () => head(route, lang, meta))
      .replace('<!--app-->', () => body)
    const path = site.pathFor(route, lang)
    const file = resolve(dist, path === '/' ? 'index.html' : `.${path}.html`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, html)
    count += 1
    if (meta.noindex) continue
    const links = [...site.LANGS.map((l) => [l, l]), ['x-default', 'en']]
      .map(([code, l]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${ORIGIN + site.pathFor(route, l)}"/>`)
      .join('')
    sitemap.push(`  <url><loc>${ORIGIN + path}</loc>${links}</url>`)
  }
}

await writeFile(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.join('\n')}
</urlset>
`,
)
/* build leftovers that visitors don't need */
await rm(resolve(dist, '.vite'), { recursive: true })
await rm(resolve(root, 'dist-ssr'), { recursive: true })
console.log(`prerendered ${count} pages`)
