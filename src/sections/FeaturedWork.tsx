import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import gsap from 'gsap'
import { ArrowUpRight, Crosshair, RotateCcw, X } from 'lucide-react'
import MaskedLines from '../components/ui/MaskedLines'
import Magnetic from '../components/ui/Magnetic'
import { GithubMark } from '../components/ui/BrandIcons'
import { PROJECTS, type Project, type ProjectId } from '../data/projects'
import { playCue } from '../audio/engine'
import { useUI } from '../store/store'
import { scrollStore } from '../store/scrollStore'
import { lenisRef, scrollToSection } from '../hooks/useSmoothScroll'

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

/**
 * Featured Work — the project-object carousel stage.
 *
 * The three flagship builds appear as standalone, perpetually animating 3D
 * objects in the persistent WebGL canvas (`ProjectModels` — no cards, no
 * cover slabs). This DOM stage owns:
 *   • a full-bleed drag surface — idle: drag spins the object ring with
 *     inertia; focused: drag rotates the expanded object, wheel zooms it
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
    const cancel = () => {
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

  /* wheel zoom on the expanded object (panel keeps its own scrolling).
     Page scroll is frozen for the duration of focus mode — the wheel
     belongs to the object, and the section can't be scrolled away from
     out from under the opened state. */
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !focusOpen) return
    const lenis = lenisRef.current
    lenis?.stop()
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('[data-focus-panel]')) return
      e.preventDefault()
      const s = scrollStore.modelSpin
      s.zoomTarget = Math.min(
        1.55,
        Math.max(0.75, s.zoomTarget * Math.exp(-e.deltaY * 0.0011)),
      )
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      /* resume scrolling, but anchor Lenis's target to the actual position —
         otherwise a queued pre-focus glide (hard flick into #work) resumes on
         close and runs away with the page */
      lenis?.start()
      lenis?.scrollTo(lenis.scroll, { immediate: true })
      /* drop any feature-row hover so the locator ring can't ghost on */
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
            ?.querySelector<HTMLElement>('[aria-label="Close focus mode"]')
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

  /* context strip crossfade — content swap on featured change only */
  useEffect(() => {
    const strip = stripRef.current
    if (!strip || focusOpen) return
    gsap.fromTo(
      strip,
      { y: 22, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featuredIndex])

  /* detail panel stamp-in — on open and on project swap while focused */
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    gsap.fromTo(
      panel,
      { x: -26, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusIndex])

  return (
    <section id="work" className="relative h-[175svh]">
      <div
        ref={stageRef}
        className="absolute inset-0 sticky top-0 flex h-[100svh] flex-col px-5 pb-6 pt-[14vh] md:px-10"
      >
        {/* header — compact so the object carousel keeps the stage */}
        <div className={`flex flex-wrap items-end justify-between gap-4${focusOpen ? (sheetLayout || shortStage ? ' hidden' : ' max-md:hidden') : ''}`}>
          <div>
            <span className="eyebrow">selected work</span>
            <MaskedLines
              as="h2"
              start="top 84%"
              lines={['Featured Work']}
              className="display-lg work-heading mt-4"
            />
          </div>
          <p className="hidden max-w-[36ch] pb-2 text-sm leading-relaxed text-muted md:block">
            {focusOpen
              ? (sceneFailed ? 'Use the arrow keys to switch projects. Press Esc to close.' : 'Drag to rotate, scroll to zoom, tap to replay. Press Esc to close.')
              : sceneFailed
                ? 'Three projects I designed and built. Open one for the details.'
                : 'Three projects I designed and built. Drag to spin them, or open one for the details.'}
          </p>
        </div>

        {/* ARENA — drag surface over the object ring */}
        <div
          ref={arenaRef}
          data-cursor={!sceneFailed && (modelHover || focusOpen || !hasInteracted) ? 'DRAG' : ''}
          data-cursor-variant="drag"
          data-sfx="none"
          className="relative flex-1 touch-pan-y select-none"
          style={{ outline: 'none' }}
          role="group"
          tabIndex={0}
          aria-keyshortcuts="ArrowLeft ArrowRight Enter"
          aria-label="Project object carousel — left and right arrow keys browse the projects, Enter opens the featured project, drag to explore"
          onKeyDown={onArenaKeyDown}
          onFocus={(e) =>
            setArenaKeyboard(
              e.currentTarget.matches(':focus-visible') &&
                window.matchMedia('(pointer: fine)').matches,
            )
          }
          onBlur={() => setArenaKeyboard(false)}
        >
          {/* fronted-object reticle hint */}
          <div
            hidden={sceneFailed}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed"
            style={{
              width: 'min(26vw, 170px)',
              height: 'min(26vw, 170px)',
              opacity:
                arenaKeyboard && !focusOpen ? 0.9 : hasInteracted || focusOpen ? 0 : 0.4,
              transition: 'opacity .6s var(--e-io), border-color .3s var(--e-io)',
              borderColor:
                arenaKeyboard && !focusOpen
                  ? 'var(--c-accent)'
                  : 'color-mix(in srgb, var(--c-fg) 30%, transparent)',
            }}
            aria-hidden
          />
          <div
            hidden={sceneFailed}
            className="pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap eyebrow"
            style={{
              opacity:
                arenaKeyboard && !focusOpen ? 1 : hasInteracted || focusOpen ? 0 : 1,
              transition: 'opacity .6s var(--e-io)',
              color: arenaKeyboard && !focusOpen ? 'var(--c-accent-ink)' : undefined,
            }}
            aria-hidden
          >
            {arenaKeyboard && !focusOpen
              ? '← → browse · enter to open'
              : 'drag to spin · tap an object'}
          </div>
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
              'opacity .5s var(--e-io), transform .5s var(--e-io)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 md:gap-5">
            <div className="flex min-w-0 flex-1 basis-full items-start gap-4 md:basis-auto md:gap-6">
              <span
                className="no-select hidden leading-none sm:block"
                aria-hidden
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 'clamp(2.6rem, 5vw, 4.6rem)',
                  letterSpacing: '-0.04em',
                  color: 'var(--c-fg)',
                  opacity: 0.55,
                }}
              >
                {idleProject.index}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 sm:gap-3">
                  <h3
                    className="display-md"
                    style={{ fontSize: 'clamp(1.2rem, 2.6vw, 2.4rem)' }}
                  >
                    {idleProject.title}
                  </h3>
                  <span className="eyebrow rounded-full border border-line px-2.5 py-1">
                    {idleProject.year}
                  </span>
                </div>
                <p className="eyebrow mt-2 truncate">{idleProject.tags.join(' • ')}</p>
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
                data-cursor=""
                data-cursor-variant="magnetic"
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

          {/* dot selectors — tween the ring */}
          <div
            className="mt-4 flex items-center gap-2"
            role="group"
            aria-label="Choose a project"
            onKeyDown={onTabsKeyDown}
          >
            <ProjectDots active={featuredIndex} onPick={goTo} />
            <span className="eyebrow ml-2 hidden sm:inline">
              {String(featuredIndex + 1).padStart(2, '0')} /{' '}
              {String(PROJECTS.length).padStart(2, '0')}
            </span>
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
                  ? 'bottom-4 left-5 right-auto top-[calc(19svh+1rem)] max-h-[calc(81svh-2rem)] w-[min(46vw,440px)] md:left-10 md:pb-5'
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
      </div>
    </section>
  )
}

/** project switcher — slim bars inside 24px-tall hit areas (WCAG 2.5.8) */
function ProjectDots({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  return (
    <>
      {PROJECTS.map((p, i) => (
        <button
          key={p.id}
          type="button"
          aria-current={i === active ? 'true' : undefined}
          aria-label={`Show ${p.title}`}
          title={p.title}
          onClick={() => onPick(i)}
          className="grid h-6 min-w-6 place-items-center"
          data-cursor-variant="magnetic"
          data-cursor=""
        >
          <span
            className="block h-1 rounded-full transition-all duration-300"
            style={{
              width: i === active ? 34 : 16,
              background:
                i === active
                  ? 'var(--c-accent)'
                  : 'color-mix(in srgb, var(--c-fg) 50%, transparent)',
            }}
          />
        </button>
      ))}
    </>
  )
}

function ProjectGithubButton({ label, href, title }: { label: string; href: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      data-cursor-variant="magnetic"
      data-cursor="CODE"
      aria-label={`${title} on ${label}`}
      className="grid size-11 place-items-center rounded-full border border-line text-muted transition-colors duration-300 hover:border-accent hover:text-accent-ink"
    >
      <GithubMark />
    </a>
  )
}

/** Primary project action: the live site, or the source while there is no demo. */
function OpenProjectButton({ project }: { project: Project }) {
  const className = 'pill btn-sweep !px-5 !py-3.5 !text-[0.9rem] max-sm:!px-4'

  if (!project.demo) {
    if (!project.href) return null
    return (
      <a
        href={project.href}
        target="_blank"
        rel="noreferrer"
        data-cursor="CODE"
        data-cursor-variant="magnetic"
        className={className}
      >
        View source
        <GithubMark />
      </a>
    )
  }

  return (
    <Magnetic strength={0.45}>
      <a
        href={project.demo}
        target="_blank"
        rel="noreferrer"
        data-cursor="OPEN"
        data-cursor-variant="magnetic"
        className={className}
      >
        Open project
        <ArrowUpRight size={15} />
      </a>
    </Magnetic>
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
  const lastPointerType = useRef<string>('mouse')

  const close = () => {
    playCue('close')
    useUI.getState().closeFocus()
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
      <div className="absolute right-0 top-0 flex items-center gap-2">
        <button
          type="button"
          onClick={resetView}
          data-cursor-variant="magnetic"
          data-cursor="RESET"
          aria-label="Reset object rotation and zoom"
          title="Reset object view"
          className="grid size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-accent hover:text-accent-ink"
        >
          <RotateCcw size={15} />
        </button>
        <button
          type="button"
          onClick={close}
          data-cursor-variant="magnetic"
          data-cursor="CLOSE"
          aria-label="Close focus mode"
          className="grid size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-accent hover:text-accent-ink"
        >
          <X size={17} />
        </button>
      </div>

      <div>
        {/* numeral + title row */}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 pe-24 md:pe-28">
          <span
            className="no-select leading-none"
            aria-hidden
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 'clamp(2.2rem, 4vw, 3.4rem)',
              letterSpacing: '-0.04em',
              color: 'var(--c-accent-ink)',
              opacity: 0.85,
            }}
          >
            {project.index}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="display-md" style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.4rem)' }}>
              {project.title}
            </h3>
            <span className="eyebrow rounded-full border border-line px-2.5 py-1">
              {project.year}
            </span>
            <span className="eyebrow text-accent-ink">focus mode</span>
          </div>
        </div>
        <p className="mt-3 text-[0.92rem] leading-relaxed text-muted">
          {project.description}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <OpenProjectButton project={project} />
          {project.demo && project.href && (
            <a
              href={project.href}
              target="_blank"
              rel="noreferrer"
              data-cursor-variant="magnetic"
              data-cursor="CODE"
              className="pill !px-5 !py-3.5 !text-[0.9rem] max-sm:!px-4"
            >
              View source
              <GithubMark />
            </a>
          )}
        </div>
        {!project.href && (
          <p className="mt-3 text-[0.85rem] leading-snug text-muted">
            Private code. I’m happy to walk you through it.
          </p>
        )}
        {!project.demo && (
          <p className="mt-3 text-[0.85rem] leading-snug text-muted">No live demo yet.</p>
        )}

        <p className="eyebrow mt-3 sm:hidden">
          drag to rotate · tap to replay
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">key features</p>
          <span
            id="feature-locator-hint"
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.62rem] font-medium uppercase tracking-[0.14em]"
            style={{
              color: 'var(--c-accent-ink)',
              borderColor: 'color-mix(in srgb, var(--c-accent) 32%, transparent)',
            }}
          >
            <Crosshair size={11} strokeWidth={2.2} className="locator-cue-icon" aria-hidden />
            <span className="sm:hidden">tap to locate</span>
            <span className="hidden sm:inline">hover to locate</span>
          </span>
        </div>
        <p className="mt-2 text-[0.72rem] leading-relaxed tracking-wide text-muted">
          <span className="hidden sm:inline">Hover or focus a feature to point it out on the object. Click to run it.</span>
          <span className="sm:hidden">Tap a feature to point it out on the object. Tap again to run it.</span>
        </p>
        <ul className="mt-1.5 space-y-1">
          {project.features.map((f, i) => (
            <li key={f}>
              <button
                type="button"
                onClick={() => {
                  /* touch has no hover: first tap locates, second tap runs */
                  if (lastPointerType.current === 'touch' && scrollStore.hotspot !== i) {
                    scrollStore.hotspot = i
                    playCue('locate')
                    return
                  }
                  playCue('run')
                  scrollStore.modelAction.n += 1
                  scrollStore.modelAction.name = FEATURE_ACTIONS[project.id]?.[i] ?? null
                  scrollStore.hotspot = i
                }}
                onPointerDown={(e) => {
                  lastPointerType.current = e.pointerType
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
                  if (lastPointerType.current === 'touch' && !e.currentTarget.matches(':focus-visible')) {
                    return
                  }
                  scrollStore.hotspot = i
                  if (e.currentTarget.matches(':focus-visible')) playCue('locate')
                }}
                onBlur={() => {
                  if (scrollStore.hotspot === i) scrollStore.hotspot = null
                }}
                data-cursor="LOCATE"
                data-cursor-variant="locate"
                data-sfx="locate"
                title="Hover or tap to locate on the object · click/tap again to run"
                aria-describedby="feature-locator-hint"
                className="group -mx-2 flex w-full items-start gap-2.5 rounded-md px-2 py-1 text-left transition-colors duration-300 hover:bg-[color-mix(in_srgb,var(--c-accent)_9%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--c-accent)_9%,transparent)]"
              >
                <span
                  className="mt-[6px] inline-block size-2 shrink-0 rounded-[3px] transition-transform duration-300 group-hover:scale-125 group-focus-visible:scale-125"
                  style={{ background: 'var(--c-accent)' }}
                  aria-hidden
                />
                <span className="text-[0.9rem] leading-snug" style={{ color: 'var(--c-fg)' }}>
                  {f}
                </span>
                <span
                  className="ml-auto mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line text-muted opacity-35 transition-all duration-300 group-hover:border-accent group-hover:text-accent-ink group-hover:opacity-100 group-focus-visible:border-accent group-focus-visible:text-accent-ink group-focus-visible:opacity-100"
                  aria-hidden
                >
                  <Crosshair size={12} strokeWidth={2} />
                </span>
              </button>
            </li>
          ))}
        </ul>

        <p className="eyebrow mt-4">tech stack</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {project.tech.map((tk) => (
            <span
              key={tk}
              className="eyebrow rounded-full border border-line px-3 py-1.5"
              style={{ color: 'var(--c-fg)' }}
            >
              {tk}
            </span>
          ))}
        </div>

        <p className="eyebrow mt-4 hidden sm:block">
          ← → switch · drag rotate · scroll zoom · tap replay · esc close
        </p>
      </div>

      {/* project switcher inside focus mode (← / → keys too) */}
      <div
        className="mt-4 flex items-center gap-2 pe-10 md:pe-12"
        role="group"
        aria-label="Choose a project"
        onKeyDown={onTabKey}
      >
        <ProjectDots active={featuredIndex} onPick={onGoTo} />
        <span className="eyebrow ml-2">
          {String(featuredIndex + 1).padStart(2, '0')} /{' '}
          {String(PROJECTS.length).padStart(2, '0')}
        </span>
      </div>
    </div>
  )
}
