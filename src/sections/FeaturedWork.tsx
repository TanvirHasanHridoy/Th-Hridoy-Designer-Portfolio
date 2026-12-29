import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, Minus, Play, Plus, RotateCcw, Square, X } from 'lucide-react'
import ProjectLinks from '../components/ui/ProjectLinks'
import { FEATURE_ACTIONS, PROJECTS, type Project } from '../data/projects'
import { useCopy, useHref } from '../i18n'
import { playCue } from '../audio/engine'
import { useUI } from '../store/store'
import { scrollStore } from '../store/scrollStore'
import { jumpTo } from '../hooks/useSmoothScroll'
import { motionOff } from '../utils/motion'
import { projectAt, workStops } from '../utils/workStops'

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
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const sync = () => setMatches(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [query])
  return matches
}

/* The page position decides which project is in front. `project` is the one it
   last stood for; `dragged` while the ring is turning by hand. */
const walk = { project: 0, dragged: false }

/** Move the page to project i's stretch, so scrolling on continues from there.
    The section is pinned meanwhile: nothing on screen moves. */
const syncPage = (i: number, always = false) => {
  walk.project = i
  const work = workStops()
  if (!work) return
  const y = window.scrollY
  const pinned = y >= work.stops[0] - 1 && y <= work.stops[PROJECTS.length - 1] + work.span
  if ((pinned && projectAt(y, work) !== i) || (always && !pinned)) jumpTo(work.stops[i] + 1)
}

/** bring project i to the front (shortest way round); the canvas runs the tween */
const turnTo = (i: number) => {
  const { carouselActive, sceneReady, setFeaturedIndex } = useUI.getState()
  scrollStore.carousel.interacted = true
  /* the canvas normally reports which object fronts; without it, do it here */
  if (sceneReady && carouselActive) scrollStore.carousel.turnTo = i
  else {
    scrollStore.carousel.angle = (-i * Math.PI * 2) / PROJECTS.length
    setFeaturedIndex(i)
  }
}

/** the visitor chose project i: turn to it and take the page along */
const choose = (i: number) => {
  walk.dragged = false
  syncPage(i)
  turnTo(i)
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
  const sceneReady = useUI((s) => s.sceneReady)
  const stageRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const arenaRef = useRef<HTMLDivElement>(null)
  const copy = useCopy()
  const t = copy.work
  const href = useHref()
  const wasFocusOpen = useRef(false)
  /* the Details button when it opened the panel, so focus can return to it */
  const openerRef = useRef<HTMLElement | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [arenaKeyboard, setArenaKeyboard] = useState(false)
  const sheetLayout = useMediaQuery(SHEET_LAYOUT_QUERY)
  const shortStage = useMediaQuery(SHORT_STAGE_QUERY) && !sheetLayout

  const focusedProject = focusIndex != null ? PROJECTS[focusIndex] ?? PROJECTS[0] : null

  /** ring tween to project `i`; while focused it also expands that object */
  const goTo = (i: number) => {
    if (i !== featuredIndex) playCue('switch')
    choose(i)
    if (useUI.getState().workFocusOpen) useUI.getState().openFocus(i)
    scrollStore.hotspot = null
    setHasInteracted(true)
  }

  /* scrolling walks through the projects; dragging the ring moves the page along */
  useEffect(() => {
    /* no idle drift: the ring turns when the page or the visitor turns it */
    scrollStore.carousel.interacted = true
    walk.project = 0
    walk.dragged = false
    let queued = 0
    const follow = () => {
      queued = 0
      const work = workStops()
      if (!work) return
      const i = projectAt(window.scrollY, work)
      if (i === walk.project) return
      walk.project = i
      walk.dragged = false
      turnTo(i)
      if (useUI.getState().workFocusOpen) useUI.getState().openFocus(i)
    }
    const queue = () => {
      queued ||= requestAnimationFrame(follow)
    }
    follow()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue, { passive: true })
    const unsub = useUI.subscribe((s, before) => {
      if (walk.dragged && s.featuredIndex !== before.featuredIndex) syncPage(s.featuredIndex)
    })
    return () => {
      cancelAnimationFrame(queued)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      unsub()
    }
  }, [])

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
        walk.dragged = true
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
        if (i !== ui.featuredIndex) choose(i)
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
            ?.querySelector<HTMLElement>('[data-close]')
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
    syncPage(i, true)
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

  return (
    <section id="work" className="work">
      {/* where a swipe comes to rest on touch screens, one per project */}
      {PROJECTS.map((p, i) => (
        <span key={p.id} aria-hidden className="work-stop" style={{ '--i': i } as CSSProperties} />
      ))}
      <div ref={stageRef} className="work-stage page-x">
        {/* header — compact so the object carousel keeps the stage */}
        <div
          className={`flex flex-wrap items-end justify-between gap-x-8 gap-y-2${focusOpen ? (sheetLayout || shortStage ? ' hidden' : ' max-md:hidden') : ''}`}
        >
          <h2 className="display-lg max-w-[12ch]">{t.title}</h2>
          <p className="hidden max-w-[38ch] pb-1 text-[0.95rem] leading-relaxed text-muted md:block">
            {focusOpen ? (sceneFailed ? t.introOpenNoScene : t.introOpen) : t.intro}
          </p>
        </div>

        {/* ARENA — drag surface over the object ring */}
        <div
          ref={arenaRef}
          data-cursor={!sceneFailed && modelHover ? t.drag : ''}
          data-sfx="none"
          className="work-arena needs-js"
          role="group"
          tabIndex={0}
          aria-keyshortcuts="ArrowLeft ArrowRight Enter"
          aria-label={t.arena}
          onKeyDown={onArenaKeyDown}
          onFocus={(e) =>
            setArenaKeyboard(
              e.currentTarget.matches(':focus-visible') &&
                window.matchMedia('(pointer: fine)').matches,
            )
          }
          onBlur={() => setArenaKeyboard(false)}
        >
          {/* no 3D: a picture of the object stands in for it */}
          {(sceneFailed || !sceneReady) && !(focusOpen && sheetLayout) && (
            <img
              key={featuredIndex}
              src={`/objects/${PROJECTS[focusIndex ?? featuredIndex].slug}.webp`}
              alt=""
              width={720}
              height={720}
              loading="lazy"
              draggable={false}
              className={`work-poster${focusOpen ? ' is-open' : ''}`}
            />
          )}
          {/* keyboard focus: the arena itself has no outline, so mark the object */}
          <div
            hidden={sceneFailed}
            className="pointer-events-none absolute left-1/2 top-1/2 size-[min(26vw,170px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-accent-ink transition-opacity"
            style={{ opacity: arenaKeyboard && !focusOpen ? 0.9 : 0 }}
            aria-hidden
          />
          {!focusOpen && (
            <div className="absolute inset-x-0 bottom-3 flex items-center justify-between gap-3">
              <StepButton dir={-1} active={featuredIndex} onPick={goTo} />
              {!sceneFailed && (
                <span
                  className={`small pointer-events-none rounded-full bg-bg px-3 py-1 text-center transition-opacity ${arenaKeyboard ? '' : 'md:hidden'}`}
                  style={{ opacity: arenaKeyboard || !hasInteracted ? 1 : 0 }}
                  aria-hidden
                >
                  {arenaKeyboard ? t.keysHint : t.dragHint}
                </span>
              )}
              <StepButton dir={1} active={featuredIndex} onPick={goTo} />
            </div>
          )}
        </div>

        {/* CARD — the fronted project. All three are in the page (without
            JavaScript they show as a list); the running page shows one. */}
        <div inert={focusOpen} data-away={focusOpen ? '' : undefined} className="work-card">
          <div className="grid">
            {PROJECTS.map((project, i) => (
              <article
                key={project.id}
                data-project={project.slug}
                data-current={i === featuredIndex ? '' : undefined}
                inert={i !== featuredIndex}
                className="work-item"
              >
                <div className="min-w-0 md:max-w-[56ch]">
                  <h3 className="display-md">{project.title}</h3>
                  <p className="mt-1.5 text-[0.92rem] leading-relaxed text-muted max-md:line-clamp-3">
                    {copy.projects[project.id].description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={href(`work/${project.slug}`)} className="pill btn-solid min-h-11">
                    {t.readMore}
                    <span className="sr-only">: {project.title}</span>
                    <ArrowRight size={16} aria-hidden />
                  </a>
                  {/* the visible way into the features; tapping the object does the same */}
                  <button
                    type="button"
                    onClick={(e) => {
                      playCue('open')
                      setHasInteracted(true)
                      openerRef.current = e.currentTarget
                      openDetails(i)
                    }}
                    className="pill btn-blank needs-js min-h-11"
                  >
                    {t.showFeatures}
                    <span className="sr-only">: {project.title}</span>
                  </button>
                  <span className="contents max-md:hidden">
                    <ProjectLinks project={project} className="btn-blank min-h-11" />
                  </span>
                </div>
              </article>
            ))}
          </div>

          {/* project names — bring that object to the front */}
          <div
            className="needs-js -mx-1.5 mt-3 flex items-center"
            role="group"
            aria-label={t.choose}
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
            aria-label={t.panel(focusedProject.title)}
            className={`focus-panel ${
              sheetLayout
                ? 'bottom-4 left-4 right-4 mx-auto max-h-[56svh] max-w-[640px] md:max-h-[52svh]'
                : shortStage
                  ? 'bottom-4 top-[calc(19svh+1rem)] max-h-[calc(81svh-2rem)] w-[min(46vw,440px)]'
                  : 'bottom-9 top-[30vh] max-h-[64svh] w-[min(36vw,440px)]'
            }`}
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
  const t = useCopy().work
  return (
    <>
      {PROJECTS.map((p, i) => (
        <button
          key={p.id}
          type="button"
          data-project={p.slug}
          aria-current={i === active ? 'true' : undefined}
          aria-label={t.show(p.title)}
          onClick={() => onPick(i)}
          className="project-tab"
        >
          {p.title}
        </button>
      ))}
    </>
  )
}

/** previous / next beside the ring, labelled with the project it leads to */
function StepButton({ dir, active, onPick }: { dir: 1 | -1; active: number; onPick: (i: number) => void }) {
  const t = useCopy().work
  const i = (active + dir + PROJECTS.length) % PROJECTS.length
  const Arrow = dir < 0 ? ArrowLeft : ArrowRight
  return (
    <button
      type="button"
      onClick={() => onPick(i)}
      aria-label={(dir < 0 ? t.previous : t.next)(PROJECTS[i].title)}
      className={`pill btn-blank min-h-11 !gap-2 max-sm:!px-3.5 ${dir > 0 ? 'flex-row-reverse' : ''}`}
    >
      <Arrow size={17} aria-hidden />
      <span className="max-[359px]:hidden">{PROJECTS[i].title}</span>
    </button>
  )
}

/** zoom and reset for the expanded object */
function ViewControls({ className = '' }: { className?: string }) {
  const t = useCopy().work
  const button =
    'grid size-11 place-items-center rounded-full text-fg transition-colors hover:text-accent-ink'
  return (
    <div
      role="group"
      aria-label={t.view}
      className={`absolute right-[max(1.25rem,calc((100%-85rem)/2))] z-10 flex rounded-full border border-line bg-bg ${className}`}
    >
      <button type="button" aria-label={t.zoomOut} onClick={() => zoomBy(1 / 1.2)} className={button}>
        <Minus size={17} aria-hidden />
      </button>
      <button type="button" aria-label={t.zoomIn} onClick={() => zoomBy(1.2)} className={button}>
        <Plus size={17} aria-hidden />
      </button>
      <button type="button" aria-label={t.reset} onClick={resetView} className={button}>
        <RotateCcw size={15} aria-hidden />
      </button>
    </div>
  )
}

/** how long one feature gets on the object, and in the tour */
const FEATURE_MS = 3400
const TOUR_STEP_MS = 4600

/** Focus mode — feature panel: beside the object on desktop, bottom sheet on phones */
function FocusPanel({
  project,
  featuredIndex,
  onGoTo,
}: {
  project: Project
  featuredIndex: number
  onGoTo: (i: number) => void
}) {
  const copy = useCopy()
  const t = copy.work
  const href = useHref()
  const { description, features } = copy.projects[project.id]
  const sceneFailed = useUI((s) => s.sceneFailed)
  /* the feature being shown on the object right now */
  const [playing, setPlaying] = useState<number | null>(null)
  const [touring, setTouring] = useState(false)
  const nextTimer = useRef(0)
  const endTimer = useRef(0)
  const listRef = useRef<HTMLUListElement>(null)

  const stop = () => {
    window.clearTimeout(nextTimer.current)
    window.clearTimeout(endTimer.current)
    setTouring(false)
    setPlaying(null)
    scrollStore.hotspot = null
  }

  /** play one feature on the 3D object and point at the part it happens on */
  const play = (i: number) => {
    window.clearTimeout(nextTimer.current)
    window.clearTimeout(endTimer.current)
    scrollStore.modelAction.n += 1
    scrollStore.modelAction.name = FEATURE_ACTIONS[project.id][i] ?? null
    scrollStore.hotspot = i
    setPlaying(i)
    endTimer.current = window.setTimeout(() => {
      setPlaying(null)
      if (scrollStore.hotspot === i) scrollStore.hotspot = null
    }, FEATURE_MS)
  }

  /** every feature in turn, starting at `i` */
  const tour = (i: number) => {
    if (i >= features.length) {
      stop()
      return
    }
    setTouring(true)
    play(i)
    listRef.current?.children[i]?.scrollIntoView({ block: 'nearest' })
    nextTimer.current = window.setTimeout(() => tour(i + 1), TOUR_STEP_MS)
  }

  /* opening a project shows its first feature, so the list explains itself */
  useEffect(() => {
    if (!motionOff() && !sceneFailed) nextTimer.current = window.setTimeout(() => play(0), 1000)
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, sceneFailed])

  const close = () => {
    playCue('close')
    useUI.getState().closeFocus()
  }

  const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    onGoTo((featuredIndex + (e.key === 'ArrowRight' ? 1 : -1) + PROJECTS.length) % PROJECTS.length)
  }

  return (
    <div className="relative">
      <button
        type="button"
        data-close
        onClick={close}
        aria-label={t.closePanel}
        className="icon-button absolute -right-2 -top-2"
      >
        <X size={20} aria-hidden />
      </button>

      <h3 className="display-md pe-12">{project.title}</h3>
      <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={href(`work/${project.slug}`)} className="pill btn-solid min-h-11">
          {t.readMore}
          <ArrowRight size={16} aria-hidden />
        </a>
        <ProjectLinks project={project} className="min-h-11" />
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <h4 className="text-[0.95rem] font-semibold">{t.whatItDoes}</h4>
        {!sceneFailed && (
          <button type="button" onClick={() => (touring ? stop() : tour(0))} className="pill !px-4">
            {touring ? <Square size={13} aria-hidden /> : <Play size={14} aria-hidden />}
            {touring ? t.stopTour : t.tour}
          </button>
        )}
      </div>
      <p className="small mt-1" id="feature-hint">
        {sceneFailed ? t.main : t.pick}
      </p>
      {sceneFailed ? (
        <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[0.9rem] leading-snug">
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : (
        <ul ref={listRef} className="mt-1.5 space-y-1">
          {features.map((f, i) => (
            <li key={f}>
              <button
                type="button"
                onClick={() => {
                  playCue('run')
                  setTouring(false)
                  play(i)
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') scrollStore.hotspot = i
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'touch' && scrollStore.hotspot === i) scrollStore.hotspot = null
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
                className="feature-row group"
              >
                <span>{f}</span>
                <Play
                  size={14}
                  aria-hidden
                  className="ml-auto mt-1 shrink-0 text-accent-ink opacity-60 transition-opacity group-hover:opacity-100 group-data-playing:fill-current group-data-playing:opacity-100"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* project switcher inside focus mode (← / → keys too) */}
      <div
        className="-mx-1.5 mt-4 flex items-center border-t border-line pt-3"
        role="group"
        aria-label={t.choose}
        onKeyDown={onTabKey}
      >
        <ProjectTabs active={featuredIndex} onPick={onGoTo} />
      </div>
    </div>
  )
}
