import { useCopy, useHref } from '../../i18n'
import { useUI } from '../../store/store'
import { PROFILE } from '../../data/profile'
import { LanguageLink, MotionToggle, ThemeToggle } from '../ui/Settings'
import { useNavItems } from './nav'

function Monogram() {
  const copy = useCopy()
  const href = useHref()
  return (
    <a href={href('home')} data-home className="pointer-events-auto flex items-center gap-3">
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-accent font-display text-[0.9rem] font-bold text-white no-select">
        TH
      </span>
      <span className="flex flex-col leading-tight max-lg:sr-only">
        <span className="text-[0.95rem] font-semibold tracking-tight">{PROFILE.name}</span>
        <span className="small">{copy.role}</span>
      </span>
    </a>
  )
}

function MenuButton() {
  const menuOpen = useUI((s) => s.menuOpen)
  const setMenuOpen = useUI((s) => s.setMenuOpen)
  const t = useCopy().nav

  return (
    <button
      type="button"
      aria-expanded={menuOpen}
      aria-controls="site-menu"
      aria-label={menuOpen ? t.closeMenu : t.openMenu}
      onClick={() => setMenuOpen(!menuOpen)}
      className="pill btn-blank needs-js pointer-events-auto min-h-11"
    >
      {menuOpen ? t.close : t.menu}
    </button>
  )
}

export default function Header() {
  const t = useCopy().nav
  const items = useNavItems()

  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-40 page-x flex items-center justify-between py-3 md:py-5">
      {/* Glass strip: keeps the nav legible while copy/objects pass underneath.
          The mask fades the glass into the page instead of ending on a bar. */}
      <div aria-hidden data-header-glass className="header-glass" />
      <Monogram />
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* below 900px the menu card has these; without JavaScript they wrap here */}
        <nav aria-label={t.label} className="desktop-nav pointer-events-auto items-center gap-0.5">
          {items.map((item) => (
            <a key={item.href} href={item.href} aria-current={item.current ? 'true' : undefined} className="nav-link">
              {item.label}
            </a>
          ))}
        </nav>
        <LanguageLink />
        <span className="hidden items-center gap-1 min-[900px]:flex">
          <ThemeToggle />
          <MotionToggle />
        </span>
        <span className="min-[900px]:hidden">
          <MenuButton />
        </span>
      </div>
    </header>
  )
}
