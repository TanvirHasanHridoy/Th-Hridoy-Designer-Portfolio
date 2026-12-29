import { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import Lines from '../components/ui/Lines'
import { PROJECTS } from '../data/projects'
import { PROFILE } from '../data/profile'
import { useCopy, useHref } from '../i18n'
import { scrollStore } from '../store/scrollStore'
import { useUI } from '../store/store'

/**
 * Hero — the projects first, then who built them. Each project is a link to its
 * page: a coloured tile with the object in it. The tile's colour sits behind
 * the canvas and the link in front of it, so the live 3D object stands inside
 * the link; until the 3D has loaded (or if it can't) a picture of the same
 * object takes its place.
 */
export default function Hero() {
  const listRef = useRef<HTMLUListElement>(null)
  const sceneReady = useUI((s) => s.sceneReady)
  const copy = useCopy()
  const href = useHref()

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      scrollStore.heroStage.tiles = Array.from(
        list.querySelectorAll<HTMLElement>('[data-object]'),
        (el) => {
          const r = el.getBoundingClientRect()
          return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height }
        },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    void document.fonts?.ready.then(measure)
    return () => {
      observer.disconnect()
      scrollStore.heroStage.tiles = []
      scrollStore.heroStage.hover = -1
    }
  }, [])

  const point = (i: number) => () => {
    scrollStore.heroStage.hover = i
  }

  return (
    <section id="hero" className="hero page-x">
      <ul ref={listRef} aria-label={copy.hero.objects} className="hero-tiles" data-live={sceneReady ? '' : undefined}>
        {PROJECTS.map((project, i) => (
          <li key={project.id} data-project={project.slug}>
            <a
              href={href(`work/${project.slug}`)}
              className="tile"
              onPointerEnter={point(i)}
              onPointerLeave={point(-1)}
              onFocus={point(i)}
              onBlur={point(-1)}
            >
              <span aria-hidden className="tile-fill" />
              <span data-object className="tile-object">
                <img src={`/objects/${project.slug}.webp`} alt="" width={720} height={720} fetchPriority="high" />
              </span>
              <span className="tile-label">
                <span className="tile-title">{project.title}</span>
                <span className="tile-kind">{copy.projects[project.id].kind}</span>
                <ArrowRight size={20} aria-hidden className="tile-arrow" />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="hero-text">
        <div>
          <p className="text-[0.95rem] font-semibold">
            {PROFILE.name}, {copy.place}
          </p>
          <Lines as="h1" lines={copy.hero.headline} className="display-xl mt-3" />
        </div>
        <div className="hero-side">
          <p className="max-w-[46ch] text-[1.05rem] leading-relaxed">{copy.hero.intro}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href="#work" className="pill btn-solid !px-6 !py-4 !text-[0.95rem]">
              {copy.hero.seeWork}
            </a>
            <a href="#contact" className="pill btn-blank !px-6 !py-4 !text-[0.95rem]">
              {copy.hero.contact}
            </a>
          </div>
          <p className="small mt-6 max-w-[46ch]">
            <span className="font-semibold text-fg">{copy.hero.now}</span> {copy.hero.nowText}
          </p>
        </div>
      </div>
    </section>
  )
}
