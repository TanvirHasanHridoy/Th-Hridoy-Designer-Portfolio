import { useEffect, useRef } from 'react'
import MaskedLines from '../components/ui/MaskedLines'
import Magnetic from '../components/ui/Magnetic'
import { navigateTo } from '../hooks/useSmoothScroll'
import { scrollStore } from '../store/scrollStore'
import { PROFILE } from '../data/profile'

/**
 * Hero — who, what, and two ways on. The three project objects from the canvas
 * stand in the free area above the text; that area is an empty element here,
 * measured for the canvas, so they can never overlap the headline.
 */
export default function Hero() {
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      const stage = scrollStore.heroStage
      stage.x = r.left
      stage.y = r.top + window.scrollY
      stage.w = r.width
      stage.h = r.height
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      id="hero"
      className="page-x relative flex min-h-[100svh] flex-col pb-8 pt-20 md:pb-10 md:pt-24"
    >
      <div ref={stageRef} aria-hidden className="min-h-6 flex-1" />

      <div>
        <p className="mb-4 flex items-center gap-3 md:mb-5">
          <span className="inline-block size-2 rounded-full bg-accent" />
          <span className="eyebrow">
            {PROFILE.name}, {PROFILE.location}
          </span>
        </p>
        <MaskedLines
          as="h1"
          reveal
          lines={[
            'I build full-stack web apps,',
            'real-time 3D graphics &',
            'interactive experiences.',
          ]}
          className="display-xl"
        />
        <p className="mt-6 max-w-[46ch] text-[1.05rem] leading-relaxed md:text-[1.15rem]">
          {PROFILE.intro}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Magnetic strength={0.35}>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault()
                navigateTo('#work')
              }}
              className="pill btn-solid !px-6 !py-4 !text-[0.95rem]"
            >
              See the work
            </a>
          </Magnetic>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault()
              navigateTo('#contact')
            }}
            className="pill btn-blank !px-6 !py-4 !text-[0.95rem]"
          >
            Contact me
          </a>
        </div>
      </div>
    </section>
  )
}
