# devhridoy.site

The portfolio of S M Tanvir Hasan Hridoy, full-stack developer in Chemnitz, Germany.
Live at [www.devhridoy.site](https://www.devhridoy.site).

The three featured projects are interactive 3D objects you can spin, open and
replay. The Lab section runs a small physics scene in the browser.

## Built with

- React 19, TypeScript, Vite and Tailwind CSS 4
- Three.js with React Three Fiber, and Rapier for physics
- GSAP and Lenis for scrolling and motion

The page still works without WebGL and respects reduced-motion settings.

## Run it

```bash
npm install
npm run dev      # local development server
npm run build    # type-check and production build
npm run preview  # serve the production build
```

The contact form posts to Formspree. Set `VITE_CONTACT_ENDPOINT` to send local
test messages somewhere else (see `.env.example`).

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data` | All copy: profile, projects, navigation |
| `src/sections` | The page sections |
| `src/canvas` | The 3D scenes |
| `src/hooks` | Scrolling, section tracking, theme and sound |

`HANDBOOK.md` has the detailed design and implementation notes.
