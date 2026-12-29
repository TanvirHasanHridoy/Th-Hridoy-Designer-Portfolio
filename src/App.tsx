import { useEffect } from 'react'
import { useUI } from './store/store'
import { scrollToSection, useSmoothScroll } from './hooks/useSmoothScroll'
import { useAmbientAudio } from './hooks/useAmbientAudio'
import { useHoverSounds } from './hooks/useHoverSounds'
import { useThemeSync } from './hooks/useThemeSync'
import { useSectionTracking } from './hooks/useSectionTracking'
import CustomCursor from './components/cursor/CustomCursor'
import ErrorBoundary from './components/ui/ErrorBoundary'
import Grain from './components/ui/Grain'
import Header from './components/layout/Header'
import MenuOverlay from './components/layout/MenuOverlay'
import { SceneCanvas } from './canvas/SceneCanvas'
import Hero from './sections/Hero'
import About from './sections/About'
import FeaturedWork from './sections/FeaturedWork'
import Lab from './sections/Lab'
import Footer from './sections/Footer'

/**
 * Root composition.
 *
 * z-index map:
 *   0    persistent WebGL canvas (fixed, pointer-events: none)
 *   10   scrollable DOM sections
 *   30   film grain (one static layer)
 *   40   floating header
 *   50   menu overlay card
 *   80   label disc over 3D objects
 *   95   keyboard skip link
 */
export default function App() {
  const soundOn = useUI((s) => s.soundOn)
  const setSceneFailed = useUI((s) => s.setSceneFailed)

  useSmoothScroll()
  useAmbientAudio(soundOn)
  useHoverSounds()
  useThemeSync()
  useSectionTracking()

  /* direct links (/#work): the sections don't exist yet when the browser looks
     for the anchor, so jump there now, and again once the web fonts have set the
     final heights (unless the visitor has already moved on) */
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id || !document.getElementById(id)) return
    let moved = false
    const onMove = () => {
      moved = true
    }
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    events.forEach((name) => window.addEventListener(name, onMove, { once: true, passive: true }))
    scrollToSection(`#${id}`, true)
    void document.fonts?.ready.then(() => {
      if (!moved) scrollToSection(`#${id}`, true)
    })
    return () => events.forEach((name) => window.removeEventListener(name, onMove))
  }, [])

  return (
    <>
      <a className="skip-link" href="#work">
        Skip to the work
      </a>
      {/* no WebGL → no scene, but every word of the page still renders */}
      <ErrorBoundary label="webgl scene" onFail={() => setSceneFailed(true)}>
        <SceneCanvas />
      </ErrorBoundary>
      <Grain />
      <CustomCursor />
      <Header />
      <MenuOverlay />

      <main className="relative z-10">
        {/* DOM sections — anchors: #hero, #work, #about, #lab, #contact */}
        <Hero />
        <FeaturedWork />
        <About />
        <Lab />
        <Footer />
      </main>
    </>
  )
}
