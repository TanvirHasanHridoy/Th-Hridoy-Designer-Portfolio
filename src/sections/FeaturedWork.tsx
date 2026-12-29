import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import gsap from 'gsap'
import { ArrowLeft, ArrowRight, ArrowUpRight, Minus, Play, Plus, RotateCcw, X } from 'lucide-react'
import MaskedLines from '../components/ui/MaskedLines'
import { GithubMark } from '../components/ui/BrandIcons'
import { PROJECTS, type Project, type ProjectId } from '../data/projects'
import { playCue } from '../audio/engine'
import { useUI } from '../store/store'
import { scrollStore } from '../store/scrollStore'
import { scrollToSection } from '../hooks/useSmoothScroll'
import { prefersReducedMotion } from '../utils/motion'

const STEP = (Math.PI * 2) / PROJECTS.length
const TAU = Math.PI * 2

/** feature-row index → model action name (`scrollStore.modelAction`) */
const FEATURE_ACTIONS: Record<ProjectId, string[]> = {
  'job-flow': ['score', 'chips', 'doc', 'kanban', 'pdf'],
  'sudoku-online': ['race', 'sabotage', 'daily', 'hint', 'coop'],
  'naptrip': ['alarm', 'sprint', 'arrivals', 'pin', 'favourites'],
}

/**
 * Focus layout switch. Phones and portrait tablets use the bottom-sheet
 * composition (model in the upper band, panel from the bottom); landscape
 * tablets, short landscape phones and desktops keep the side panel. The
 * width+portrait arm keeps narrow portrait devices on the sheet even when
 * their aspect is just above 0.85.
 */
const SHEET_LAYOUT_QUERY =
  '(max-aspect-ratio: 85/100), (max-width: 767.98px) and (orientation: portrait)'
/** short viewports use a compact side panel with the heading out of the way */
const SHORT_STAGE_QUERY = '(max-height: 520px)'

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const sync = () => setMatches(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [query])
  return matches
}

/** tween the turntable to bring project i to the front (shortest wrap-around) */
const tweenAngleTo = (i: number) => {
  const car = scrollStore.carousel
  const base = -i * STEP
  const target = base - Math.round((base - car.angle) / TAU) * TAU
  car.spin = 0
  car.interacted = true
  gsap.to(car, { angle: target, duration: 1.05, ease: 'power3.inOut' })
}

const zoomBy = (factor: number) => {
  const spin = scrollStore.modelSpin
  spin.zoomTarget = Math.min(1.55, Math.max(0.75, spin.zoomTarget * factor))
}

const resetView = () => {
  const spin = scrollStore.modelSpin
  spin.yaw = 0
  spin.pitch = 0
  spin.yawVel = 0
  spin.pitchVel = 0
  spin.zoomTarget = 1
  playCue('switch')
}

/**
 * Featured Work — the project-object carousel stage.
 *
 * The three flagship builds appear as standalone, perpetually animating 3D
 * objects in the persistent WebGL canvas (`ProjectModels` — no cards, no
 * cover slabs). This DOM stage owns:
 *   • a full-bleed drag surface — idle: drag spins the object ring with
 *     inertia; focused: drag rotates the expanded object, pinching zooms it
 *     (the scroll wheel always scrolls the page)
 *   • tap targets — tapping the fronted object opens focus mode, tapping a
 *     shelved object brings it front and expands it in one gesture, tapping
 *     the expanded object replays its feature demo, tapping the void closes
 *   • the context strip (idle) / the left detail panel (focus mode) —
 *     the object pans right while features, stack and links stamp in left
 */
export default function FeaturedWork() {
  const featuredIndex = useUI((s) => s.featuredIndex)
  const focusIndex = useUI((s) => s.workFocusIndex)
  const focusOpen = useUI((s) => s.workFocusOpen)
  const modelHover = useUI((s) => s.modelHover)
  const sceneFailed = useUI((s) => s.sceneFailed)
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const arenaRef = useRef<HTMLDivElement>(null)
  const wasFocusOpen = useRef(false)
  /* the Details button when it opened the panel, so focus can return to it */
  const openerRef = useRef<HTMLElement | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [arenaKeyboard, setArenaKeyboard] = useState(false)
  const sheetLayout = useMediaQuery(SHEET_LAYOUT_QUERY)
  const shortStage = useMediaQuery(SHORT_STAGE_QUERY) && !sheetLayout

  const idleProject = PROJECTS[featuredIndex] ?? PROJECTS[0]
  const focusedProject = focusIndex != null ? PROJECTS[focusIndex] ?? PROJECTS[0] : null

  /** ring tween to project `i`; while focused it also expands that object */
  const goTo = (i: number) => {
    if (i !== featuredIndex) playCue('switch')
    tweenAngleTo(i)
    /* the canvas normally reports which object fronts; without it, do it here */
    if (sceneFailed) useUI.getState().setFeaturedIndex(i)
    if (useUI.getState().workFocusOpen) useUI.getState().openFocus(i)
    scrollStore.hotspot = null
    setHasInteracted(true)
  }

  /* interaction layer — pointer capture + drag feeds + tap hit-tests */
  useEffect(() => {
    const stage = stageRef.current
    const car = scrollStore.carousel
    const spin = scrollStore.modelSpin
    if (!stage) return
    let mode: 'none' | 'ring' | 'rotate' = 'none'
    let lastX = 0
    let lastY = 0
    let downX = 0
    let downY = 0
    /* two fingers on the expanded object: pinch to zoom */
    const fingers = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const spread = () => {
      const [a, b] = [...fingers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }

    const down = (e: PointerEvent) => {
      const ui = useUI.getState()
      const t = e.target as HTMLElement | null
      const onWidget = !!t?.closest?.('a,button')
      const inPanel = !!t?.closest?.('[data-focus-panel]')
      lastX = e.clientX
      lastY = e.clientY
      downX = e.clientX
      downY = e.clientY
      if (inPanel || onWidget) {
        mode = 'none' /* panel scrolls / clicks normally */
        return
      }
      if (e.pointerType === 'touch') {
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (fingers.size === 2 && ui.workFocusOpen) {
          pinch = spread()
          mode = 'none'
          car.dragging = false
          return
        }
      }
      /* focused → drag rotates the object; idle → drag spins the ring */
      mode = ui.workFocusOpen ? 'rotate' : 'ring'
      if (mode === 'rotate') {
        spin.yawVel = 0
        spin.pitchVel = 0
      }
      car.dragging = true
      if (mode === 'ring') {
        car.interacted = true
        setHasInteracted(true)
      }
      try {
        stage.setPointerCapture(e.pointerId)
      } catch {
        /* capture optional */
      }
    }
    const move = (e: PointerEvent) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && fingers.size === 2) {
        const now = spread()
        zoomBy(now / pinch)
        pinch = now
        return
      }
      if (mode === 'none') return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      if (mode === 'ring') {
        gsap.killTweensOf(scrollStore.carousel, 'angle')
        const d = dx * 0.0062
        car.angle += d
        car.spin = d * 30 /* inertia feed (rad/s) */
      } else {
        /* showcase rotate with inertia — pitch clamped */
        spin.yaw += dx * 0.0062
        spin.yawVel = dx * 0.0062 * 26
        spin.pitch = Math.min(0.55, Math.max(-0.55, spin.pitch + dy * 0.004))
        spin.pitchVel = dy * 0.004 * 20
        setHasInteracted(true)
      }
    }
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId)
      if (fingers.size < 2) pinch = 0
      if (mode === 'none') return
      try {
        stage.releasePointerCapture(e.pointerId)
      } catch {
        /* release optional */
      }
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY)
      car.dragging = false
      mode = 'none'
      if (moved > 9) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('a,button')) return
      const ui = useUI.getState()
      const hitSlot = (i: number) => {
        const r = scrollStore.slotRects[i]
        return r.ok && Math.hypot(e.clientX - r.x, e.clientY - r.y) < r.r
      }
      if (ui.workFocusOpen) {
        /* expanded: tap the object to replay its demo, tap the void to close */
        if (t?.closest?.('[data-focus-panel]')) return
        if (hitSlot(ui.workFocusIndex ?? ui.featuredIndex)) {
          playCue('run')
          scrollStore.modelPulse += 1
          return
        }
        playCue('close')
        ui.closeFocus()
        return
      }
      /* idle: tap the fronted object to expand it in place, or tap a
         shelved one to bring it front and expand it in a single gesture */
      for (let i = 0; i < PROJECTS.length; i += 1) {
        if (!hitSlot(i)) continue
        setHasInteracted(true)
        playCue('open')
        if (i !== ui.featuredIndex) tweenAngleTo(i)
        ui.openFocus(i)
        return
      }
    }
    const cancel = (e: PointerEvent) => {
      fingers.delete(e.pointerId)
      pinch = 0
      mode = 'none'
      car.dragging = false
    }

    stage.addEventListener('pointerdown', down)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerup', up)
    stage.addEventListener('pointercancel', cancel)
    return () => {
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', cancel)
      car.dragging = false
      scrollStore.modelSpin.yawVel = 0
      /* leaving the section altogether also leaves focus mode */
      useUI.getState().closeFocus()
    }
  }, [])

  /* trackpad pinch arrives as ctrl+wheel: that zooms the object. A plain wheel
     scrolls the page as usual, and the panel closes once the section leaves. */
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !focusOpen) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey || (e.target as HTMLElement | null)?.closest?.('[data-focus-panel]')) return
      e.preventDefault()
      e.stopPropagation()
      zoomBy(Math.exp(-e.deltaY * 0.01))
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      /* drop any feature highlight so the locator ring can't ghost on */
      scrollStore.hotspot = null
    }
  }, [focusOpen])

  /* return keyboard focus to the carousel when focus mode closes */
  useEffect(() => {
    if (focusOpen) {
      wasFocusOpen.current = true
      /* keyboard open: hand focus to the panel once the stamp-in is visible */
      const focusTimer = window.setTimeout(() => {
        /* from the Details button the strip has gone inert, dropping focus to <body> */
        if (
          document.activeElement === arenaRef.current ||
          document.activeElement === document.body
        ) {
          panelRef.current
            ?.querySelector<HTMLElement>('[aria-label="Close details"]')
            ?.focus({ preventScroll: true })
        }
      }, 220)
      return () => window.clearTimeout(focusTimer)
    }
    if (wasFocusOpen.current) {
      wasFocusOpen.current = false
      const target = openerRef.current ?? arenaRef.current
      openerRef.current = null
      target?.focus({ preventScroll: true })
    }
  }, [focusOpen])

  /* The card is still on screen after the 3D objects have left, and the panel
     closes itself whenever they're away: bring the section back first. */
  const openDetails = (i: number) => {
    if (useUI.getState().carouselActive) {
      useUI.getState().openFocus(i)
      return
    }
    /* listen before jumping: the scroll flips the flag synchronously */
    const unsub = useUI.subscribe((s) => {
      if (!s.carouselActive) return
      unsub()
      s.openFocus(i)
    })
    scrollToSection('#work', true)
  }

  /* keyboard on the carousel surface: ←/→ browse, Enter/Space expand */
  const onArenaKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (focusOpen) return
    const ui = useUI.getState()
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const step = e.key === 'ArrowRight' ? 1 : -1
      goTo((ui.featuredIndex + step + PROJECTS.length) % PROJECTS.length)
    } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault()
      playCue('open')
      openDetails(ui.featuredIndex)
    }
  }

  /* ←/→ inside either project switcher (both idle and focus panel) */
  const onTabsKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const ui = useUI.getState()
    const cur = ui.workFocusOpen ? ui.workFocusIndex ?? featuredIndex : featuredIndex
    goTo((cur + (e.key === 'ArrowRight' ? 1 : -1) + PROJECTS.length) % PROJECTS.length)
  }

  /* keyboard: Escape closes · ←/→ swap the expanded project */
  useEffect(() => {
    if (!focusOpen) return
    const unsubReady = useUI.subscribe((s) => {
      if (!s.carouselActive) useUI.getState().closeFocus()
    })
    const onKey = (e: KeyboardEvent) => {
      /* tablist / panel handlers run first and preventDefault when they act */
      if (e.defaultPrevented) return
      const target = e.target as HTMLElement | null
      if (
        target?.isContentEditable ||
        (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      )
        return
      const ui = useUI.getState()
      const cur = ui.workFocusIndex ?? ui.featuredIndex
      if (e.key === 'Escape') {
        playCue('close')
        ui.closeFocus()
      } else if (e.key === 'ArrowRight') goTo((cur + 1) % PROJECTS.length)
      else if (e.key === 'ArrowLeft')
        goTo((cur + PROJECTS.length - 1) % PROJECTS.length)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      unsubReady()
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusOpen, focusIndex, featuredIndex])

  /* detail panel stamp-in — on open and on project swap while focused */
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    gsap.fromTo(
      panel,
      { x: -26, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.35, ease: 'expo.out' },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusIndex])

  return (
    <section id="work" className="relative h-[175svh]">
      <div
        ref={stageRef}
        className="page-x absolute inset-0 sticky top-0 flex h-[100svh] flex-col pb-6 pt-[14vh]"
      >
        {/* header — compact so the object carousel keeps the stage */}
        <div className={`flex flex-wrap items-end justify-between gap-4${focusOpen ? (sheetLayout || shortStage ? ' hidden' : ' max-md:hidden') : ''}`}>
          <MaskedLines as="h2" lines={['Featured Work']} className="display-lg work-heading" />
          <p className="hidden max-w-[30ch] pb-2 text-[0.95rem] leading-relaxed text-muted md:block">
            {focusOpen
              ? (sceneFailed ? 'Use the arrow keys to switch projects. Press Esc to close.' : 'Drag the object to turn it, or click it to replay its story. Press Esc to close.')
              : 'Three projects I designed and built. Open one to see what it does.'}
          </p>
        </div>

        {/* ARENA — drag surface over the object ring */}
        <div
          ref={arenaRef}
          data-cursor={!sceneFailed && modelHover ? 'Drag' : ''}
          data-sfx="none"
          className="relative flex-1 touch-pan-y select-none"
          style={{ outline: 'none' }}
          role="group"
          tabIndex={0}
          aria-keyshortcuts="ArrowLeft ArrowRight Enter"
          aria-label="Projects. Left and right arrow keys switch between them, Enter opens the details."
          onKeyDown={onArenaKeyDown}
          onFocus={(e) =>
            setArenaKeyboard(
              e.currentTarget.matches(':focus-visible') &&
                window.matchMedia('(pointer: fine)').matches,
            )
          }
          onBlur={() => setArenaKeyboard(false)}
        >
          {/* keyboard focus: the arena itself has no outline, so mark the object */}
          <div
            hidden={sceneFailed}
            className="pointer-events-none absolute left-1/2 top-1/2 size-[min(26vw,170px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-accent"
            style={{
              opacity: arenaKeyboard && !focusOpen ? 0.9 : 0,
              transition: 'opacity .2s var(--e-out)',
            }}
            aria-hidden
          />
          {!focusOpen && (
            <div className="absolute inset-x-0 bottom-3 flex items-center justify-between gap-3">
              <StepButton dir={-1} active={featuredIndex} onPick={goTo} />
              {!sceneFailed && (
                <span
                  className={`eyebrow pointer-events-none rounded-full bg-bg px-3 py-1 text-center ${arenaKeyboard ? '' : 'md:hidden'}`}
                  style={{
                    opacity: arenaKeyboard || !hasInteracted ? 1 : 0,
                    transition: 'opacity .3s var(--e-out)',
                  }}
                  aria-hidden
                >
                  {arenaKeyboard ? 'Arrow keys to switch, Enter to open' : 'Drag to spin'}
                </span>
              )}
              <StepButton dir={1} active={featuredIndex} onPick={goTo} />
            </div>
          )}
        </div>

        {/* BOTTOM STRIP — idle context card (fades away in focus mode) */}
        <div
          ref={stripRef}
          inert={focusOpen}
          className="mt-auto rounded-[22px] border border-line px-4 pb-3 pt-4 md:px-7 md:pb-4 md:pt-5"
          style={{
            background: 'color-mix(in srgb, var(--c-bg) 78%, transparent)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            opacity: focusOpen ? 0 : 1,
            transform: focusOpen ? 'translateY(16px) scale(0.985)' : 'none',
            pointerEvents: focusOpen ? 'none' : 'auto',
            transition:
              'opacity .25s var(--e-out), transform .25s var(--e-out)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 md:gap-5">
            <div className="flex min-w-0 flex-1 basis-full items-start gap-4 md:basis-auto md:gap-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2 sm:gap-3">
                  <h3
                    className="display-md"
                    style={{ fontSize: 'clamp(1.2rem, 2.6vw, 2.4rem)' }}
                  >
                    {idleProject.title}
                  </h3>
                  <span className="eyebrow">{idleProject.year}</span>
                </div>
                <p className="eyebrow mt-1 truncate">{idleProject.tags.join(', ')}</p>
                <p className="mt-2 max-w-[52ch] text-[0.88rem] leading-relaxed text-muted line-clamp-2 sm:text-[0.92rem]">
                  {idleProject.description}
                </p>
              </div>
            </div>

            <div className="flex min-h-[42px] w-full items-center gap-2.5 md:min-h-[46px] md:w-auto">
              {/* the visible way into the details; tapping the 3D object does the same */}
              <button
                type="button"
                onClick={(e) => {
                  playCue('open')
                  setHasInteracted(true)
                  openerRef.current = e.currentTarget
                  openDetails(featuredIndex)
                }}
                aria-label={`Details about ${idleProject.title}`}
                className="pill btn-solid !px-5 !py-3.5 !text-[0.9rem] max-sm:!px-4"
              >
                Details
              </button>
              <OpenProjectButton project={idleProject} />
              {idleProject.demo && idleProject.href && (
                <ProjectGithubButton
                  label="GitHub"
                  href={idleProject.href}
                  title={idleProject.title}
                />
              )}
            </div>
          </div>

          {/* project names — bring that object to the front */}
          <div
            className="-mx-2.5 mt-3 flex items-center"
            role="group"
            aria-label="Choose a project"
            onKeyDown={onTabsKeyDown}
          >
            <ProjectTabs active={featuredIndex} onPick={goTo} />
          </div>
        </div>

        {/* FOCUS PANEL — left of the expanded object (desktop), bottom sheet (portrait) */}
        {focusOpen && focusedProject && (
          <div
            ref={panelRef}
            data-focus-panel
            data-lenis-prevent=""
            tabIndex={0}
            role="region"
            aria-label={`${focusedProject.title} — project details`}
            className={`absolute z-20 overflow-y-auto overscroll-contain rounded-[22px] border border-line px-5 pb-4 pt-5 ${
              sheetLayout
                ? 'bottom-4 left-4 right-4 mx-auto max-h-[56svh] max-w-[640px] md:max-h-[52svh] md:pb-5'
                : shortStage
                  ? 'bottom-4 right-auto top-[calc(19svh+1rem)] max-h-[calc(81svh-2rem)] w-[min(46vw,440px)] md:pb-5'
                  : 'bottom-9 right-auto top-[29vh] max-h-[65svh] w-[min(36vw,440px)] md:pb-5'
            }`}
            style={{
              background: 'color-mix(in srgb, var(--c-bg) 80%, transparent)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          >
            <FocusPanel project={focusedProject} featuredIndex={featuredIndex} onGoTo={goTo} />
          </div>
        )}
        {focusOpen && !sceneFailed && (
          <ViewControls
            className={
              sheetLayout
                ? 'bottom-[calc(56svh+1.75rem)] md:bottom-[calc(52svh+1.75rem)]'
                : 'bottom-9'
            }
          />
        )}
      </div>
    </section>
  )
}

/** project switcher — the three names, 24px+ tall hit areas (WCAG 2.5.8) */
function ProjectTabs({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  return (
    <>
      {PROJECTS.map((p, i) => (
        <button
          key={p.id}
          type="button"
          aria-current={i === active ? 'true' : undefined}
          aria-label={`Show ${p.title}`}
          onClick={() => onPick(i)}
          className={`relative px-2.5 py-2 text-[0.9rem] font-semibold transition-colors ${
            i === active ? 'text-fg' : 'text-muted hover:text-fg'
          }`}
        >
          {p.title}
          <span
            className="absolute inset-x-2.5 bottom-0.5 h-[3px] rounded-full bg-accent transition-opacity"
            style={{ opacity: i === active ? 1 : 0 }}
            aria-hidden
          />
        </button>
      ))}
    </>
  )
}

/** previous / next beside the ring, labelled with the project it leads to */
function StepButton({
  dir,
  active,
  onPick,
}: {
  dir: 1 | -1
  active: number
  onPick: (i: number) => void
}) {
  const i = (active + dir + PROJECTS.length) % PROJECTS.length
  const Arrow = dir < 0 ? ArrowLeft : ArrowRight
  return (
    <button
      type="button"
      onClick={() => onPick(i)}
      aria-label={`${dir < 0 ? 'Previous' : 'Next'} project: ${PROJECTS[i].title}`}
      className={`pill btn-blank min-h-11 !gap-2 max-sm:!px-3.5 ${dir > 0 ? 'flex-row-reverse' : ''}`}
    >
      <Arrow size={17} aria-hidden />
      <span className="max-[359px]:hidden">{PROJECTS[i].title}</span>
    </button>
  )
}

/** zoom and reset for the expanded object */
function ViewControls({ className = '' }: { className?: string }) {
  const button =
    'grid size-11 place-items-center rounded-full text-fg transition-colors hover:text-accent-ink'
  return (
    <div
      role="group"
      aria-label="Object view"
      className={`absolute right-[max(1.25rem,calc((100%-85rem)/2))] z-10 flex rounded-full border border-line bg-bg ${className}`}
    >
      <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)} className={button}>
        <Minus size={17} aria-hidden />
      </button>
      <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.2)} className={button}>
        <Plus size={17} aria-hidden />
      </button>
      <button type="button" aria-label="Reset view" onClick={resetView} className={button}>
        <RotateCcw size={15} aria-hidden />
      </button>
    </div>
  )
}

function ProjectGithubButton({ label, href, title }: { label: string; href: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${title} on ${label}`}
      className="grid size-11 place-items-center rounded-full border border-line text-muted transition-colors duration-300 hover:border-accent hover:text-accent-ink"
    >
      <GithubMark />
    </a>
  )
}

/** Primary project action: the live site, or the source while there is no demo. */
function OpenProjectButton({ project, solid = false }: { project: Project; solid?: boolean }) {
  const className = `pill ${solid ? 'btn-solid' : 'btn-sweep'} !px-5 !py-3.5 !text-[0.9rem] max-sm:!px-4`

  if (!project.demo) {
    if (!project.href) return null
    return (
      <a
        href={project.href}
        target="_blank"
        rel="noreferrer"
        className={className}
      >
        View source
        <GithubMark />
      </a>
    )
  }

  return (
    <a href={project.demo} target="_blank" rel="noreferrer" className={className}>
      Open project
      <ArrowUpRight size={15} />
    </a>
  )
}

/** Focus mode — detail panel: side panel on desktop, bottom sheet on phones/portrait tablets */
function FocusPanel({
  project,
  featuredIndex,
  onGoTo,
}: {
  project: Project
  featuredIndex: number
  onGoTo: (i: number) => void
}) {
  const sceneFailed = useUI((s) => s.sceneFailed)
  /* the feature being shown on the object right now */
  const [playing, setPlaying] = useState<number | null>(null)
  const introTimer = useRef(0)
  const endTimer = useRef(0)

  /** play one feature on the 3D object and point at the part it happens on */
  const play = (i: number) => {
    window.clearTimeout(introTimer.current)
    window.clearTimeout(endTimer.current)
    scrollStore.modelAction.n += 1
    scrollStore.modelAction.name = FEATURE_ACTIONS[project.id]?.[i] ?? null
    scrollStore.hotspot = i
    setPlaying(i)
    endTimer.current = window.setTimeout(() => {
      setPlaying(null)
      if (scrollStore.hotspot === i) scrollStore.hotspot = null
    }, 3400)
  }

  /* opening a project shows its first feature, so the list explains itself */
  useEffect(() => {
    setPlaying(null)
    if (!prefersReducedMotion() && !sceneFailed) introTimer.current = window.setTimeout(() => play(0), 1000)
    return () => {
      window.clearTimeout(introTimer.current)
      window.clearTimeout(endTimer.current)
      scrollStore.hotspot = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, sceneFailed])

  const close = () => {
    playCue('close')
    useUI.getState().closeFocus()
  }

  const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    onGoTo(
      (featuredIndex + (e.key === 'ArrowRight' ? 1 : -1) + PROJECTS.length) %
        PROJECTS.length,
    )
  }

  return (
    <div className="relative">
      <div className="absolute -right-2 -top-2">
        <button
          type="button"
          onClick={close}
          aria-label="Close details"
          className="grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-fg"
        >
          <X size={20} aria-hidden />
        </button>
      </div>

      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pe-12">
          <h3 className="display-md" style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.4rem)' }}>
            {project.title}
          </h3>
          <span className="eyebrow">{project.year}</span>
        </div>
        <p className="mt-3 text-[0.92rem] leading-relaxed text-muted">
          {project.description}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <OpenProjectButton project={project} solid />
          {project.demo && project.href && (
            <a
              href={project.href}
              target="_blank"
              rel="noreferrer"
              className="pill !px-5 !py-3.5 !text-[0.9rem] max-sm:!px-4"
            >
              View source
              <GithubMark />
            </a>
          )}
        </div>
        {!project.href && (
          <p className="mt-3 text-[0.875rem] leading-snug text-muted">
            Private code. I’m happy to walk you through it.
          </p>
        )}
        {!project.demo && (
          <p className="mt-3 text-[0.875rem] leading-snug text-muted">No live demo yet.</p>
        )}

        <h4 className="mt-5 text-[0.95rem] font-semibold">What it does</h4>
        <p className="eyebrow mt-0.5" id="feature-hint">
          {sceneFailed ? 'The main features' : 'Pick one to see it on the object.'}
        </p>
        <ul className="mt-1.5 space-y-1">
          {project.features.map((f, i) => (
            <li key={f}>
              <button
                type="button"
                onClick={() => {
                  playCue('run')
                  play(i)
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') scrollStore.hotspot = i
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'touch' && scrollStore.hotspot === i) {
                    scrollStore.hotspot = null
                  }
                }}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(':focus-visible')) return
                  scrollStore.hotspot = i
                  playCue('locate')
                }}
                onBlur={() => {
                  if (scrollStore.hotspot === i) scrollStore.hotspot = null
                }}
                data-sfx="locate"
                aria-describedby="feature-hint"
                data-playing={playing === i ? '' : undefined}
                className="group -mx-2 flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors data-playing:bg-[color-mix(in_srgb,var(--c-accent)_12%,transparent)] hover:bg-[color-mix(in_srgb,var(--c-accent)_9%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--c-accent)_9%,transparent)]"
              >
                <span className="text-[0.9rem] leading-snug" style={{ color: 'var(--c-fg)' }}>
                  {f}
                </span>
                {!sceneFailed && (
                  <Play
                    size={14}
                    aria-hidden
                    className="ml-auto mt-1 shrink-0 text-accent-ink opacity-60 transition-opacity group-hover:opacity-100 group-data-playing:fill-current group-data-playing:opacity-100"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>

        <h4 className="mt-5 text-[0.95rem] font-semibold">Built with</h4>
        <p className="mt-1 text-[0.9rem] leading-relaxed text-muted">{project.tech.join(', ')}</p>
      </div>

      {/* project switcher inside focus mode (← / → keys too) */}
      <div
        className="-mx-2.5 mt-4 flex items-center border-t border-line pt-2"
        role="group"
        aria-label="Choose a project"
        onKeyDown={onTabKey}
      >
        <ProjectTabs active={featuredIndex} onPick={onGoTo} />
      </div>
    </div>
  )
}
