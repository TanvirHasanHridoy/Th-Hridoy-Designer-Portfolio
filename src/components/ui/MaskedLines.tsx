import { useLayoutEffect, useRef, type CSSProperties, type ElementType } from 'react'
import gsap from 'gsap'

interface MaskedLinesProps {
  /** One entry per visual line — authored for responsive clamp() sizing */
  lines: readonly string[]
  as?: ElementType
  className?: string
  /** Slide the lines up once on load. Hero only: elsewhere headings just stand
      there, so nobody waits for text while scrolling. */
  reveal?: boolean
  style?: CSSProperties
}

/** A heading set line by line, optionally with a short masked reveal. */
export default function MaskedLines({
  lines,
  as: Tag = 'h2',
  className = '',
  reveal = false,
  style,
}: MaskedLinesProps) {
  const ref = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !reveal) return
    const tween = gsap.fromTo(
      el.querySelectorAll('[data-mask-inner]'),
      { yPercent: 118 },
      { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 },
    )
    return () => {
      tween.revert()
    }
  }, [reveal])

  return (
    <Tag ref={ref} className={className} style={style}>
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <span data-mask-inner>{line}</span>
        </span>
      ))}
    </Tag>
  )
}
