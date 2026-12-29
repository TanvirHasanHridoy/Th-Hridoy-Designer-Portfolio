import { useEffect, useReducer, useRef, useState, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { damp, scrollStore } from '../store/scrollStore'
import { useUI } from '../store/store'
import { ProjectModels } from './ProjectModels'

/** the families painted onto the objects' surfaces */
const SURFACE_FONTS = ['Plus Jakarta Sans Variable', 'Syne Variable']

/**
 * WORK CAROUSEL — mount/visibility controller for the three project objects.
 *
 * They appear twice: small, in the hero's project tiles (they scroll away with them),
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

  useEffect(() => () => useUI.getState().setSceneReady(false), [])

  useFrame((_, delta) => {
    if (!fontsReady) return
    const dt = Math.min(delta, 0.05)
    const { tiles } = scrollStore.heroStage
    const hero = !active && tiles.some((t) => t.h > 0 && scrollStore.scrollY < t.y + t.h)
    if (hero !== inHero.current) {
      inHero.current = hero
      if (hero || active) appear.current = 0
    }
    scrollStore.heroStage.active = hero

    const shown = active || hero
    appear.current = damp(appear.current, shown ? 1 : 0, shown ? 5.5 : 3.2, dt)
    const shouldMount = shown || appear.current > 0.02
    /* the objects are up: the pictures standing in for them can go */
    if (shown && appear.current > 0.6) useUI.getState().setSceneReady(true)
    if (shouldMount !== mounted.current) {
      mounted.current = shouldMount
      force()
    }
  })

  if (!mounted.current) return null
  return <ProjectModels appear={appear as MutableRefObject<number>} />
}
