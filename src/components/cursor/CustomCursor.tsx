import { useEffect, useRef, useState } from 'react'

/**
 * Label disc that replaces the pointer over the 3D objects ("Drag", "Grab"),
 * because nothing else tells you they can be moved. Everywhere else the
 * visitor keeps their normal system cursor.
 *
 * An element opts in with a non-empty `data-cursor`; the value is the label.
 * It is read on every move, since what is under the pointer can change while
 * the element stays the same.
 */
export default function CustomCursor() {
  const discRef = useRef<HTMLDivElement>(null)
  const [isFine, setIsFine] = useState(false)
  const [label, setLabel] = useState('')

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    const onChange = () => setIsFine(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const disc = discRef.current
    if (!isFine || !disc) return

    const onMove = (e: PointerEvent) => {
      disc.style.translate = `${e.clientX}px ${e.clientY}px`
      /* mid-drag the pointer is captured elsewhere: keep the current label */
      if (e.buttons) return
      const target = (e.target as Element | null)?.closest?.('[data-cursor]')
      setLabel(target?.getAttribute('data-cursor') ?? '')
    }
    /* shrink to a dot while holding something, so it doesn't hide the object */
    const onPress = () => disc.toggleAttribute('data-pressed', true)
    const onRelease = () => disc.toggleAttribute('data-pressed', false)
    const onLeave = () => setLabel('')
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onPress)
    window.addEventListener('pointerup', onRelease)
    window.addEventListener('pointercancel', onRelease)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onPress)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [isFine])

  if (!isFine) return null

  return (
    <div ref={discRef} aria-hidden className="cursor-disc no-select">
      <span data-shown={label ? '' : undefined}>{label}</span>
    </div>
  )
}
