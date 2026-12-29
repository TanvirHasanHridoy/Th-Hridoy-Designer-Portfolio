import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import MaskedLines from '../components/ui/MaskedLines'
import SoundToggle from '../components/ui/SoundToggle'
import { useUI } from '../store/store'
import { scrollStore } from '../store/scrollStore'
import { navigateTo } from '../hooks/useSmoothScroll'
import { onSystemThemeChange, systemTheme } from '../utils/theme'

gsap.registerPlugin(ScrollTrigger)

/** front-most shape under a point, or -1 (positions come from PhysicsPit) */
function shapeAt(x: number, y: number): number {
  let hit = -1
  let nearest = Infinity
  scrollStore.pit.shapes.forEach((s, i) => {
    if (s.depth < nearest && Math.hypot(x - s.x, y - s.y) < s.r) {
      nearest = s.depth
      hit = i
    }
  })
  return hit
}

const onControl = (target: EventTarget | null) =>
  !!(target as Element | null)?.closest?.('a,button')

/**
 * The Lab — physics shapes you can pick up and throw. The shapes live in the
 * canvas behind the page (PhysicsPit); this section owns the pointer. Always
 * dark: entering switches the theme, scrolling back restores the visitor's own.
 */
export default function Lab() {
  const sectionRef = useRef<HTMLElement>(null)
  const setTheme = useUI((s) => s.setTheme)
  const sceneFailed = useUI((s) => s.sceneFailed)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 58%',
      end: 'max',
      onToggle: (self) => setTheme(self.isActive ? 'dark' : systemTheme()),
    })
    const stopWatching = onSystemThemeChange(() => {
      if (!trigger.isActive) setTheme(systemTheme())
    })

    /* touch: a press on a shape must not start a page scroll. This has to be a
       non-passive touchstart; the browser decides about scrolling right there. */
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0]
      if (e.touches.length === 1 && !onControl(e.target) && shapeAt(t.clientX, t.clientY) >= 0) {
        e.preventDefault()
      }
    }
    el.addEventListener('touchstart', onTouchStart, { passive: false })
    return () => {
      trigger.kill()
      stopWatching()
      el.removeEventListener('touchstart', onTouchStart)
    }
  }, [setTheme])

  const onDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || onControl(e.target)) return
    const hit = shapeAt(e.clientX, e.clientY)
    if (hit < 0) return
    e.preventDefault() // no text selection while dragging
    /* a finger has no hover, so the shared pointer may still be elsewhere */
    scrollStore.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    scrollStore.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
    scrollStore.pit.held = hit
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (scrollStore.pit.held >= 0 || e.pointerType === 'touch') return
    /* straight to the DOM: CustomCursor reads it in this same event */
    const over = !onControl(e.target) && shapeAt(e.clientX, e.clientY) >= 0
    e.currentTarget.dataset.cursor = over ? 'Grab' : ''
  }
  const onRelease = () => {
    scrollStore.pit.held = -1
  }

  return (
    <section
      ref={sectionRef}
      id="lab"
      className="relative h-[115svh]"
      data-cursor=""
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onLostPointerCapture={onRelease}
    >
      <div className="page-x sticky top-0 flex h-[100svh] flex-col justify-between pb-10 pt-28 min-[900px]:justify-center min-[900px]:gap-10 min-[900px]:pb-16">
        <div>
          <p className="eyebrow">The lab</p>
          <MaskedLines as="h2" lines={['Pick a shape up.', 'Throw it.']} className="display-lg mt-4" />
          <p className="mt-5 max-w-[34ch] text-[1.05rem] leading-relaxed text-muted md:text-[1.15rem]">
            {sceneFailed
              ? 'This part needs 3D graphics, which your browser has switched off.'
              : 'They have weight, bounce off each other and drift back. The physics runs in your browser.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!sceneFailed && (
            <button
              type="button"
              onClick={() => {
                scrollStore.pit.scatter += 1
              }}
              className="pill btn-solid"
            >
              Throw them all
            </button>
          )}
          <SoundToggle />
          <button type="button" onClick={() => navigateTo('#contact')} className="pill btn-sweep btn-blank">
            Contact me
          </button>
        </div>
      </div>
    </section>
  )
}
