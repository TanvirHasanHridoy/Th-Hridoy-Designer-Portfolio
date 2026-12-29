import { PROJECTS } from '../data/projects'

/**
 * The work section holds still while the page scrolls through it, one stretch
 * per project (its height is set in index.css, `.work`). These are the page
 * positions where the stretches begin.
 */
export interface WorkStops {
  stops: number[]
  /** length of one stretch */
  span: number
}

export function workStops(): WorkStops | null {
  const work = document.querySelector<HTMLElement>('#work')
  const stage = work?.querySelector<HTMLElement>('.work-stage')
  if (!work || !stage) return null
  const top = work.getBoundingClientRect().top + window.scrollY
  const span = (work.offsetHeight - stage.offsetHeight) / PROJECTS.length
  /* the list without JavaScript has nothing to walk through */
  if (span < 50) return null
  return { stops: PROJECTS.map((_, i) => Math.round(top + i * span)), span }
}

/** the project whose stretch the page is in; before the section the first, after it the last */
export function projectAt(y: number, { stops, span }: WorkStops): number {
  const i = Math.floor((y - stops[0]) / span + 0.12)
  return Math.min(PROJECTS.length - 1, Math.max(0, i))
}

/** the longest a stop holds a wheel that never pauses, in ms */
const HOLD_MS = [1800, 1100, 1100]
/** a pause this long means the visitor has let go and is starting a new scroll */
const GESTURE_GAP_MS = 140

/**
 * A brake for fast scrolling: one flick of the wheel or trackpad can't fly past
 * the projects, it comes to rest at the next one. Each stop does this only once
 * per visit and only downwards, so nobody gets stuck.
 */
export function createBrake() {
  const used = new Set<number>()
  let heldUntil = 0
  let last = 0
  let lastDelta = 0

  /** the wheel movement to allow, given where the page is heading */
  return (deltaY: number, target: number): number => {
    const now = performance.now()
    /* a pause, or a push that is clearly stronger than the fading one before it */
    const newGesture = now - last > GESTURE_GAP_MS || (deltaY > 40 && deltaY > lastDelta * 1.8)
    last = now
    lastDelta = deltaY
    if (deltaY <= 0) {
      heldUntil = 0
      return deltaY
    }
    if (now < heldUntil && !newGesture) return 0
    const work = workStops()
    if (!work) return deltaY
    const i = work.stops.findIndex((stop, k) => !used.has(k) && target < stop - 1 && target + deltaY >= stop)
    if (i < 0) return deltaY
    used.add(i)
    heldUntil = now + HOLD_MS[i]
    return work.stops[i] - target
  }
}
