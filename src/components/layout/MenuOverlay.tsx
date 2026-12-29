import { useEffect, useRef } from 'react'
import { useCopy, useHref } from '../../i18n'
import { useUI } from '../../store/store'
import { PROFILE } from '../../data/profile'
import { GithubMark, LinkedinMark } from '../ui/BrandIcons'
import { LanguageLink, MotionToggle, ThemeToggle } from '../ui/Settings'
import { useNavItems } from './nav'

/**
 * Navigation card for phones and small tablets, anchored under the header.
 * From 900px up the header shows the links directly. Opening and closing is a
 * CSS transition on `data-open`.
 */
export default function MenuOverlay() {
  const menuOpen = useUI((s) => s.menuOpen)
  const setMenuOpen = useUI((s) => s.setMenuOpen)
  const copy = useCopy()
  const href = useHref()
  const items = useNavItems()
  const cardRef = useRef<HTMLDivElement>(null)

  /* Escape closes; so does a press anywhere outside the card (the header button
     handles its own press, otherwise it would close and immediately reopen) */
  useEffect(() => {
    if (!menuOpen) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const card = cardRef.current
    card?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null
      if (card?.contains(t) || t?.closest('[aria-controls="site-menu"]')) return
      setMenuOpen(false)
    }
    /* tabbing out of the card closes it, so focus is never behind it */
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Element | null
      if (next && !card?.contains(next) && !next.closest('[aria-controls="site-menu"]')) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    card?.addEventListener('focusout', onFocusOut)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      card?.removeEventListener('focusout', onFocusOut)
      if (card?.contains(document.activeElement)) opener?.focus({ preventScroll: true })
    }
  }, [menuOpen, setMenuOpen])

  return (
    <div
      ref={cardRef}
      id="site-menu"
      role="dialog"
      aria-label={copy.nav.menuLabel}
      inert={!menuOpen}
      data-open={menuOpen ? '' : undefined}
      data-lenis-prevent=""
      className="menu-card min-[900px]:hidden"
    >
      <nav aria-label={copy.nav.label} className="flex flex-col">
        {[{ label: copy.nav.home, href: href('home'), current: false }, ...items, { label: copy.nav.match, href: href('match'), current: false }].map((item) => (
          <a
            key={item.href}
            href={item.href}
            data-home={item.href === href('home') ? '' : undefined}
            aria-current={item.current ? 'true' : undefined}
            onClick={() => setMenuOpen(false)}
            className="border-b border-line py-2.5 font-display text-[1.6rem] font-semibold leading-tight tracking-tight"
          >
            {item.label}
          </a>
        ))}
      </nav>
      <div className="mt-5 flex flex-wrap gap-2">
        <LanguageLink labelled />
        <ThemeToggle labelled />
        <MotionToggle labelled />
      </div>
      <div className="mt-5 flex items-center justify-between">
        <span className="small">{copy.place}</span>
        <div className="flex items-center gap-1.5">
          <a href={PROFILE.links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="icon-button border border-line">
            <GithubMark />
          </a>
          <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="icon-button border border-line">
            <LinkedinMark />
          </a>
        </div>
      </div>
    </div>
  )
}
