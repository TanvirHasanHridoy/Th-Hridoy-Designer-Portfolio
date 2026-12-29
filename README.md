# devhridoy.site

The portfolio of S M Tanvir Hasan Hridoy, full-stack developer in Chemnitz, Germany.
Live at [www.devhridoy.site](https://www.devhridoy.site).

The three projects are live 3D objects you can turn, open and replay. Each has its
own page, and there are a few short technical notes, a job-ad matcher and a Lab
with shapes you can throw. Everything exists in English and German (`/de`).

## Built with

- React 19, TypeScript, Vite and Tailwind CSS 4
- Three.js with React Three Fiber, GSAP for the project ring, Rapier for the Lab
- A small script that writes every page to HTML at build time

The text is readable before the 3D loads, without WebGL and without JavaScript.
Motion can be switched off, and follows the device's reduced-motion setting.

## Run it

```bash
npm install
npm run dev      # local development server
npm run build    # type-check, build and write the HTML pages
npm run preview  # serve the production build
```

The contact form goes through a spam check in `api/contact.ts`, which only runs on
Vercel, so it can't send from a local copy (see `.env.example`).

## Where things are

| Path | What it holds |
| --- | --- |
| `src/routes.ts` | Every page and its address |
| `src/i18n` | Short texts, English and German |
| `src/content` | Project pages and notes, English and German |
| `src/data` | Facts that are the same in both languages |
| `src/pages`, `src/sections` | Pages, and the sections of the home page |
| `src/canvas` | The 3D scenes |
| `src/match`, `src/play` | Job-ad matcher, playable Sudoku |
| `src/media` | Drop project videos and the Android app here |
| `scripts/prerender.mjs` | Writes the HTML pages and the sitemap |

`HANDBOOK.md` has the detailed design and implementation notes.
