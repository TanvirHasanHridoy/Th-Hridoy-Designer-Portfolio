import { useEffect, type RefObject } from 'react'
import type Lenis from 'lenis'
import { motionOff, onMotionChange } from '../utils/motion'
import { createBrake } from '../utils/workStops'
import { scrollStore, initPointerTracking, tickStores } from '../store/scrollStore'

/** Module-level Lenis handle: null until it has loaded, or while motion is off. */
const lenisRef: RefObject<Lenis | null> = { current: null }

export function scrollToSection(target: string, immediate = false): void {
  const el = document.querySelector<HTMLElement>(target)
  if (!el) return
  if (immediate || !lenisRef.current) {
    el.scrollIntoView({ behavior: immediate || motionOff() ? 'instant' : 'smooth' })
    return
  }
  lenisRef.current.scrollTo(el, { duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) })
}

/** Move the page at once, without a glide. */
export function jumpTo(y: number): void {
  if (lenisRef.current) lenisRef.current.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo({ top: y, behavior: 'instant' })
}

/** In-page navigation: glide to a section and keep the address shareable. */
function navigateTo(hash: string): void {
  /* #hero is just the bare page */
  window.history.pushState(
    null,
    '',
    hash === '#hero' ? window.location.pathname + window.location.search : hash,
  )
  scrollToSection(hash)
  /* keyboard users continue from where the page went */
  const el = document.querySelector<HTMLElement>(hash)
  if (el && !el.hasAttribute('tabindex')) el.tabIndex = -1
  el?.focus({ preventScroll: true })
}

/**
 * The one clock of the home page and the Lab: smooth wheel scrolling (Lenis,
 * loaded after the page is readable) and the per-frame store the 3D reads.
 * Links are plain anchors everywhere; those pointing at a section of the page
 * we are already on are caught here and glide instead of jumping.
 */
export function useSmoothScroll(smooth = true): void {
  useEffect(() => {
    let alive = true
    let raf = 0
    const removePointer = initPointerTracking()
    const brake = createBrake()
    /* touch screens scroll natively and use the snap points in index.css */
    const wheel = window.matchMedia('(pointer: fine)')

    const syncLenis = async () => {
      if (!smooth || motionOff() || !wheel.matches) {
        lenisRef.current?.destroy()
        lenisRef.current = null
        return
      }
      if (lenisRef.current) return
      const { default: Lenis } = await import('lenis')
      if (!alive || motionOff() || lenisRef.current) return
      const lenis = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        virtualScroll: (data) => {
          if (data.event.type === 'wheel' && !data.event.ctrlKey) data.deltaY = brake(data.deltaY, lenis.targetScroll)
          return true
        },
      })
      lenisRef.current = lenis
    }
    void syncLenis()
    const stopMotion = onMotionChange(() => void syncLenis())

    let lastTime = performance.now()
    let lastY = window.scrollY
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      lenisRef.current?.raf(now)
      const y = window.scrollY
      const limit = document.documentElement.scrollHeight - window.innerHeight
      scrollStore.scrollY = y
      scrollStore.scrollVelocity = y - lastY
      scrollStore.scrollProgress = limit > 0 ? y / limit : 0
      lastY = y
      tickStores(dt)
    }
    raf = requestAnimationFrame(tick)

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.('a')
      if (!link || link.target === '_blank' || link.origin !== window.location.origin) return
      if (link.pathname !== window.location.pathname) return
      const hash = link.hash || (link.hasAttribute('data-home') ? '#hero' : '')
      if (!hash || !document.querySelector(hash)) return
      e.preventDefault()
      navigateTo(hash)
    }
    document.addEventListener('click', onClick)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      document.removeEventListener('click', onClick)
      stopMotion()
      removePointer()
      lenisRef.current?.destroy()
      lenisRef.current = null
    }
  }, [smooth])
}
