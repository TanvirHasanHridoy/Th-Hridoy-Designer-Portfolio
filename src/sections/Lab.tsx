import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import Lines from '../components/ui/Lines'
import SoundToggle from '../components/ui/SoundToggle'
import { useUI } from '../store/store'
import { scrollStore } from '../store/scrollStore'
import { useCopy, useHref } from '../i18n'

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
 * canvas behind the page (PhysicsPit); this section owns the pointer. The page
 * is always dark (`alwaysDark` in routes.ts).
 */
export default function Lab() {
  const sectionRef = useRef<HTMLElement>(null)
  const { lab: t } = useCopy()
  const href = useHref()
  const sceneFailed = useUI((s) => s.sceneFailed)
  const sceneReady = useUI((s) => s.sceneReady)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    /* touch: a press on a shape must not start a page scroll. This has to be a
       non-passive touchstart; the browser decides about scrolling right there. */
    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (e.touches.length === 1 && !onControl(e.target) && shapeAt(touch.clientX, touch.clientY) >= 0) {
        e.preventDefault()
      }
    }
    el.addEventListener('touchstart', onTouchStart, { passive: false })
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
    }
  }, [])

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
    e.currentTarget.dataset.cursor = over ? t.grab : ''
  }
  const onRelease = () => {
    scrollStore.pit.held = -1
  }

  return (
    <section
      ref={sectionRef}
      id="lab"
      className="page-x relative z-10 flex min-h-[100svh] flex-col justify-between pb-10 pt-28 min-[900px]:justify-center min-[900px]:gap-10 min-[900px]:pb-16"
      data-cursor=""
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onLostPointerCapture={onRelease}
    >
      <div>
        <Lines as="h1" lines={t.title} className="display-xl" />
        <p className="mt-5 max-w-[34ch] text-[1.05rem] leading-relaxed text-muted md:text-[1.15rem]">
          {sceneFailed ? t.noScene : t.text}
        </p>
        <p role="status" className="needs-js small mt-3">
          {!sceneFailed && !sceneReady ? t.loading : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {!sceneFailed && (
          <button
            type="button"
            onClick={() => {
              scrollStore.pit.scatter += 1
            }}
            className="pill btn-solid needs-js min-h-11"
          >
            {t.throwAll}
          </button>
        )}
        <SoundToggle className="needs-js min-h-11" />
        <a href={href('home', '#work')} className="pill btn-blank min-h-11">
          {t.back}
        </a>
      </div>
    </section>
  )
}
