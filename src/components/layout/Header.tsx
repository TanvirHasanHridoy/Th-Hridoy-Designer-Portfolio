import { useUI } from '../../store/store'
import { scrollToSection } from '../../hooks/useSmoothScroll'
import Magnetic from '../ui/Magnetic'
import { cn } from '../../utils/cn'

function Monogram() {
  return (
    <Magnetic strength={0.5} className="pointer-events-auto">
      <a
        href="#hero"
        onClick={(e) => {
          e.preventDefault()
          scrollToSection('#hero')
        }}
        data-cursor-variant="magnetic"
        data-cursor=""
        className="flex items-center gap-3"
      >
        <span
          className="grid size-10 place-items-center rounded-full bg-accent text-[13px] font-bold text-white no-select"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          TH
        </span>
        <span className="hidden flex-col leading-tight md:flex">
          <span className="text-[13px] font-semibold tracking-tight">S M Tanvir Hasan Hridoy</span>
          <span className="eyebrow" style={{ letterSpacing: '0.08em' }}>
            full-stack developer
          </span>
        </span>
      </a>
    </Magnetic>
  )
}

function SoundToggle() {
  const soundOn = useUI((s) => s.soundOn)
  const setSoundOn = useUI((s) => s.setSoundOn)
  const theme = useUI((s) => s.theme)

  return (
    <button
      type="button"
      data-cursor-variant="magnetic"
      data-cursor=""
      aria-label={soundOn ? 'Sound on' : 'Sound off'}
      title={soundOn ? 'Mute sound' : 'Enable sound'}
      onClick={() => setSoundOn(!soundOn)}
      className={cn(
        'pill pointer-events-auto !gap-2.5 !px-3 min-[360px]:!px-4 btn-blank transition-colors',
        theme === 'dark' ? 'border-white/15' : '',
      )}
    >
      <span className={cn('eq', soundOn && 'is-on')} aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
      <span
        className="eyebrow hidden min-[380px]:inline"
        style={{ color: 'inherit', letterSpacing: '0.1em' }}
      >
        {soundOn ? 'on' : 'off'}
      </span>
    </button>
  )
}

function TalkCTA() {
  return (
    <button
      type="button"
      data-cursor-variant="magnetic"
      data-cursor=""
      onClick={() => scrollToSection('#contact')}
      className="pill pointer-events-auto btn-sweep"
    >
      Let&apos;s talk
    </button>
  )
}

function MenuButton() {
  const menuOpen = useUI((s) => s.menuOpen)
  const setMenuOpen = useUI((s) => s.setMenuOpen)

  return (
    <button
      type="button"
      data-cursor-variant="magnetic"
      data-cursor=""
      aria-expanded={menuOpen}
      aria-controls="site-menu"
      onClick={() => setMenuOpen(!menuOpen)}
      className="pill pointer-events-auto btn-sweep"
    >
      <span className="roll">
        <span className="roll-stack">
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
          <span aria-hidden>{menuOpen ? 'Close' : 'Menu'}</span>
        </span>
      </span>
      <span
        className="grid size-3.5 place-items-center text-[10px] leading-none transition-transform duration-500"
        style={{ transitionTimingFunction: 'var(--e-io)', transform: menuOpen ? 'rotate(45deg)' : 'none' }}
        aria-hidden
      >
        ✛
      </span>
      <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
    </button>
  )
}

export default function Header() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between p-4 sm:p-5 md:p-7">
      {/* Glass strip: keeps the nav legible while copy/objects pass underneath.
          The mask fades the glass into the page instead of ending on a bar. */}
      <div
        aria-hidden
        data-header-glass
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(100%+1rem)]"
        style={{
          background:
            'linear-gradient(to bottom, color-mix(in srgb, var(--c-bg) 94%, transparent) 0%, color-mix(in srgb, var(--c-bg) 78%, transparent) 78%, transparent 100%)',
          backdropFilter: 'blur(20px) saturate(1.35)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.35)',
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)',
        }}
      />
      <Monogram />
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5">
        <SoundToggle />
        <TalkCTA />
        <MenuButton />
      </div>
    </header>
  )
}
