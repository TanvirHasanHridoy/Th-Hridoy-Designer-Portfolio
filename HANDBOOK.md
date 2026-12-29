# PROJECT HANDOFF — "THRIDOY°" Lusion-Style Portfolio

> Working dir: `D:\Projects\ALL AI RELATED STUFFS\Open Code\Portfolio`
> Stack: Vite + React 19 + TypeScript + Tailwind v4 (CSS-first) + three/R3F v9 + @react-three/drei + @react-three/postprocessing + @react-three/rapier + gsap/@gsap/react + lenis + zustand + lucide-react
> Dev server: running in background shell on **http://localhost:5174** (port 5173 was busy).
> Typecheck: `npx tsc --noEmit` — currently passing. Scripts in package.json: dev / build (`tsc --noEmit && vite build`) / typecheck / preview.

---

## 1. GOALS & REQUIREMENTS (recap of the user's brief)

Build an Awwwards/FWA-level personal developer portfolio for **S M Tanvir Hasan Hridoy** inspired by **lusion.co v3**. Must include:

- **Identity/links:** GitHub github.com/TanvirHasanHridoy, LinkedIn linkedin.com/in/th-hridoy, based in Chemnitz, Germany (Europe/Berlin, UTC+2). Existing projects to feature: **Job-Flow (JobFlow AI)**, **Sudoku-Online (Sudoku Showdown)**, **NapTrip** — plus Sudoku-Battle-Online, Netflix-Mod-New, and old portfolio v1 as the other 3 cards (all real links/URLs in `src/data/projects.ts`).
- **Stack:** Next.js or Vite+React (chose Vite), Tailwind + CSS vars, three/R3F/drei/@react-three/postprocessing, @react-three/rapier physics, gsap + ScrollTrigger, lenis synced to gsap.ticker, lucide-react.
- **Design system** (all in `src/styles/index.css`):
  - Colors: `--c-bg #F0F1FA` (light default) ⇄ `#0A0A0E` (dark), accent `#1A2FFB` cobalt, muted `#6E7185`. Theme is cross-faded at runtime by `useThemeSync` animating CSS variables on `<html>`.
  - Fonts (self-hosted @fontsource-variable, imported in `src/main.tsx`): Syne (display), Plus Jakarta Sans (body), JetBrains Mono (metadata/eyebrows). Classes: `.display-xl/.display-lg/.display-md` with clamp() sizing.
  - Signature: pill geometry, magnetic hover, dual-layer spring cursor with contextual labels (VIEW CASE / PLAY REEL / DRAG), masked line reveals, `.eyebrow` mono bullets.
- **Architecture rule:** ONE persistent fixed `<Canvas>` (pointer-events none, z-0) for the whole site behind DOM (DOM z-10); per-frame state lives in a mutable `scrollStore` (NO React re-renders in useFrame), discrete UI state in zustand store `useUI`.
- **Sections:** A) Preloader (counter 00→100, curtain exit) + fixed header (monogram magnetic, animated EQ sound toggle w/ procedural WebAudio ambience, "Let's talk" pill, Menu pill → floating glass nav card with staggered masked items Home/About/Projects/Labs/Contact). B) Hero: statement "I craft 3D visual storytelling, high-performance web applications, and interactive digital experiences." + 3D shader sculpture reacting to pointer + `scroll to explore`. C) Vision: "Bold Engineering, Brought to Life" + asymmetric editorial + "Our Approach" pill + showreel card 75vw→100vw×100vh scrub (radius 32px→0, PLAY REEL cursor). D) Featured Work: staggered 2-col grid, 6 project cards (gradient covers, tags line, hover scale + chromatic aberration + VIEW CASE cursor), "See all projects" button. E) Dark transition + Rapier physics pit (35–50 instanced glossy cobalt/matte obsidian/chrome shapes, gravity to center, kinematic pointer collider ball that scatters them, bloom). F) Footer: big CTA "Is Your Next Project Ready to Go Wild? Let's build together!", live Europe/Berlin clock, socials, "CONTINUE TO SCROLL" progress bar that triggers About/Labs modal when filled to 100%.

---

## 2. FILE MAP (what exists now, all compiling)

- `package.json` / `tsconfig.json` / `vite.config.ts` (react + @tailwindcss/vite plugins) / `index.html` (void-black pre-CSS bg, TH favicon, title "THRIDOY° — Creative Developer & 3D Engineer") / `src/vite-env.d.ts`
- `src/styles/index.css` — Tailwind v4 `@theme inline` mapping color-name tokens (bg/void/fg/accent/muted/line) to the runtime CSS vars; base styles; hidden scrollbars; lenis CSS; font utilities; `.eyebrow`; display classes; `.pill`; `.btn-sweep` (accent fill sweep hover); `.btn-blank`; `.roll` text-roll CSS; `.eq` equalizer bars keyframes; `.grain` SVG-noise overlay + grain-shift keyframes; `.cursor-root/.cursor-ring/.cursor-ring-label`; `.line-mask` (overflow hidden) for reveals; `.scroll-pulse` keyframes.
- `src/main.tsx` — StrictMode, fontsource imports, App.
- `src/App.tsx` — z-index map (0 canvas, 10 DOM, 30 grain, 40 header, 50 menu, **65 portal**, 60 cursor, 70 preloader); hooks: `useSmoothScroll(!ready || portalOpen)`, `useAmbientAudio(soundOn)`, `useThemeSync()`, `useSectionTracking()`; renders SceneCanvas, Grain, CustomCursor, Header, MenuOverlay, PortalOverlay, `<main>` (Hero, Vision, FeaturedWork, Lab, Footer), Preloader last.
- `src/store/store.ts` — zustand `useUI`: `ready` (default false; preloader sets true), `menuOpen`, `soundOn`, `theme: 'light'|'dark'`, `pitActive` (drives PhysicsPit mount), `portalOpen` (About/Labs modal + scroll lock), `cursor {label, variant: 'default'|'magnetic'|'view'|'play'|'drag'}` set/reset (no-op when unchanged), `loadProgress`. **DEV QoL:** `window.__useUI` is exposed on the store exports when `import.meta.env.DEV` (console QA access — be careful: the expose must stay BELOW the store definition or the module crashes with "Cannot access 'useUI' before initialization").
- `src/store/scrollStore.ts` — mutable per-frame store: scrollY/scrollProgress/scrollVelocity/scrolledVelocitySmoothed/lerpedScrollProgress, pointer (norm −1..1, y up)/pointerLerped/pointerVelocity, viewport, **activeSection** (0–4), **entrance** (0→1 hero ramp). Helpers `damp(current,target,lambda,dt)`, `dampVelocity`, `initPointerTracking()` (mousemove+resize listeners, returns cleanup), `tickStores(dt)` (pointer lerp λ7, velocity damp λ4, progress lerp λ5) — called from gsap.ticker.
- `src/hooks/useSmoothScroll.ts` — Lenis (lerp .09) + module `lenisRef` + `scrollToSection(target)` (scrollTo w/ quartOut easing 1.5s); `lenis.on('scroll')` writes scrollStore + `ScrollTrigger.update()`; gsap.ticker drives `lenis.raf(time*1000)` + `tickStores(dtSeconds)`; lagSmoothing(0); `locked` arg calls lenis.stop()/start(). NOTE: gsap ticker time is SECONDS, lenis wants ms.
- `src/hooks/useAmbientAudio.ts` — procedural WebAudio (brown-noise buffer + breathing lowpass LFO + detuned 55Hz sub pad), master gain envelope start/stop, `enabled` prop.
- `src/hooks/useThemeSync.ts` — gsap animates `--c-bg`/`--c-fg` on documentElement when `useUI.theme` flips; also sets `data-theme` attr (used by some CSS dark-mode hooks like `--c-line`).
- `src/hooks/useSectionTracking.ts` — `SECTION_SELECTORS = ['#hero','#vision','#work','#lab','#contact']`; `useSectionTracking()` creates ScrollTriggers (start 'top 60%', end 'bottom 40%', onToggle writes `scrollStore.activeSection`). **IMPORTANT FIX:** it now skips selectors whose element doesn't exist yet (`if (!el) return null; filter(Boolean)`) — without this the missing anchors made ScrollTrigger create phantom triggers and `activeSection` stuck at 4, which froze the artifact fade at 0 (that was the invisible-hero bug). Also: index 3 (`#lab`) `onToggle` drives `useUI.setPitActive(isActive)` so the Rapier pit mounts/unmounts with the arena. Has DEV-gated `[track]` console probe (remove at final pass).
- `src/components/cursor/CustomCursor.tsx` — dot (6px accent, instant quickTo 0.12) + ring (quickTo 0.45, sizes per variant: default 40/magnetic 56/view 92/play 96/drag 84, filled accent for view/play/drag with uppercase mono label); hover annotation via `mouseover` delegation on `[data-cursor]` (reads `data-cursor` label + `data-cursor-variant`), resets when leaving; pointerdown dot scale.
- `src/components/ui/Magnetic.tsx` — pointer-tracking rAF damp(λ9) translate3d pull (strength prop), elastic-ish return on leave; respects `(pointer: fine)`.
- `src/components/ui/RollLink.tsx` — `.roll/.roll-stack` two-copy text-roll anchor.
- `src/components/ui/Grain.tsx`, `src/components/ui/BrandIcons.tsx` (Github/Linkedin/X inline SVG marks — lucide v1 dropped brand icons).
- `src/utils/cn.ts` — tiny class joiner.
- `src/components/layout/Header.tsx` — Monogram (pill TH + name), SoundToggle (eq bars + on/off, wired to soundOn), TalkCTA (scrolls #contact), MenuButton (Menu/Close roll + rotating ✛). All `data-cursor-variant="magnetic"`.
- `src/components/layout/MenuOverlay.tsx` — fixed top-right glass card (backdrop-blur, rounded-28), **React-authoritative visibility** (inline `visibility` from `menuOpen`, `pointerEvents` set imperatively) + gsap `fromTo` entrance / `to` exit tweens only — the earlier paused-timeline approach left a ghost panel visible on load and was replaced. Escape closes, nav items call `scrollToSection` (80ms delay after close), socials row with brand marks, `data-menu-card` attr kept for QA probing.
- `src/components/layout/Preloader.tsx` — 2 curtains data-curtain, counter element `data-pre-count` (00→100 over 2.1s power2.inOut, set via direct DOM writes), thin accent bar scaleX; counter exits, curtains slide up `expo.inOut` (onStart → `setReady(true)`), then unmounts.
- `src/data/projects.ts` — `PROJECTS: Project[]` (id/index/title/year/tags/description/href/demo?/tech/features/tone[2 gradient stops]/ink). **Three flagship projects only** (JobFlow AI w/ demo, Sudoku Showdown w/ demo, NapTrip GitHub-only). `tech`/`features` feed the focus-mode detail panel.
- `src/canvas/r3f WorkCarousel.tsx` (Stage 3, object carousel) + `src/canvas/ProjectModels.tsx` + interactive per-project 3D objects driven by the shared turntable in `scrollStore.carousel` (angle/spin fed by the DOM drag overlay in FeaturedWork); **v2 (current): NO slab cards** — `WorkCarousel` is only a mount/appear controller, `ProjectModels` renders the three standalone objects (`MODELS = [JobFlowModel, SudokuModel, NapTripModel]` — CV dossier / sudoku arena / transit-map diorama, all CanvasTexture-based, zero assets) in a cover-flow ring: fronted object drives `featuredIndex`, idles/sways, answers hover; `openFocus(i)` lifts object `i` right of the detail panel (desktop: `halfW*0.36`, scale ×1.04·zoom; portrait: upper half) while the others recede; drag-rotate inertia + wheel zoom live in `scrollStore.modelSpin`; per-object screen-space hit circles in `scrollStore.slotRects` (featured mirrored to `modelRect`) for DOM taps; section-exit = objects shrink + spread (`appear` ramp).
- `src/canvas/SceneCanvas.tsx` — fixed div `z-0 pointer-events-none` wrapping `<Canvas dpr={[1,1.75]} gl={{alpha, antialias, high-performance}}`; camera starts z=16 (rig dollys in); light rig (ambient .35, cold key dir, cobalt rim dir, blue pointLight); **offline procedural Environment** (drei `<Environment resolution={256} frames={1}>` + 3 Lightformers — no HDR network fetch); `<HeroArtifact/>`, `<ParticleField/>`, `<CameraRig/>`; EffectComposer (multisampling 0): Bloom (threshold .72, intensity .55, mipmapBlur), Noise .05 OVERLAY, Vignette .28/.55. All inside `<Suspense fallback={null}>`.
- `src/canvas/CameraRig.tsx` — `FRAMES` per-section camera pos/lookUs targets (hero [0,0.1,8] → footer [0,-0.6,10.5]); useFrame: damps `scrollStore.entrance` toward `ready?1:0` (λ1.6), damps position toward frame + pointer parallax (x .42/y .34) + velocity z-push, look target damp, FOV damp 42↔50, slight roll via group rotation.z.
- `src/canvas/HeroArtifact.tsx` — the centerpiece. Custom ShaderMaterial (useMemo instance, transparent, depthWrite false): uniforms uTime/uAmp/uFade/uAccent(#1A2FFB)/uBase(#101024)/uHiColor(#F0F1FA); vertex = 3-octave simplex displacement (low .24 / mid .11 / ripple·uAmp — amp rises with pointerVelocity); fragment = fresnel + iridescent() palette + fake spec + accent glow on positive displacement. Mesh = IcosahedronGeometry(1.5, 40). Plus: torus ring (emissive accent), 4 orbiting satellites, glowing cobalt orb + pointLight sweeping. Per-frame (mutable `smooth` ref): fade target = 0 when activeSection≥2 or About on compact; else ready ? compact ? .52 : 1 : 0; phone/compact/desktop hero drift + scale variants (desktop upper-right `.9`, `<900px` `1.65/.88`, `<480px` upper-left `.8`); About desktop parks right/lower behind the glass ID card at `.62` (compact About fades out) × entrance ease (easeOutExpo); group scale multiplied ALSO by Math.max(fade, .001) — so it visually disappears entirely in work/physics sections; tilt toward pointerLerped; satellites orbital param anims; material.visible = fade>.012. **GLSL note:** `SIMPLEX_3D_GLSL` (in `src/canvas/glsl/noise.ts`, includes ashima snoise + iq iridescent palette) must be included in BOTH vertex and fragment shader (fragment uses `iridescent`) — this was the original compile failure.
- `src/canvas/ParticleField.tsx` — 900-point shell (r 4–16), PointsMaterial #4B5BFF op .42, rotation + scroll-driven y drift + velocity x drift.
- `src/canvas/PhysicsPit.tsx` — **Phase 4.** `<Physics gravity={[0,0,0]} timeStep="vary">` world, mounted/unmounted by `useUI.pitActive` (null when inactive → zero solver cost). `PitWorld`: 44 bodies (roster from deterministic `buildRoster`): spheres r 0.2–0.4 (`colliders="ball"`), capsules 0.16 (`hull`), drei RoundedBoxes 0.6 (`cuboid`), finishes: cobalt #1A2FFB (emissive .32) / obsidian #111116 / chrome #E4E7F2 metal 1. `restitution .82`, `linearDamping .25`. Per-frame in `useFrame`: (a) invisible kinematic pointer ball (`type="kinematicPosition"`, `BallCollider args=[1.05]` — import from @react-three/rapier, NOT drei!) positioned at `pointerLerped` unprojected on z=0 plane (`halfH = tan(fov·π/360)·7.6`, camera cast to `PerspectiveCamera`); (b) custom central gravity: per body `applyImpulse(clampAbs(-t,8)·5.2·dt)` (spring-style, grows with distance) + linvel ×0.995 cohesion damp. Body refs collected via `ref` callbacks into `bodyRefs.current[]`.

---

## 2b. PHASE 3/4 SECTION FILES (all exist, tsc + vite build clean)

- `src/components/ui/MaskedLines.tsx` — polymorphic (`as`, default `div`), props `{lines, className, delay, stagger, gateReady, start, style}` (`style` added in Phase 4 for Lab's inline sizing). Per-line `.line-mask` wraps; ScrollTrigger once reveal `expo.out` stagger 0.08; `gateReady` waits `useUI.ready`.
- `src/sections/Hero.tsx` — `#hero` min-h-svh, eyebrow "S M Tanvir Hasan Hridoy — Chemnitz, Germany" (full name per user request), MaskedLines display-xl gated lines "I craft 3D visual storytelling," / "high-performance web applications" / "and interactive digital experiences." (full-width, no `max-w-[14ch]`), `.scroll-pulse` bottom prompt.
- `src/sections/Vision.tsx` — `#vision`: "Bold Engineering," / outlined "Brought to Life." + editorial cols + "Our Approach" pill + pinned scrub showreel (75vw→100vw×100vh, radius 32→0, PLAY REEL cursor, `.reel-bg`).
- `src/sections/FeaturedWork.tsx` — `#work`: 6 real project cards (data from `src/data/projects.ts`), staggered grid (`md:mt-[24vh]` right col), gradient covers, hover scale, VIEW CASE cursor, "See all projects" pill → GitHub.
- `src/sections/Lab.tsx` — `#lab`, `h-[210svh]`; sticky 100svh overlay inside: eyebrow "03 — the lab", MaskedLines "Where Complex Code / Becomes Tactile Reality", sub "Step into the sandbox and / let your curiosity run wild", THROW-cursor Continue pill → `#contact`. Owns a ScrollTrigger (`start 'top 62%', end 'top 55%'`) with `onEnter → setTheme('dark')`, `onLeaveBack → setTheme('light')`.
- `src/sections/Footer.tsx` — `#contact` min-h-svh: eyebrow "04 — contact", CTA "Is Your Next Project / Ready to Go Wild?", magnetic "Let's build together!" pill → LinkedIn (no fabricated email), info grid: live `Europe/Berlin` clock (tabular-nums, setInterval 1s), RollLink socials, contact blurb → LinkedIn, brand icons + "© 2026 S M Tanvir Hasan Hridoy". Fixed bottom `CONTINUE TO SCROLL` bar: wheel-past-bottom charges `portalProgress` (+`e.deltaY/3000`, threshold `limit - scrollY < 4`), fills bar via `damp`-smoothed `scaleX` on a gsap.ticker callback storing smoothed value on the element (`__smooth`), gsap-ticker decay −0.0025/frame makes it a deliberate gesture, at ≥1 → `setPortalOpen(true)`; resets on portal close. Body locked by App via `useSmoothScroll(!ready || portalOpen)`.
- `src/components/layout/PortalOverlay.tsx` — z-[65] About/Labs full-screen glass modal (`visibility` React-authoritative like MenuOverlay; gsap fromTo/to on `portalOpen`): left = bio ("S M Tanvir Hasan Hridoy" display heading, Chemnitz dev narrative, GitHub/LinkedIn marks); right = 4 lab experiments (Physics Sandbox / JobFlow Score Engine / Sudoku Multiplayer Net-code / Shader Sketchbook) + project quick-link pills (Job-Flow, Sudoku-Online, NapTrip → real GitHub URLs); top bar CLOSE button, bottom bar "Back to the work" → jumps to `#work`. Escape closes.

**Verified in browser (Chrome via opencode tab `tab_7e3d10d8-fc1f-4674-a51a-a443a0a96753`):** preloader runs & exits, theme light, header/cursor/menu OK, artifact renders beautifully (iridescent blob + ring + satellites + orb + particles), no console errors (only benign warnings: missing anchor warnings now fixed, THREE.Clock deprecation, soft float-precision X4122).

---

## 3. PROGRESS LOG

### Phase 1–2 (foundation + canvas) — DONE, verified earlier
Theme tokens, cursor, header, menu, preloader, persistent canvas, camera rig, HeroArtifact shader sculpture, ParticleField, postprocessing stack, lenis/gsap clock sync. `tsc --noEmit` clean.

### Phase 3 (DOM sections) — DONE, browser-verified
- MaskedLines reveal component; Hero, Vision + scrub-pinned showreel, FeaturedWork 6-card grid all verified by screenshot (statement typography, cards 05/06 gradient covers confirmed good).
- **User-reported fixes (this round):**
  1. Menu overlay ghost panel: rewritten React-authoritative (inline `visibility` from `menuOpen`; gsap only entrance/exit tweens). PHASE 4 QA must re-verify open/close.
  2. Hero statement sizing: `.display-xl` clamp reduced from `8vw` to `(2.1rem, 5.2vw, 5.6rem)`; removed `max-w-[14ch]` from the statement wrapper so authored lines fit full width. Verified: statement renders cleanly.
  3. Name updated everywhere to **"S M Tanvir Hasan Hridoy"** (Header monogram label, Hero eyebrow, Footer copyright). Verified in header screenshot.
- Scroll choreography verified via DEV console `[track]` toggles (activeSection 0→1→2 while scrolling; artifact correctly vanishes from section 2 onward).
- Known acceptable quirk: hero↔vision triggers flicker for ±1 frame in the ~0.2 viewport overlap zone (last toggle wins — invisible, harmless).

### Phase 4 (dark arena + physics + portal) — DONE, browser-verified this round
- `pitActive`/`portalOpen` store flags; `#lab` trigger drives the pit mount; App locked with `useSmoothScroll(!ready || portalOpen)`.
- Verified in-browser: dark theme flip on Lab entry ✅, physics pit renders (44 cobalt/obsidian/chrome bodies clustering center-zero-G, pointer wiggle scatters them) ✅, footer live clock + socials + copyright ✅, portal bar fades in at footer ✅, menu 5-item entrance ✅.
- `npx tsc --noEmit` ✅ · `npx vite build` ✅.

### Bundle & perf work
- `vite.config.ts` manualChunks: `rapier` (2.26MB, WASM compat blob — unavoidable, isolated), `three` (three + @react-three/* + postprocessing + monogrid/maath/stats-gl), `gsap`, `app-vendor` (lenis/zustand/lucide), generic `vendor`. Fixed `three -> vendor -> three` circular-chunk warning by routing drei deps (monogrid/maath/stats-gl) into the three chunk.
- `PhysicsPit` now `React.lazy` in SceneCanvas + warm-up `import('../canvas/PhysicsPit')` fired when activeSection first hits 2 (work grid) → rapier only downloads as the user heads to the Lab.

### Projects data narrowed to the 3 flagship projects (user request)
- `src/data/projects.ts` now contains ONLY: JobFlow AI (`demo: job-flow.devhridoy.site`), Sudoku Showdown (`demo: co-doku.devhridoy.site`), NapTrip (GitHub only, no demo URL). Removed: Sudoku Battle Online, Netflix Mod, Portfolio v1.
- FeaturedWork staggered 2-col grid still renders with 3 (left: JobFlow + NapTrip, right: Sudoku offset).
- The next pick came later as "Slab turntable" (first pass) and is now superseded by the object carousel below (v3 dark scroll-pit ink).

### Object carousel v3 (user: "no cards — the 3D objects ARE the carousel"), verified in browser this round
- Removed all slab geometry (RoundedBox turntable cards + CanvasTexture covers + makeCover) — `WorkCarousel.tsx` is now just a mount/fade controller; `ProjectModels.tsx` owns the ring.
- Ring choreography: cover-flow (φ ∈ −π..π per slot → x spreadX·φ/π, z −DEPTH·sin-curve, rotY −φ·TILT), featured = argmin|φ|, idle drift 0.035 + settle-snap, pointer tilt on the ring, per-object pedestal sway + hover wobble, individual per-model bobs/parallax (existing) do the "alive" idle.
- Focus mode: `useUI.workFocusIndex` (NEW, next to workFocusOpen) + `openFocus(i)`/`closeFocus()`. Tapping ANY object (fronted or shelved — `slotRects` hit tests) opens it: the ring tweens while the tapped object eases into the right dock (desktop) / upper half (portrait); the others shrink (presence), the DOM context strip fades out and a left detail panel stamps in (glass, scrollable, close btn, feature list, tech chips, Open/Source buttons, its own dots + ←/→ keys). Esc / tap-void / close btn leave; the object flies back and re-shelves.
- In focus: drag = showcase rotate (yaw free, pitch ±0.55, inertia; feed in `scrollStore.modelSpin`), wheel = zoom (0.75–1.55, damped); page scroll frozen via `lenisRef.stop()` for the duration so the wheel belongs to the object. Tap the expanded object again → replays its feature demo (`scrollStore.modelPulse` counter, unchanged plumbing).
- Browser-verified: idle ring renders all three; drag + throw + snap; tap fronted CV → expands right + panel; wheel zoom keeps scroll pinned; drag-rotate shows the object's back plate; tap shelved NapTrip (left slot) → brings front + expands in one gesture; Esc closes; second tap on the expanded object fired the NapTrip wake-up alarm demo. `tsc --noEmit` + `vite build` clean.
- Notes/QA rem: portrait (< 768px) focus pose is untested (browser tools can't resize); panel top = 27vh avoids the section heading; large "throw" spins (fast flick) can beat a quick tap — intended inertia, settle-snap fixes placement.

### Feature hotspots + sabotage console (this round, on top of the object carousel)
- New channels in `scrollStore`: `hotspot` (feature-row index under the pointer, null = none) and `modelAction { n, name }` (bump + name, consumed like `modelPulse`).
- `ProjectModels.tsx`: `ModelProps.feature: () => number` — the ring stage passes a closure that is only live for the *currently focused* slot; per-project `HotspotAnchors` map feature-row indexes to model-local [x, y, z, ringR]; shared `HotspotRing` swimming locator ring (pulsing additive accent ring, damps position/radius/opacity between anchors, gates opacity 0 when no row hovered).
- Per-model action slices (each name mapped in `AFDUR`): JobFlow `score` (badge pop) / `chips` (chip cascade) / `doc`+`pdf` (scan sweeps) / `kanban` (staggered dot wave); Sudoku `sabotage` = full round (demoT) / `elo` (card pulse) / `voice` (rival-cursor frenzy ×3 + scale pulse) / `engine` (keypad scramble) / `resync` (cleanse shield + mana flash); NapTrip `alarm` = full wake-up (demoT) / `sprint` (marker sprints, journey fill rides up) / `arrivals` (HUD chip alert flash + bounce) / `pin` (pin plunge + geofence snap) / `favourites` (geofence chip puff).
- `FeaturedWork.tsx` `FEATURE_ACTIONS` maps project.id + row index → action name; each feature row is now a `<button>` (RUN cursor label, hover accent bg, marker dot scales) that fires the action on click — hover in the panel draws the ring in the object; clicking replays just that feature's slice. Row hover/click are excluded from the arena close-tap logic (`a,button` widget check) and focus stays open.
- `goTo` clears `hotspot` so the locator can't ghost into a different project's anchors.
- Verified via DOM→canvas channel probes (hotspot 1 on hover of the DeepSeek row; `modelAction {n:1, name:'chips'}` on click; panel stays open; Escape closes; zero console errors) + `tsc`/`vite build` clean.
- **Visual QA completed this round (screenshots):** locator ring renders at the chips anchor on the focused JobFlow object; chips cascade after clicking the DeepSeek row (EXACT/ADJACENT/MISSING pills fly in around the ring); Sudoku — ring encircles the whole board when hovering the engine row, keypad scramble fires on click (keys reshuffled 123/456/789 → 963/452/781); NapTrip — ring wraps the destination pin/geofence, clicking the Geofenced row runs the full wake-up alarm (red WAKE UP — ARRIVING chip + WAKE UP! badge + journey fill surge + flashing geofence). ←/→ and dots switch projects mid-focus; hotspot ring clears correctly on project switch (goTo) and on close.
- Focus close hardening: Escape-close after a hard flick into # work revealed Lenis keeps the queued pre-focus target — on `start()` the page glided away to the footer. Fix in the focus scroll-lock effect cleanup (`FeaturedWork.tsx`): `lenis.start()` then `lenis.scrollTo(lenis.scroll, { immediate: true })` to anchor the target at the actual position, and `scrollStore.hotspot = null` on close so a stale hovered row can't ghost into the next session. Verified: overshoot → open focus → Escape → scrollY unchanged, section stays 2, hotspot null.

### Menu entrance polish (user: "menu modal is still not correct")
- Root cause of the "broken" look: card entrance (0.5s) ran slower than the item-mask stagger start, so mid-animation frames showed blank bordered rows. Fix: card lands in 0.42s, items start at 0.05s with 0.55s duration / 0.04 stagger; `itemsRef` deduped via `new Set` (StrictMode double-registration guard). Verified: open renders all 5 items cleanly from first frames.
- Rendered QA screenshot caught "floating pill at top" — identified as the "See all projects" pill legitimately scrolling out at the work-section tail, not a bug.

### Model redesign — site-derived identities (user rejected the first three models)
- User: the plain CV dossier / plain-board sudoku / transit-map diorama didn't like. JobFlow + co-doku were researched on their real demo sites (browser screenshots of hero, workflow guide, capabilities, lobby/profile hub); NapTrip has no public UI yet, so it got an invented, concept-true object instead.
- **JobFlow** (job-flow.devhridoy.site look: dark-violet career-suite app UI): the CV sheet was replaced by the *app window itself* — dark panel with J logo tile + "JobFlow AI" wordmark + AI chip, "GEMINI ENGINE" pill, the 01-04 workflow guide rows with gradient icon tiles (bullseye / target / layers / send, emerald for 04), APPLICATION PIPELINE track, footer tech line; floating ATS match-score dial (92 / ATS MATCH on a dark disc, violet torus), EXACT/ADJACENT/MISSING chips restyled (violet / indigo / dark), violet scan beam recolored, soft violet halo (new shared `glowTex`) behind the panel. `paper` renamed to `panel`; `PAPER` const removed; hotspot ring now takes a per-model `color` prop (JobFlow violet `#8B7CFF`, co-doku cyan `#22D3EE`, NapTrip cyan `#66FCF1`).
- **Co-doku** (co-doku.devhridoy.site = esports competitive hub): plain ELO text card replaced by a neon-wolf **avatar medallion** (canvas "apex wolf" angular line-art on a dark disc + cyan online ring, group at the old elo anchor, `elo` pulse reused on the group); "ELO 1450 / DIAMOND IV" restyled as a violet/cyan stat card below the board; violet bolt-logo tile ("Co-doku / Competitive Hub") added top-right; board cells to navy `#12142B` (NAVY const), keypad keys restyled, mana fill violet, cleanse shield cyan, rival ghosts violet+amber, highlight violet, hotspot ring cyan.
- **NapTrip** (invented "night sleeper pod" — no map anymore): floating bed diorama — mattress + blanket + pillow + breathing peach-blob passenger (sits up on the alarm), drifting Z particles (scatter on wake), crescent moon + sparkle stars, alarm clock (cream face, red bells, hands ~06:30; bells rattle + face flashes on alarm) wrapped in geofence pulse rings, `BERLIN HBF 06:42 ON TIME` departure board (flips to `DELAYED +4` red on `arrivals`), WAKE UP! badge pop, favourites heart puff, home-pin geofence cluster (`pin` plunge), and a shimmering journey arc (chevrons + riding progress spark; `sprint` brightens + speeds; wraps `% 1`). Moonlit indigo halo replaces the map card; mapTexture/fenceTex/alert-chip/DEST/youRef/fillRef/chipRef gear all removed; the 5 hotspot anchors rebuilt for the new geometry.
- Palette consts added: `VIOLET`, `VIOLET_D`, `CYAN2`, `TXT`, `NAVY`, `CARD`, `MINT`, `CREAM`, `BLANKET`, `PEACH`.
- Verified in browser (screenshots): idle ring shows all three new identities; focus close-ups per object; locator rings land on the new parts (wolf medallion / chips zone / alarm clock + board + arc + pin + heart); action slices re-tested — JobFlow `chips` cascade at the new chips zone, co-doku `engine` keypad scramble, NapTrip `alarm` full wake-up (badge + red ring storm + arc surge) and `arrivals` board flip to `DELAYED +4`; Escape-close keeps scroll at 2047, hotspot to null, front slot restored; console 0 errors (only the pre-existing THREE.Clock deprecation); `tsc --noEmit` clean.

### Visual QA checklist
1. ~~Lab entry: theme flips dark; pit bodies cluster at center-zero-G; pointer ball scatters them.~~ ✅ verified
2. ~~Portal modal E2E~~ ✅ verified (wheel-past-bottom → fills → opens with lenis locked; Escape closes, unlocks scroll, bar resets to scaleX(0))
3. ~~Menu open/close correctness~~ ✅ verified (after timing fix)
4. ~~Dark-theme DOM text legibility over the pit~~ ✅ verified
5. ~~Portal bar visibility gating~~ ✅ verified (fades in at footer only)
6. Sound toggle + ambient audio — optional final check.

### Final polish (before delivery)
- Remove DEV-only console probes: `[track]` logs in `useSectionTracking.ts`; optionally keep `window.__useUI` (dev-gated).
- Minor cleanups from the earlier list: projects.ts "DIN 5008 Raven Kritter" → "DIN 5008 DACH templates"; Header SoundToggle useless `onMouseEnter`; HeroArtifact leftover diagnostic comment.

### Browser/QA tooling notes (for me, next session)
- Dev server bg shell on 5174; use `tools.browser.tabs.open` → tab `tab_7e3d10d8-fc1f...` exists; after edits, `tools.browser.reload({tabID})` then `tools.browser.console` + `screens.take` (files returned as temp paths, auto-shown to user).
- Console diagnostics pattern (used before): temporary `console.log('[artifact-diag]', JSON.stringify({...}))` gated on DEV + frame counter inside useFrame — proveneffective.
- vite dev output file: `C:\Users\thhri\.local\share\opencode\shell\...\sh_15c5d7...out` — port info etc.
- The user may have the Review pane open (screens auto-attached in chat).

### Env/OS notes
- Windows, PowerShell. Multi-line writes: use the write tool (CRLF handled). Careful: `edit` oldString must match file EXACTLY — the tool does fuzzy extra (quotes/dashes) retries; safest to re-`read` the file section first when match fails.
- npm is fast here; node v22.

---

## 3. UPDATE � developer-portfolio restructure (2026-10-21, session 2)

User request: "This should be a developer portfolio. Dedicated section about me (bio, categorized tech stack, experience timeline). Remove unnecessary texts. Sound not working. Project cards should be the same size. Clear structure/UI-UX + mobile friendly."

### A. Vision section REPLACED by the dedicated About section
- src/sections/Vision.tsx DELETED (fluffy "Bold Engineering" + showreel reel). Same index in the section order, so the camera choreography (CameraRig FRAMES[1], physics-pit hooks at index 3) keeps working � only the comment label changed to "about".
- New src/data/profile.ts � the single source of truth the user can edit:
  - PROFILE: name/alias/role/location/timezone/tagline/openTo (mirrors the GitHub headline bi?o), links, githubStats badges (18 public repos / Pull-Shark �2 / Arctic Code Vault / shipping since 2019), 2-paragraph bio.
  - STACK: 8 categorised cards (Languages, Frontend, Backend & Data, Realtime & Media, Mobile, AI & Integrations, Motion & 3D, Workflow) � only tools verifiably used in public repos; no ESLint/other unverified claims.
  - TIMELINE: 5 milestone rows (2026, 2025 flagship builds, 2024 Chemnitz platform, 2023 first portfolio + e-shop, 2019�22 start) reconstructed from public GitHub repo creation/push dates � labelled "milestones from the public GitHub history".
- LinkedIn is auth-walled (webfetch 999) � data built from the GitHub API (/users/TanvirHasanHridoy/repos) + the shipped projects; the About section links LinkedIn rather than quoting it.
- New src/sections/About.tsx (#about, 01): display heading ("Full-Stack Developer." + outlined "Based in Chemnitz, DE."), tagline col, bio col, glass **status card** (open-to-work pulse dot, located/timezone, GitHub badges, GitHub/LinkedIn pills), 8-card responsive stack grid (sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4), <ol> timeline with accent-rail dots (mobile-safe padding), closing LinkedIn offer line. data-about-card per-card gsap reveal.
- Wiring: App.tsx imports/renders About; useSectionTracking SECTION_SELECTORS = ['#hero','#about','#work','#lab','#contact']; MenuOverlay item 02 = About ? #about; heading/eyebrows renumbered 01 about / 02 work / 03 lab / 04 contact.

### B. Copy trims (unnecessary text removal)
- Hero statement ? "I build full-stack web apps, / real-time 3D graphics & / interactive experiences."; eyebrow ? "thridoy� � full-stack engineering"; name chip kept.
- Lab sub copy ? "Throw things. The physics runs / live inside this page".
- Footer CTA ? "Let's Build / Something Great." + "Say hi!" pill; eyebrow ? "open to working-student & entry-level roles in Germany"; contact col ? "The fastest path in is LinkedIn � or browse the code on GitHub."
- Dead links removed: X/Twitter (menu overlay socials AND footer RollLink row AND footer icon row; XMark import dropped).
- Positioning updated: index.html title/meta/OG ? "Full-Stack Developer & 3D Engineer" (old file had mojibake ? encoded chars; rewritten clean UTF-8); header Monogram subtitle ? "full-stack developer"; CameraRig frame comment.

### C. Sound fix (root cause + rewrite)
- Bug: main.tsx has StrictMode ? first mount created the AudioContext, unmount DISPOSED (closed) it, remount reused the closed ref (mbRef.current ??= createAmbience() never recreated) ? toggle played into a dead context = permanent silence in dev; autoplay-suspend insurance missing entirely.
- useAmbientAudio.ts rewritten: fresh ctx per enable (effect keyed on enabled, dispose+null in cleanup), start()/stop() guard ctx.state === 'closed', 
esume().catch(() => {}), one-shot pointerdown re-arm listener while enabled, master target 0.035 ? 0.06.
- Verified end-to-end headless (instrumented window.AudioContext via addInitScript): exactly **1 context, state "running"**, toggle label flips ON, 0 console errors.

### D. Featured Work idle strip card � same size for all three projects
- Left group got min-w-0 flex-1 basis-full md:basis-auto + inner min-w-0; tag row now 	runcate (single line); description -webkit-line-clamp inline block replaced by Tailwind line-clamp-2; actions row got min-h-[46px] (NapTrip has no demo button but keeps pill height).
- Measured headless across the 3 dots: card heights **{p0:189, p1:189, p2:189}** � identical.

### E. REAL(scroll-tracking) bug found + fixed (qa artifact hunt)
- QA teleport-scrolls exposed a pre-existing stale-state bug: useSectionTracking recomputed scrollStore.activeSection ONLY from onToggle � triggers already active at teleport/restore positions never toggle ? section stayed stale (hero at #about, lab at footer, footer never reached 4). Bottom section can never END (its 'bottom 40%' line is beyond max scroll) but scrolling back up past its start fires correctly, so only the recompute path needed a catch-up.
- Fix: added ScrollTrigger.create({ start: 0, end: 'max', onUpdate: recomputeOwner() }) in useSectionTracking � every scroll update recomputes deepmost-active. Verified: hero=0, about zone=1, work=2 (all dot states), footer=4 via teleport AND natural wheel.

### F. QA tooling + artifacts
- The desktop-browser tab lost its OS window mid-session (user minimized; screenshot tool requires a visible tab) ? switched to **headless playwright-core** QA: qa-shots.mjs (temp, gitignored) drives chromium-1223 from %LOCALAPPDATA%\ms-playwright with --enable-unsafe-swiftshader + autoplay unlocked; captures 10 stops incl. natural-wheel footer, strip-height metrics, audio ctx probe; artifacts in qa-shots/ (gitignored). NOTE: import.meta.url pathname %-encodes spaces � use ileURLToPath.
- Full run: **0 console errors/pageerrors**, audio verified, cards equal, waypoints correct.
- NOT verifiable by tooling: OS-window mobile viewport � responsive CSS was reviewed manually (About grid stacks, strip card wraps via asis-full, timeline padding, focus-panel bottom sheet). User should spot-check on a phone.

### G. Files touched this session
src/data/profile.ts (new), src/sections/About.tsx (new), src/sections/Vision.tsx (deleted), src/App.tsx, src/hooks/useSectionTracking.ts (+ onUpdate fix), src/hooks/useAmbientAudio.ts (rewrite), src/components/layout/MenuOverlay.tsx, src/components/layout/Header.tsx, src/sections/Hero.tsx, src/sections/Lab.tsx, src/sections/Footer.tsx, src/sections/FeaturedWork.tsx, src/canvas/CameraRig.tsx (comment), index.html, .gitignore (+qa-shots), qa-shots.mjs (temp QA driver).
## 3. UPDATE - mobile/UX bug fixes + portrait + contact form (2026-10-21, session 3)

### A. Five reported mobile/UX bugs (fixed + headless-verified)
1. Custom cursor frozen on touch -> CustomCursor renders null unless `(pointer: fine)` matches (useState + live matchMedia change listener; the motion hook already bailed early but the elements used to persist, motionless).
2. Models hidden behind the work strip card on mobile -> (a) ProjectModels: idle cover-flow ring lifted on portrait (vw/vh < 0.85): group y -0.32 -> +0.55; focus-mode portrait ty compensated for the lift and dropped to `halfH*0.36 - 1.3` (clears the section heading, hugs the bottom sheet). (b) FeaturedWork strip card compact on mobile: big numeral + description hidden below sm (card ~160px vs 189 desktop), tighter paddings, buttons row full-width.
3. Footer CONTINUE TO SCROLL dead on mobile (no wheel events) -> touchmove up-swipe charge at the document bottom (dy/2600 per move, same bottom-gate + decay) + the bar is now a real tappable `<button aria-label="Open the labs portal">` that opens the portal directly. Desktop wheel-charge unchanged; click works everywhere.
4. Interactive blob interfering in the project section -> HeroArtifact early-returns when `activeSection >= 2` and sets `group.visible = false` (the old fade/scale/drift math kept a shrunken remnant peeking over the carousel).
5. Focus panel not wheel-scrollable + bad scrollbar -> panel container: `data-lenis-prevent` (lenis checks this ATTR BEFORE its stopped-guard, so the panel scrolls natively even while lenis.stop() freezes the page in focus mode), `overscroll-contain`, desktop `md:max-h-[65svh]` (was NONE: panel grew past the viewport, unreachable), mobile 56svh; slim 6px accent scrollbar + `scrollbar-width: thin` scoped to `[data-focus-panel]`. QA probe: real CDP wheel input scrolled scrollTop 0 -> 247 (content 830 / client 583).

### B. Contact form in the footer (mailto composer, no backend)
> Superseded by §8B: the mailto composer was replaced by a private endpoint; no personal email or `mailto:` remains in the app.
- name/email/message -> `window.location = mailto:CONTACT_EMAIL?subject=...&body=...`; subject "Portfolio inquiry - {name}", body = message + signature lines.
- `src/data/profile.ts`: `export const CONTACT_EMAIL = ''` = wire-me mode: submit disabled + eyebrow hint "email form is getting wired - the fastest path right now is LinkedIn."; setting a real address activates the button with no other change.
- Footer grid restructured: located | socials (now also holds the icon row + the (c) line on md+) | form glass card `md:col-span-2`; mobile legal line under the grid. New `.field` CSS (14px radius, muted placeholder, accent focus ring); Send icon.

### C. About portrait
- `PROFILE.photo = '/portrait.jpg'` in profile.ts (drop the file into `public/` to go live).
- Status card restructured into an id-card head: photo tile 88/104px rounded (real `<img>` with onError -> "TH" monogram fallback tile) + open-to-work pulse pill + display name + "FULL-STACK DEVELOPER . thridoy*" line; located/timezone/github/buttons body unchanged below.

### D. QA (qa-shots.mjs extended)
- Desktop 1440x900 pass + NEW mobile pass (390x760, hasTouch + isMobile emulation): **0 console/page errors on both**.
- Verified: cursor elements = 0 on touch; mobile strip height ~160 + description display:none; focus panel scrolled by real wheel; form present with disabled submit + hint; portal opens via desktop click AND mobile tap (aria-hidden flips to false); monogram fallback active until portrait.jpg is dropped; audio ctx running; sound label on.
- About portrait probe: img absent -> monogram tile renders (expected until the file exists).

### E. Files touched this session
src/components/cursor/CustomCursor.tsx, src/canvas/HeroArtifact.tsx, src/canvas/ProjectModels.tsx (portrait ring lift + focus-ty compensation), src/sections/FeaturedWork.tsx (compact strip + panel scroll/max-height), src/sections/Footer.tsx (form + touch charge + tappable bar), src/sections/About.tsx (portrait id-card), src/data/profile.ts (photo + CONTACT_EMAIL), src/styles/index.css ([data-focus-panel] scrollbar + .field), qa-shots.mjs (desktop + mobile passes).

### F. QUEUED (user-chosen model rebuilds, next session)
- Targeted rebuilds per the user's briefs: JobFlow AI = site-faithful dark-violet window + real end-to-end workflow interactivity (scan CV -> guide rows tick 01-04 -> ATS dial spins -> EXACT/ADJACENT/MISSING chips). co-doku = the real board from the site + multiplayer made visible (rival "ghost" board playing alongside, VS/ELO HUD, P2P-voice nod). NapTrip = person asleep in a train chair, window with passing city lights, phone pulsing a GPS direction arrow, geofence -> wake.
- Portrait: user drops public/portrait.jpg; contact email: set CONTACT_EMAIL in profile.ts.

## 4. UPDATE - project model rebuilds + portal cursor + keyboard accessibility (2026-10-22, session 4)

### A. The three 3D models rebuilt (all CanvasTexture, no external assets)
- **JobFlow AI**: site-faithful dark-violet app window (logo bar, step rail, 4 workflow rows, outcome footer) + sliding CV sheet with scan line. 5.4s loop: CV slides in -> rows 01-04 tick behind a highlight band -> ATS dial needle sweeps -2.1 to 92 -> EXACT / ADJACENT / MISSING chips cascade. Feature rows map to score / chips / doc / kanban / pdf; hovering row 2 (DIN templates) also reveals the CV.
- **co-doku (Sudoku Showdown)**: real 9x9 board texture with white givens, mint player digits, hover cell; a second rival board angled behind-right keeps filling amber digits with a hopping cursor; SOLVER_2295 VS RIVAL_3948 ELO scoreboard, Easy/timer/lives/Exit strip, numpad with counts and a P2P-voice equaliser pill. Board now uses a generated valid 30-given puzzle with a unique solution (player + rival + engine hints all come from the solved grid), so it is actually solvable. Actions: elo / sabotage (ink blots) / voice (swell + EQ) / engine (solver hints) / resync (flash).
- **NapTrip**: night-train compartment - scrolling city-light texture, moon/stars, VBB "BERLIN HBF / DELAYED +8" board; reclined seat, sleeping passenger with breathing + wake jolt, neck pillow, blanket, arm on the armrest; larger phone with a live GPS map, pulsing arrow/rings, geofence pin, alarm clock and a rail with chevrons. Actions: alarm / sprint / arrivals / pin / favourites.

### B. Mobile focus framing
- Focus mode on portrait hides the section heading (`max-md:hidden`) so the object owns the stage; ProjectModels lifts the object to `halfH*0.36 - 0.2` and scales it `0.64` (was `0.68`, `- 1.3`). All three objects now sit fully above the bottom sheet at 390x760 instead of being clipped mid-board/window.
- Focus panel remains a 56svh bottom sheet; feature rows respond to keyboard focus as well as hover.

### C. Lab portal cursor bug (root cause)
- `.cursor-root` was `z-index: 60`; the About & Labs portal overlay is `z-[65]`, so once the portal opens the custom cursor painted behind the blurred backdrop. Raised the cursor to `z-index: 80` (above portal 65 and preloader 70). Verified: dot lands at the pointer over the open portal (computed z 80, screenshot).

### D. Keyboard accessibility
- **Skip link** as the first tab stop ("Skip to selected works" -> #work); reveal-on-focus pill in CSS; next Tab lands on the carousel arena.
- **Labs portal**: `aria-modal`, `inert` while closed, focusable scroll region, initial focus on Close, full Tab/Shift+Tab trap, Escape closes, focus returns to the trigger on close.
- **Menu**: `inert` while closed, focus moves to the first nav item on open, Escape closes, focus returns to the Menu button.
- **Featured Work**: arena is now `tabIndex=0` with role=application + aria-keyshortcuts; ArrowLeft/Right tween the ring, Enter/Space opens focus mode; a custom accent reticle + "arrow keys browse - enter to open" hint replaces the giant outline (focus-visible only). Opening focus mode hands focus to the panel Close button; closing returns it to the arena. The hidden idle strip is `inert` in focus mode. Both project tablists support ArrowLeft/Right (guard against double-handling; global focus-mode arrow handler ignores `defaultPrevented` and text fields). Feature buttons fire the model hotspot on focus/blur.
- Portal/menu focus effects use `preventScroll`; reduced DOM focus churn while switching projects.

### E. QA (headless chromium, SwiftShader)
- `tsc --noEmit` + `vite build` clean.
- Desktop 1440x900 + mobile 390x760 (touch) full pass: 0 console/page errors; portal opens by click/tap; contact submit still disabled + hint; audio context running.
- Keyboard probes: skip link -> #work + next Tab = arena; ArrowRight 0 -> 1, Enter opens focus 1; Tab from arena reaches Close then feature rows; Escape returns focus to arena; portal Close <-> "Back to the work" tab wrap; PageDown scrolls the portal region (274px at 620px viewport); menu focus in/out verified; cursor dot at (717,437) z=80 over the portal.
- Model screenshots re-checked on desktop and mobile for all three projects (idle, demo actions, focus framing).

### F. Files touched this session
src/canvas/ProjectModels.tsx, src/sections/FeaturedWork.tsx, src/components/layout/PortalOverlay.tsx, src/components/layout/MenuOverlay.tsx, src/App.tsx, src/styles/index.css, HANDBOOK.md.

### G. Still queued (user-supplied)
- Nothing. The portrait slot was removed on purpose (no photo or CV on the site), and the footer form posts to Formspree by default (`CONTACT_ENDPOINT` in `src/data/profile.ts`; `VITE_CONTACT_ENDPOINT` overrides it). JobFlow's repo is private: don't link it. JobFlow uses DeepSeek, Gemini, OpenRouter and GWDG's SAIA. Later sections that say otherwise are history.

### H. Content and navigation rework (2026-12-29, wins over older sections)
- Page order is hero, work, about, lab, contact. `SECTIONS` in `useSectionTracking.ts` maps each anchor to its camera framing.
- From 900px the header shows section links (`src/data/navigation.ts`); below that, "Let's talk" and the menu card.
- The labs portal, tech-stack carousel, status badges and "Say hi!" button were removed. The hero sculpture shows in the hero only.
- The sound switch lives in the Lab, and in the header while sound is on.
- The email address appears only in the privacy notice.

### I. Visual and motion pass (2026-12-29)

This replaces whatever older notes say about the preloader, hero blob, cursor, wheel zoom, focus-panel hints and the Lab.

- **Text:** nothing below 14px (13px on phones), no uppercase labels. `.eyebrow` is now a plain small label in the body font.
- **Width:** `.page-x` sets the gutters and caps content at 1440px. Use it on every section.
- **Theme:** `utils/theme.ts` reads the device setting; an inline script in `index.html` applies it before the first paint. The Lab and Contact are always dark.
- **Hero:** the shader blob is gone. The three project objects stand in the empty area above the headline (`scrollStore.heroStage`, measured in `Hero.tsx`) and scroll away with it. `WorkCarousel` cuts between hero and ring, it never tweens across the page.
- **JobFlow object:** redrawn on the live site's light look. Positions are texture pixels passed through `jfX`/`jfY`, so painted and live parts stay aligned. Change `public/og.jpg` too if it changes again.
- **Canvas fonts:** use the `... Variable` family names; the scene waits for them. Without the suffix, canvas text silently falls back to a system font.
- **Bloom:** threshold 0.9, so white surfaces stay crisp. `JF_SHADE` sits just below it.
- **Motion:** no intro; only the hero headline animates in (0.6s). One magnetic button (hero). One static grain layer (CSS).
- **Cursor:** the system cursor everywhere, except a "Drag"/"Grab" disc over 3D objects (`data-cursor` with a value).
- **Details panel:** opening it plays feature 1 after a second. Clicking a feature plays it. Zoom by buttons, pinch or trackpad pinch; the wheel scrolls the page, and leaving the section closes the panel.
- **Lab:** the canvas publishes each shape's screen circle in `scrollStore.pit.shapes`; `Lab.tsx` hit-tests presses and sets `pit.held`. A non-passive `touchstart` stops the page scrolling only when a finger lands on a shape.
- **Pausing:** `SceneCanvas` fades out and stops rendering in About and Contact.

## 5. UPDATE - Featured Work responsive review: models + card consistency (2026-10-22, session 5)

### A. Review scope
- Reviewed the whole Featured Work section before coding at 10 viewports: 2560x1440, 1920x1080, 1440x900, 1024x768, 834x1112, 768x1024, 430x932, 390x844, 360x800, 320x568.
- For each size: idle carousel plus focus mode for all three projects (JobFlow, Sudoku Showdown, NapTrip), console/page errors, strip-card geometry, focus-panel geometry.

### B. Before findings
- Desktop/tablet landscape: models were fully visible, but JobFlow's card was 24px taller (220/196/196 at XL/L, 213/189/189 at 1440, 201/177/177 at 1024) because its description rendered a third line while the others clamped to two.
- Portrait tablets 834x1112 and 768x1024: focus still used the desktop side panel. The enlarged model overlapped the heading/panel, and NapTrip's right edge was clipped. (Before cards: 265/241/241.)
- Phones 430/390/360: models were fully visible; cards were 160/160/159. NapTrip had no demo link, so its "Open project" action disappeared entirely.
- 320x568: cards were 160/183/159 because "Sudoku Showdown" wrapped; the heading also wrapped to two lines and the idle model overlapped it.

### C. Changes
- **Shared focus layout switch** (`SHEET_LAYOUT_QUERY = '(max-width: 767.98px), (max-aspect-ratio: 85/100)'`): phones and portrait tablets now use the bottom-sheet composition; desktops/landscape tablets keep the side panel. The header is hidden whenever focus opens in sheet layout.
- **Portrait-tablet sheet**: centered `max-w-[640px]`, `left/right-4`, `md:max-h-[52svh]` (phones stay 56svh), bottom 16px above the viewport. Panel top: 518px @834, 476px @768.
- **Model framing**: portrait focus scale is now `0.74` for widths >=700px (tablets) and stays `0.64` on phones; the larger tablet band is filled without touching the sheet. All three models clear the panel (including Sudoku's numpad).
- **Card consistency**: description moved into an `sm:block` wrapper with an inner `line-clamp-2`; title row gap tightened to 8px on phones; title min reduced to 1.2rem. All cards now equal height at every tested viewport, including 320.
- **Open project action**: one `OpenProjectButton` used by both the strip and focus panel. Projects with a demo keep the Magnetic link; NapTrip renders a real disabled button with identical footprint/position (`aria-disabled`, label "Open project — live demo coming soon", title hint, opacity 45). GitHub / View source stays aligned to its right.
- **320 heading**: local `.display-lg.work-heading` rule at <=340px keeps "Featured Work" on one line (33.6px at 320) without affecting larger screens.

### D. After metrics (card heights: JobFlow / Sudoku / NapTrip)
| viewport | before | after |
| --- | --- | --- |
| 2560x1440 | 220 / 196 / 196 | 196 / 196 / 196 |
| 1920x1080 | 220 / 196 / 196 | 196 / 196 / 196 |
| 1440x900 | 213 / 189 / 189 | 189 / 189 / 189 |
| 1024x768 | 201 / 177 / 177 | 177 / 177 / 177 |
| 834x1112 | 265 / 241 / 241 | 241 / 241 / 241 |
| 768x1024 | 265 / 241 / 241 | 241 / 241 / 241 |
| 430x932 | 160 / 160 / 159 | 160 / 160 / 160 |
| 390x844 | 160 / 160 / 159 | 160 / 160 / 160 |
| 360x800 | 160 / 160 / 159 | 160 / 160 / 160 |
| 320x568 | 160 / 183 / 159 | 160 / 160 / 160 |

- Portrait focus panels: 834 -> y518 h578; 768 -> y476 h532; models sit fully above. 1024 landscape keeps the side panel (y207 h499). Phones: 430 y394/h522, 390 y355/h473, 360 y336/h448, 320 y234/h318.
- NapTrip disabled button occupies exactly the same x/y/158x45 footprint as JobFlow/Sudoku's live link; GitHub button remains at the same x on all three.
- 0 console/page errors across all 40 screenshots.

### E. QA
- `npx tsc -b` / `tsc --noEmit` and `npm run build` clean.
- Keyboard: skip link -> work, next Tab -> arena; Enter opens focus and focuses Close; Tab reaches the first feature; Escape returns focus to the arena. Verified at 1440x900, 834x1112 and 390x844. Header hidden in sheet-layout focus and restored after close.
- Portal/menu focus traps untouched and still pass (a11y-check2: portal scroll 274px, focus return, 0 errors).
- Playwright: SwiftShader headless Chromium; touch/DPR2 for tablet/phone viewports.

### F. Proof
- `C:\Users\thhri\AppData\Local\Temp\opencode\sizes-proof\before\` — 10 pre-change contact sheets (idle + focus 0/1/2) and `metrics.json`.
- `C:\Users\thhri\AppData\Local\Temp\opencode\sizes-proof\after\` — final full-screen shots, canvas crops, `report.json`, and `sheets/` 2x2 contact sheets.
- `C:\Users\thhri\AppData\Local\Temp\opencode\sizes-proof\cards\` — 1440 strip-card crops and NapTrip focus-panel bottom with the disabled button.
- Each contact sheet tile order: top-left idle, top-right focus JobFlow, bottom-left focus Sudoku, bottom-right focus NapTrip.

### G. Files touched this session
src/sections/FeaturedWork.tsx, src/canvas/ProjectModels.tsx, src/styles/index.css, HANDBOOK.md.

### H. Notes / still queued
- No external 3D assets introduced; all model textures remain CanvasTextures.
- 320x568 header nav overflow (Menu pill slightly clipped) was fixed in session 9 (see §9); the work heading/model collision at 320 is fixed.
- Still waiting on user-supplied `public/portrait.jpg`; contact is now `VITE_CONTACT_ENDPOINT` (§8B).
- Committed locally only; not pushed.

## 6. FIX - footer "continue to scroll" portal charge on touch (2026-10-22, session 6)

### A. Problem
- Phone users could not fill the "continue to scroll" bar by swiping at the bottom, so the About/Labs portal never opened from the gesture.
- Reproduced with CDP touch swipes at 390x844: the bar only reached ~0.00005 after 8 full up-swipes.
- Two causes: the bottom gate required an exact 4px hit (`limit - scrollY >= 4`), and the touch charge (`dy / 2600`) was almost completely erased by the 0.0025/frame self-bleed between swipes. A 360px swipe added ~0.07, then ~350ms of bleed removed most of it.
- Mobile dynamic URL bars can also leave the document a few dozen px short of `scrollHeight - innerHeight`, so the exact 4px gate may never pass on a real phone.

### B. Fix
- `nearBottom()` now accepts a band: 10% of `innerHeight`, clamped to 32-120px, instead of 4px.
- Touch charge changed from `dy / 2600` to `dy / 400`; wheel charge from `deltaY / 3000` to `deltaY / 2000`.
- Self-bleed reduced from 0.0025 to 0.0011 per frame so consecutive thumb swipes accumulate.
- Tap-to-open remains the zero-gesture fallback.

### C. Verification
- CDP touch swipes at 390x844, 430x932 and 320x568: one swipe fills 58-86% of the bar; the second swipe opens the portal. Before: 8 swipes did not open.
- Mid-page swipe does not open the portal. Desktop: 5 wheel ticks at the bottom open it. Tapping the bar still opens instantly and focuses Close.
- 0 console/page errors; `npm run build` clean.
- Proof screenshots: `C:\Users\thhri\AppData\Local\Temp\opencode\scroll-fix\` (`phone-after-one-swipe.png`, `phone-portal-open.png`).

### D. Files touched this session
src/sections/Footer.tsx, HANDBOOK.md.

### E. Notes
- Committed locally only; not pushed.

## 7. POLISH - Featured Work render quality, locators, affordance, cursor, procedural audio (2026-10-22, session 7)

### A. Render quality
- DPR cap raised from `1.5` phone / `1.75` desktop to `[1, 2]`; phone canvases now render at native 2x instead of being upscaled.
- `EffectComposer multisampling` is no longer `0`: 4 samples on desktop, 2 samples on phones/low-core machines. This is the path that actually anti-aliases the postprocessed render target; the renderer-level `antialias` flag was previously unused.
- CanvasTexture anisotropy raised from `4` to `8` on every generated surface, sharpening angled text and UI labels.
- Procedural environment map resolution raised from `256` to `512` for cleaner reflections.
- Renderer set to `stencil: false`; existing bloom/vignette/noise grade preserved.

### B. Feature locator
- Root cause of “sometimes invisible”: the locator was a flat ring in model space with depth testing on — it could be occluded by the model or turn edge-on as the object rotated.
- `HotspotRing` now billboards to the camera every frame, draws with `depthTest={false}` at a high render order, and has a bright white target dot.
- Ring opacity/radius strengthened; minimum radius clamped to `0.4` so small anchors remain legible.
- Verified on desktop and phone with the model rotated (`desktop-hotspot-rotated.png`): the ring stays visible through geometry and at oblique angles.

### C. Affordance + cursor
- Feature panel now shows a **HOVER TO LOCATE / TAP TO LOCATE** chip with a pulsing crosshair, plus the instruction “Hover or focus a feature to point it out on the object. Click to run it.”
- Every feature row reveals a crosshair icon on hover/focus; rows expose `data-cursor="LOCATE"`, `data-sfx="locate"`, and the locator hint via `aria-describedby`.
- Feature hover/focus drives the locator; click pins it and runs the model action. Keyboard focus is covered with an explicit locate cue.
- Project model hover cursor now reports **DRAG** (was `OPEN`/`ROTATE`); verified through the arena annotation and the custom cursor label.
- Added a reduced-motion-aware `locator-cue` pulse in `index.css`.

### D. Procedural audio (zero external assets)
- New `src/audio/engine.ts` owns one AudioContext with the ambient bed plus cues: `hover`, `locate`, `run`, `model`, `blob`, `impact`, `open`, `close`, `switch`, `portal`, `enable`.
- Cues are synthesized with oscillators, filtered noise, envelopes, stereo panning, and a shared compressor; ambient bed remains brown noise + detuned sub pad.
- Cues are wired to feature hover/locate/run, model hover, project open/close/switch, portal open/close, hero blob excitement (pointer speed), and Lab collision impacts (throttled 180 ms / speed > 1.3).
- The engine only exists while the header sound toggle is on; `playCue` is a no-op when muted. Enabling fades in ambience and plays a soft power-on cue.
- New delegated `useHoverSounds` adds quiet hover ticks across `[data-cursor]`, links, and buttons; `data-sfx` can select `locate` or opt out with `none`.

### E. QA
- `npm run build` clean.
- Desktop 1440x900 and phone 390x844: 0 console/page errors; model text/edges visibly sharper in before/after crops.
- Responsive focus pass at 320x568, 768x1024 and 1024x768: `overflowX = 0`, panel/right-side locator icons in bounds, 0 errors.
- Audio probe: 0 oscillators while sound is off; enabling creates ambient + enable cue; model hover, feature locate, feature run and hero blob each add nodes; muted state adds none.
- Cursor probe: arena annotation and custom cursor label both read `DRAG` over the project; feature rows read `LOCATE`.
- Keyboard focus probe: focusing a feature row sets the correct hotspot and leaves the locator visible.

### F. Notes / queued
- No external 3D or audio assets introduced.
- Real-device cost of DPR 2 + MSAA has not been measured; adaptive quality is the next planned pass.
- Still waiting on `public/portrait.jpg` and a non-personal contact endpoint/address strategy.
- Committed and pushed as the session-7 checkpoint.

## 8. PASS - adaptive quality, private conversion, locator accuracy, focus polish, JobFlow model (2026-10-23, session 8)

### A. Adaptive render quality
- Added `src/canvas/QualityGovernor.tsx`; wired into `SceneCanvas` so the single persistent canvas starts at native DPR capped at 2 and samples frame pacing in 1.8s windows.
- Warm-up is 2.6s; sustained FPS below 42 drops DPR by 0.25 (floor 1), above 57 raises it back toward the cap; a 3s cooldown follows every change. Hidden tabs reset the window instead of poisoning the sample with a suspended-frame gap.
- `?quality=high` locks native DPR for visual QA; `?quality=low` pins DPR 1. MSAA stays at the initial tier (4 desktop / 2 compact) because changing composer samples at runtime would rebuild the post stack.
- QA at 1440x900 with DPR 2 (SwiftShader): high = 2, low = 1; auto stepped `2 -> 1.75 -> 1.5` under software rendering, and CPU-throttled auto also dropped cleanly. 0 console/page errors.
- The DPR cap is still 2 rather than native 3 on phones; that remains the performance/memory tradeoff.

### B. Conversion without exposing personal data
- Contact now posts to a private `VITE_CONTACT_ENDPOINT` (Formspree, Web3Forms, Basin, or a serverless route). No CV download, personal email, or `mailto:` exists in the app; the only email-looking string is the `you@company.com` placeholder.
- Added `.env.example` with setup notes; `.gitignore` keeps local env files private while allowing the example. Configure the variable in Vercel as well as locally.
- When the endpoint is missing the submit is disabled, the footer explains that the direct form is offline, and a prominent **Message on LinkedIn** CTA is the fallback. On a send error the same LinkedIn CTA appears instead of leaving the user at a dead end.
- Submission uses JSON, trims fields, includes a hidden honeypot, and exposes sending/sent/error states through `role="status"` / `aria-live`. The form is async and never navigates.
- QA with a temporary endpoint and mocked responses: enabled submit posted `{name,email,message,_subject,source}`, then cleared fields and showed "message received"; a mocked 500 kept the fields, showed the error, and revealed the LinkedIn fallback. The unconfigured 5174 build shows disabled submit + LinkedIn CTA, honeypot `tabIndex=-1`, 0 overflow.
- Still blocked on a real endpoint/provider; until one is supplied, LinkedIn is the live conversion path.

### C. Feature locator accuracy
- Root cause: `HotspotRing` anchors lived outside the model groups that receive pointer parallax. Moving the pointer toward the feature panel rotated the panel/board while the ring stayed in world space, so the ring drifted off the part it was supposed to mark.
- JobFlow now has two rings: the app-face ring (ATS gauge, kanban, PDF) lives inside the rotating `panel`, while the external ring (chips, CV sheet) stays in root space. `HotspotRing` gained an `only` filter so each ring only claims its own feature indices.
- Sudoku's ring moved inside the board group; NapTrip's ring moved inside the pod group. Both now follow the same pointer tilt as their targets.
- Recalibrated anchors: Sudoku P2P voice now centres the equalizer; Sudoku control strip centres the timer/controls; NapTrip departure board sits on the board (not above it); JobFlow gauge/board/PDF anchors are derived from the texture coordinates.
- Skill chips now fly out while their feature row is hovered, so the locator no longer points at empty space. JobFlow score gauge, PDF button, and kanban board are always visible targets.
- `LOCATE` cursor reduced 68px -> 60px; the label still fits and the disc blocks less feature copy.
- Touch interaction is now truly two-step: first tap locates, second tap runs the animation. Pointer enter/leave ignores `pointerType === 'touch'`, and focus only claims a hotspot for keyboard/pointer users. Desktop hover + click remains one-step.
- QA: all 15 anchors were exercised on desktop under pointer tilt, plus the JobFlow external chips/CV ring; mobile focus at 390x844 with no overflow. Custom cursor probe reports 60x60 with label `LOCATE`; actual row hover set hotspot 0, click ran `score`, mouse leave cleared it.

### D. Focus-mode polish
- Added a visible reset-view button (yaw, pitch, velocities, zoom) next to Close; verified it returns `modelSpin` to `{yaw:0,pitch:0,zoomTarget:1}`.
- Close is the initial focus target. Keyboard hints are explicit in the panel; `←/→` switches projects and Escape closes.
- Removed the desktop overlay hint chip that duplicated the header copy. On the phone bottom-sheet layout, the hint now lives inside the panel (`drag to rotate · tap to replay`), so it cannot cover the model.
- Feature instructions are responsive: desktop says hover/focus + click; touch says tap to locate, tap again to run.
- QA at 390x844: panel fits with `overflowX=0`, reset/close 40x40 and in bounds, model clear above the sheet; no console/page errors.

### E. JobFlow model
- The ATS match score is now **on the application surface**, inside the right-hand ATS card: static outer gauge, score texture, white needle that sweeps only during the score action. It no longer rotates as a separate floating badge.
- The gauge anchors live in the panel's rotated space, so the locator follows the tilt.
- Added a distinct green **PDF EXPORT** pill (`VECTOR · DIN 5008`) with its own locator target.
- Added a compact four-column kanban board baked into the app (`SAVED / TAILORED`, `APPLIED`, `INTERVIEW`, `OFFER`) with counts, role cards, match percentages, an empty "AWAITING LOOP" interview target, and a violet column glow that walks the board during the kanban action.
- Kept the intentional four-column simplification (the reference has five; `REJECTED` is omitted to fit the miniature). Skill chips (`EXACT`, `ADJACENT`, `MISSING`) still fly out on the chips action/hover.
- Overall model text remains generated CanvasTextures; no external assets.

### F. QA summary
- `npm run build` clean (`tsc --noEmit` + Vite production build).
- Desktop 1440x900: all three models, all 15 feature anchors, focus reset, cursor size, JobFlow chips/PDF/kanban, contact states; 0 console/page errors.
- Mobile 390x844 (touch/DPR2): focus sheet, no horizontal overflow, reset, feature rows, footer CTA; 0 console/page errors.
- Contact mocked 200 and 500; quality high/low/auto; no page errors (the mocked 500 produces the expected browser network log).
- Proof: `C:\Users\thhri\AppData\Local\Temp\opencode\tilt-shots\`, `...\crop-shots\`, `...\hover-shots\`, `...\action-shots\`, `...\mobile-shots\`. QA scripts were temporary and removed before commit.

### G. Files touched this session
`src/canvas/QualityGovernor.tsx` (new), `src/canvas/SceneCanvas.tsx`, `src/canvas/ProjectModels.tsx`, `src/components/cursor/CustomCursor.tsx`, `src/data/profile.ts`, `src/sections/FeaturedWork.tsx`, `src/sections/Footer.tsx`, `src/store/store.ts`, `.env.example`, `.gitignore`, `HANDBOOK.md`.

### H. Notes / still queued
- Configure `VITE_CONTACT_ENDPOINT` before launch; the form intentionally remains disabled otherwise.
- `public/portrait.jpg` is still user-supplied; the About card keeps its monogram fallback.
- Project archive / engineering-notes page (point 5) remains queued; no routes or nav entries added.
- The case-study page concept was discussed but **not implemented** in this pass.
- Committed locally only; not pushed.

## 9. POLISH - small-screen fit, contrast, preloader/footer cleanup (2026-10-23, session 9)

### A. Header + menu at phone widths
- Fixed the pre-existing 320px header clipping: header padding is now `p-4 sm:p-5 md:p-7`, action gaps shrink to `gap-1.5`, the sound state label is hidden below 380px (the animated EQ + `aria-label`/`title` carry it), and a `<=359px` rule compacts all header pills (0.78rem, tighter padding).
- Measured right edges: 304/320, 344/360, 364/380, 374/390 — no clipped action at any phone width; the document never gains horizontal scroll.
- The menu card now has `max-h-[calc(100svh-6.5rem)]`, `overflow-y-auto`, `overscroll-contain`, a thin scrollbar, and `data-lenis-prevent`. On a 568x320 landscape phone the wheel scrolled the card `scrollTop 0 -> 263` while the page stayed at `scrollY 1000`; socials become reachable. The 320x568 card scrolls 14px; 360px+ fits without scrolling.

### B. Readability + content
- Theme-aware muted text tokens: light `#5F6276` (5.34:1 on `#F0F1FA`), dark `#9093A6` (6.50:1 on `#0A0A0E`). Both are animated by `useThemeSync`.
- Added `--c-accent-ink`: `#1A2FFB` in light, `#8B9BFF` in dark (7.75:1 for the footer clock). Used for text/icons that must stay legible on the dark Lab/Footer: clock, menu/portal numerals, social hover icons, "focus mode" label and the keyboard hint; dark focus outlines also use it.
- Timezone copy is now `Europe/Berlin · CET / CEST`, centralised in `PROFILE.timezone` and reused by the footer.
- Removed the About "full CV" phrase; the longer-story / stack-deep-dive path stays on LinkedIn, so no CV or email is exposed.
- Arena keyboard hints only render for `(pointer: fine)` now, so a programmatic touch focus cannot show "Enter to open" on a phone. Sound toggle gained a `title` alongside its visible/ARIA state.
- Removed dead `.reel-*` / `.work-*` CSS and the unreachable `XMark` menu branch.

### C. Preloader, artifact, footer portal
- **Preloader ghost fixed**: the boot labels/progress now live in `[data-pre-content]` and fade over 0.25s before the curtain starts. At `ready + 450ms` the content is `opacity: 0; visibility: hidden`, while the curtain is already at `translateY(-508.9px)` — no "THRIDOY°" text over the live page.
- **Mobile artifact contained**: on viewports `<900px` the hero sculpture fades to 0.52 (and shrinks with the existing fade-scale coupling); in About it fades fully out, so the outlined "Based in Chemnitz, DE." heading is clear. Desktop choreography is unchanged.
- **Footer portal bar no longer overlays contact content**: it is hidden until the document is within the same near-bottom band as the wheel/touch charge, and `visibility: hidden` removes it from hit-testing, tab order and the accessibility tree while hidden.
- Footer top at 320/1440: bar `opacity 0`, `visibility hidden`, bottom hit test is `P`/`DIV`, not the portal button. At the page bottom it becomes visible; clicking it opens the portal. At 1440 the bar top is 851.8px while the submit button ends at 746.5px; at 320 the bar sits below the legal line.

### D. QA
- `npm run build` clean (`tsc --noEmit` + Vite production build, 2555 modules).
- Layout sweep at 320x568, 360x800, 380x800, 390x844, 568x320, 667x375, 844x390, 768x1024 and 1440x900: no header clipping, no horizontal overflow, all three focus panels show 5 feature buttons.
- Audio at 390x844: exactly one running `AudioContext` after enabling sound; label flips to `on`; 0 console/page errors in every pass.
- Dark footer computed: muted contrast 6.50, clock (accent-ink) 7.75. Menu wheel, focus layout, contact fallback and portal interaction all rechecked.
- Proof screenshots: `qa-shots/final/320-hero-final.png`, `320-about-clean.png`, `320-menu.png`, `320-footer-top.png`, `320-footer-bottom-final.png`, `1440-footer-bottom.png` (gitignored).

### E. Files touched this session
`src/components/layout/Header.tsx`, `src/components/layout/MenuOverlay.tsx`, `src/components/layout/PortalOverlay.tsx`, `src/components/layout/Preloader.tsx`, `src/canvas/HeroArtifact.tsx`, `src/data/profile.ts`, `src/hooks/useThemeSync.ts`, `src/sections/About.tsx`, `src/sections/FeaturedWork.tsx`, `src/sections/Footer.tsx`, `src/styles/index.css`, `HANDBOOK.md`.

### F. Still blocked / deferred
- Configure `VITE_CONTACT_ENDPOINT` before launch; LinkedIn is the live conversion path until then.
- `public/portrait.jpg` remains user-supplied; the monogram fallback is live.
- Project archive / engineering-notes page (point 5) remains deferred; the case-study page is still concept-only.
- Committed locally only; not pushed.

## 10. POLISH - mobile stack carousel, glass navigation, focus alignment (2026-10-23, session 10)

### A. Mobile tech-stack carousel
- Below `sm`, the About stack is now a horizontal snap carousel instead of eight stacked cards. Cards are `min(78vw, 320px)` wide, one per view with a next-card peek; swipe and the arrow buttons both drive it. The desktop 2/3/4-column grid is unchanged.
- Added a live `01 / 08` counter, 40px previous/next buttons with disabled end states, `aria-controls`, a carousel region label, and a reduced-motion-aware scroll behavior. The native scrollbar is hidden by `.stack-carousel`.
- Mobile cards are compacted with `p-4`, tighter chip gaps, and single-line chips; desktop keeps `p-5` and the existing chip spacing. Measured card heights dropped from `258 -> 192px` at 390 and `282 -> 216px` at 320. One carousel row replaces the previous eight-card column, so the following timeline is reachable in one card height plus controls.
- QA: at 390 the eight cards are all 192px, swiping through to `08 / 08` disables Next, and the document has `scrollWidth - innerWidth = 0`; at 320 the card is 249.6px inside a 280px scroller and still has zero page overflow.

### B. Glass navigation (and existing text surfaces)
- The fixed header now owns a glass strip behind the monogram and actions: `color-mix` background from 94% to 78% opacity, `blur(20px) saturate(1.35)`, and a mask fade. It extends `1rem` below the 72px header so the fade lands under the nav rather than through the labels.
- Bitmap proof at 390: glass height 88px, header 72px; the About heading passing underneath is visibly softened instead of colliding with the monogram/buttons.
- The About cards (74% bg + blur 12), menu, focus panel (80% bg + blur 16), and Featured Work bottom strip already used translucent glass surfaces; this pass keeps those treatments and adds the missing fixed navigation layer. No new opaque blocks were introduced.

### C. Focus model / info-card alignment
- Desktop and landscape focus: moved the lifted model down from `ty = 0.14` to `ty = -0.25`, matching the side panel's vertical center. Measured panel/model center deltas: `0.4px` at 1440x900, `0.3px` at 1280x800, `0.2px` at 1024x768.
- `SHEET_LAYOUT_QUERY` is now `(max-aspect-ratio: 85/100), (max-width: 767.98px) and (orientation: portrait)`. Landscape phones no longer get the bottom sheet laid over the model.
- A short-stage branch (`max-height: 520px`, side-panel layouts only) hides the section heading and uses a compact panel at `top: calc(19svh + 1rem)`, `bottom: 1rem`, `width: min(46vw, 440px)`. This keeps the 3D model clear and centers the panel against it at 844x390 (`0.1px`), 667x375 (`0.2px`), and 568x320 (`0.1px`).
- Portrait sheet layouts remain at 700x800, 768x1024, and 390x844; the model stays above the sheet with no rectangle overlap. `ProjectModels` now mirrors the sheet rule with `aspect < 0.85 || (width < 768 && height > width)`, so narrow upright devices use the upper-band pose.

### D. QA
- `npm run build` clean (`tsc --noEmit` + Vite production build, 2555 modules).
- Focus sweep at 1440x900, 1280x800, 1024x768, 844x390, 700x800, 768x1024, 390x844, 667x375, 568x320: no panel/model overlap; header hidden in focus on sheet and short-stage layouts; 0 console/page errors.
- Carousel at 390 and 320: no horizontal page overflow; `08 / 08` reached; next disabled; arrows and counter track the nearest card.
- Header glass verified at 390 over the About heading; computed `backdrop-filter: blur(20px) saturate(1.35)`.
- Proof screenshots: `qa-shots/round10/` (`390-stack-last.png`, `320-stack-compact.png`, `390-header-glass-b.png`, `1440-focus-b.png`, `844l-focus-b.png`, `667l-focus-b.png`, `568l-focus-b.png`, and portrait sheet shots). QA scripts were temporary and removed before commit.

### E. Files touched this session
`src/sections/About.tsx`, `src/sections/FeaturedWork.tsx`, `src/canvas/ProjectModels.tsx`, `src/components/layout/Header.tsx`, `src/styles/index.css`, `HANDBOOK.md`.

### F. Still blocked / deferred
- Configure `VITE_CONTACT_ENDPOINT` before launch; LinkedIn remains the live conversion path.
- `public/portrait.jpg` remains user-supplied; the monogram fallback is live.
- Project archive / engineering-notes page remains deferred; no route or nav entry was added.
- Committed locally only; not pushed.

## 11. READABILITY - artifact recomposed away from copy (2026-10-23, session 11)

### A. Hero
- Instead of adding a permanent frosted card over the statement, the hero sculpture now clears the reading field: desktop drift `x 2.0 / y 1.0`, scale `0.90`; tablet (`<900px`) `y 1.65`, scale `0.88`; phones (`<480px`) `x -0.35 / y 1.9`, scale `0.80`. The heading, full name/location line and version marker no longer sit on the blob on any tested width.
- Removed the micro-label's old opaque glass backing; with the artifact lifted away it now sits on clear page ground. The top-right version marker keeps a page-colored `90%` chip (`.version-chip`, no blur) that is invisible on clear ground and only acts as a scrim where the sculpture grazes it.
- No new opaque blocks or full-width scrims were introduced. The existing orbit ring may still cross the headline as a thin line, but it does not affect the text's contrast.

### B. About
- The About artifact is parked right and lower (`drift x 2.5 / y -0.55`, scale `0.62`), behind the glass ID card instead of the heading/bio. The card text stays sharp over its 74% glass; the blob now reads as a tinted accent inside the card. Compact layouts still fade the artifact to zero in About.
- No changes to the About DOM, grid or card opacity were needed.

### C. QA
- `npm run build` clean (`tsc --noEmit` + Vite production build, 2555 modules).
- Swept 320x700, 360x800, 390x844, 480x900, 600x900, 768x1024, 900x800, 1000x800, 1024x768, 1200x800, 1280x800 and 1440x900; no horizontal overflow, 0 console/page errors.
- Hero statement, `S M TANVIR ...` line and version marker clear the artifact at all tested widths; About heading/bio clear at 900/1000/1024/1200/1280/1440, card text sharp. Proof: `qa-shots/readability/` (gitignored).
- Final commit is local only; nothing pushed.

### D. Files touched this session
`src/canvas/HeroArtifact.tsx`, `src/sections/Hero.tsx`, `src/styles/index.css`, `HANDBOOK.md`.

### E. Still blocked / deferred
- `VITE_CONTACT_ENDPOINT` still unconfigured; LinkedIn fallback remains live.
- `public/portrait.jpg` remains user-supplied; monogram fallback is live.
- Project archive / engineering-notes page remains deferred; no route or nav entry was added.

## 12. CO-DOKU - showcase object rebuilt on the live site's new look (2026-12-04, session 12)

### A. Model (`CodokuModel`, replaces `SudokuModel` in `src/canvas/ProjectModels.tsx`)
- Rebuilt from co-doku.devhridoy.site's "Nordic dark" theme tokens: bg `#0B1120`, panel `#0F172A`, border `#1E293B`, accent (you) `#818CF8`, opponent `#FBBF24`, success `#34D399`, danger `#FB7185`, info/partner `#22D3EE`, user digits `#C7D2FE`. Canvas text asks for Outfit (the live font) and falls back to the bundled Plus Jakarta Sans.
- Parts: brand bar with the split-bolt logo traced from the live SVG + ranked ELO pill; live race bars (you vs rival, 90% mark); the in-game strip (EASY · timer · hearts · Quit); your board (row/col/box highlight like the live board); the rival's angled board with keypad and name tag (left); the side tool panel with Undo/Redo/Notes/Erase/Hint(2) and the 3×3 "N left" keypad (right); the mana reactor ring (bottom right); voice + "3 watching" pill (bottom left); the amber Daily Challenge card with its 7-day row (bottom).
- The painted grid inset (`BOARD_PAD`) is now part of the cell maths, so hover/hint/beacon cells line up exactly with the painted grid.

### B. Feature rows → actions (`FEATURE_ACTIONS['sudoku-online']`)
- `race` — both players sprint; the amber aura flashes once the rival passes 90%; you finish and "+15 ELO" pops off the ranked pill.
- `sabotage` — mana fills, Ink Splat flies reactor → rival board (65), mana refills, Keypad Scramble shuffles the rival keypad (90), then the rival's Cleanse & Shield sweep wipes the ink and restores the keypad.
- `daily` — the week's days tick in amber one by one, the "7-day streak" badge pops.
- `hint` — the Hint button glows, the proving row + box light up, the technique is named (Naked Single → Hidden Single → Pointing Pair → X-Wing → Swordfish, one per hint), then the digit lands with a keypad flash.
- `coop` — the partner's Point-to-Cell beacon pings, their cursor slides in and a cyan digit lands; voice bars energise.
- A tap on the object runs `race` + `sabotage` together.

### C. Copy
- `projects.ts`: title is now **Co-doku** (id stays `sudoku-online`); description, tech (`PWA · offline` replaces Zustand) and the five features were rewritten from the live site's game-modes guide. `PortalOverlay` link label/note updated to match.

### D. QA
- `npm run typecheck` clean; 0 console errors. Checked carousel + focus mode at 1440x900 and each of the five feature actions; carousel at 375x812. Phone focus mode places the object the same way as JobFlow (unchanged behaviour).

### E. Files touched this session
`src/canvas/ProjectModels.tsx`, `src/data/projects.ts`, `src/sections/FeaturedWork.tsx`, `src/components/layout/PortalOverlay.tsx`, `HANDBOOK.md`.


## 13. REBUILD - pages, two languages, speed (2026-12-29)

This section wins wherever an older one disagrees. The preloader, ScrollTrigger
sections, drei, footer portal, `SceneCanvas`, `App.tsx` and the
`useThemeSync` hook described above no longer exist.

**Pages.** `src/routes.ts` lists every page. Each exists in English and, under
`/de`, in German. `src/page.tsx` loads one page's component and texts; the browser
(`main.tsx`) and the build (`entry-server.tsx`) both go through it, so the
markup always matches. Links are plain `<a>` tags: there is no client-side
router, and `@view-transition` in `index.css` does the cross-fade.

**Build.** `npm run build` = type-check, client build, server build, then
`scripts/prerender.mjs`, which writes one HTML file per page and language, with
title, description, hreflang and preloads, and the sitemap. `vercel.json` has
`cleanUrls`, so `/work/jobflow` serves `work/jobflow.html`.
A new page needs: a key in `ROUTES`, a case in `page.tsx`, an entry in
`meta.ts` (pages with their own content file bring their own title).

**Texts.** `src/i18n/{en,de}.ts` for everything short (German is typed against
English, so a missing text is a build error), `src/content/work` and
`src/content/notes` for the long ones, `src/pages/Legal.tsx` for Impressum
and privacy. Change both languages together. Only write what can be checked in the
code or on the live sites. The privacy notice must list whatever is stored or sent.

**Hero tiles.** Each tile is a link. Its colour (`.tile-fill`, z-index -1) is
behind the canvas (0) and its label (10) in front. `Hero.tsx` measures the tiles
into `scrollStore.heroStage`; `ProjectModels.tsx` fits each object into its tile
(`EXTENT`). `body` must have no background, or it hides the colours. Pictures in
`public/objects` stand in until `sceneReady`, and stay if WebGL is missing.

**3D code.** Loaded after the page, when the browser is idle (`Scene.tsx`).
`canvas/Renderer.tsx` replaces R3F's `<Canvas>` and registers only the Three.js
classes the scenes use. A new JSX element must be added to its `extend()` call.

**Motion.** `utils/motion.ts`: `data-motion-off` on `<html>`, from the header
button or the device setting. Models freeze but still play a feature on request.

**Without JavaScript.** Everything is readable; add `needs-js` to controls that
would do nothing.

**Videos and the app file.** See `src/media/README.md`. Nothing shows until a
file with the right name is there.

**Job match.** `src/match/skills.ts`: names, spellings and where each skill can be
seen. Only list a project that really shows it. The page says "about 80" skills.

**Pictures of the objects.** `public/objects/<slug>.webp` (whole object) and
`<slug>-1..5.webp` (features, in `FEATURE_ACTIONS` order) are screenshots of the 3D
models with a transparent background. Redo them if a model changes.

**Analytics.** Vercel Web Analytics, without cookies, loaded in `main.tsx` on the live
domain only. Described in the privacy notice.

**The 3D code must never load with the page.** `manualChunks` in `vite.config.ts` puts
Vite's shared helpers in the `react` chunk. Without that rule they land in `three` or
`rapier`, and every page, the Impressum included, preloads 3 MB. `scripts/prerender.mjs`
stops the build if it happens again.

**Contact form.** `src/utils/sendMessage.ts` posts to `api/contact.ts` (a Vercel function).
It runs the invisible Vercel BotID check (free "basic" level), a hidden trap field, and
limits: 10 to 5,000 characters, three links, three messages an hour per IP address (in
memory, so approximate). Then:
- with `RESEND_API_KEY` and `CONTACT_TO` set in Vercel, it sends the designed email from
  `api/_email.ts`. Without an own domain at Resend, `CONTACT_TO` must be the address of the
  Resend account. `CONTACT_FROM` is optional and needs a domain verified there.
- without them, or if Resend refuses, the browser hands the message to Formspree.
The topic menu and the email colours share one list, `api/_topics.ts`: add or recolour a
topic there and both follow.
If the check can't be reached within 8 seconds (an ad blocker, say), Formspree gets the
message too. The Formspree address is public, so spam sent straight to it is only stopped by
Formspree's own filter; once Resend works, switch that form off at Formspree.
BotID only works on Vercel. Locally the request ends in a 404 and falls through.

**Scrolling through the projects.** The work section stays pinned for one stretch per project
(`--stretch` in `index.css`), and `src/utils/workStops.ts` maps the page position to the
project in front. Choosing a project any other way moves the page to its stretch, so the two
never disagree. A fast wheel or trackpad flick stops at each project once per visit; touch
screens use CSS scroll snapping for the same.
