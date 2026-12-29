import { useEffect, useReducer, useRef, useState, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { damp, scrollStore } from '../store/scrollStore'
import { useUI } from '../store/store'
import { ProjectModels } from './ProjectModels'

/** the families painted onto the objects' surfaces */
const SURFACE_FONTS = ['Plus Jakarta Sans Variable', 'Syne Variable', 'JetBrains Mono Variable']

/**
 * WORK CAROUSEL — mount/visibility controller for the three project objects.
 *
 * They appear twice: small, above the hero headline (they scroll away with it),
 * and as the turntable ring in Featured Work, driven by the shared state in
 * `scrollStore.carousel`. `appear` ramps 0→1 on each entrance; switching
 * between the two places restarts it, so nothing flies across the page.
 */
export function WorkCarousel() {
  const active = useUI((s) => s.carouselActive)
  const mounted = useRef(false)
  const appear = useRef(0)
  const inHero = useRef(false)
  const [, force] = useReducer((x: number) => x + 1, 0)

  /* canvas text can't swap fonts later, so wait for them before painting */
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    let alive = true
    const load = Promise.all(SURFACE_FONTS.map((f) => document.fonts.load(`700 32px "${f}"`)))
    void Promise.race([load, new Promise((r) => setTimeout(r, 2500))])
      .catch(() => undefined)
      .then(() => alive && setFontsReady(true))
    return () => {
      alive = false
    }
  }, [])

  useFrame((_, delta) => {
    if (!fontsReady) return
    const dt = Math.min(delta, 0.05)
    const stage = scrollStore.heroStage
    const hero = !active && stage.h > 0 && scrollStore.scrollY < stage.y + stage.h
    if (hero !== inHero.current) {
      inHero.current = hero
      if (hero || active) appear.current = 0
    }
    scrollStore.heroStage.active = hero

    const shown = active || hero
    appear.current = damp(appear.current, shown ? 1 : 0, 3.2, dt)
    const shouldMount = shown || appear.current > 0.02
    if (shouldMount !== mounted.current) {
      mounted.current = shouldMount
      force()
    }
  })

  if (!mounted.current) return null
  return <ProjectModels appear={appear as MutableRefObject<number>} />
}
