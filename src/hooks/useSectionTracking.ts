import { useEffect } from 'react'
import { scrollStore } from '../store/scrollStore'
import { useUI } from '../store/store'

/**
 * Home sections in page order. `scene` picks the camera framing in `CameraRig`,
 * so sections can be reordered here without touching the choreography.
 */
const SECTIONS = [
  { selector: '#hero', scene: 0 },
  { selector: '#work', scene: 2 },
  { selector: '#about', scene: 1 },
  { selector: '#contact', scene: 4 },
] as const

/** Watches which section owns the middle of the screen, for the nav and the 3D. */
export function useSectionTracking(): void {
  useEffect(() => {
    let queued = 0
    const measure = () => {
      queued = 0
      const vh = window.innerHeight
      let owner: (typeof SECTIONS)[number] = SECTIONS[0]
      for (const section of SECTIONS) {
        const top = document.querySelector(section.selector)?.getBoundingClientRect().top
        if (top !== undefined && top <= vh * 0.55) owner = section
      }
      scrollStore.activeSection = owner.scene
      const ui = useUI.getState()
      ui.setCurrentSection(owner.selector)

      /* the project objects are fixed on screen while their heading and card
         scroll, so they get a tighter range than the section itself: in once the
         heading has cleared them, out before the next section arrives */
      const work = document.querySelector('#work')?.getBoundingClientRect()
      ui.setCarouselActive(!!work && work.top <= vh * 0.08 && work.bottom >= vh * 0.75)
    }
    const queue = () => {
      queued ||= requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue, { passive: true })
    void document.fonts?.ready.then(queue)
    return () => {
      cancelAnimationFrame(queued)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])
}
