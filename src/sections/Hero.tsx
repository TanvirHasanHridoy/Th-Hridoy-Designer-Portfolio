import MaskedLines from '../components/ui/MaskedLines'
import { navigateTo } from '../hooks/useSmoothScroll'
import { PROFILE } from '../data/profile'

/**
 * Hero DOM — sits in front of the persistent canvas (artifact renders
 * behind, choreographed by scrollStore). Generous whitespace, bottom-left
 * mass, masked line reveals gated on the preloader curtain.
 */
export default function Hero() {
  return (
    <section id="hero" className="relative flex min-h-[100svh] flex-col justify-end px-5 pb-8 pt-32 md:px-10 md:pb-10">
      {/* statement */}
      <div className="max-w-full">
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-block size-2 rounded-full bg-accent" />
          <span className="eyebrow">
            S M Tanvir Hasan Hridoy — Chemnitz, Germany
          </span>
        </div>
        <MaskedLines
          as="h1"
          gateReady
          delay={0.15}
          stagger={0.085}
          start="top 86%"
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
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault()
              navigateTo('#work')
            }}
            data-cursor=""
            data-cursor-variant="magnetic"
            className="pill btn-solid !px-6 !py-4 !text-[0.95rem]"
          >
            See the work
          </a>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault()
              navigateTo('#contact')
            }}
            data-cursor=""
            data-cursor-variant="magnetic"
            className="pill btn-blank !px-6 !py-4 !text-[0.95rem]"
          >
            Contact me
          </a>
        </div>
      </div>

    </section>
  )
}
