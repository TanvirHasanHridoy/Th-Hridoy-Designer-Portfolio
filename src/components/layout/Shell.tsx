import type { ReactNode } from 'react'
import { useCopy, useHref, useRoute } from '../../i18n'
import { PROFILE } from '../../data/profile'
import Grain from '../ui/Grain'
import Header from './Header'
import MenuOverlay from './MenuOverlay'

/**
 * What every page shares: skip link, header, phone menu, main and the closing
 * bar with the legal links.
 *
 * z-index map:
 *   -1   coloured project tiles in the hero (behind the canvas)
 *   0    WebGL canvas (fixed, pointer-events: none)
 *   10   page content
 *   30   film grain (one static layer)
 *   40   header · 50 menu card · 80 label disc over 3D objects · 95 skip link
 */
export default function Shell({ children, scene }: { children: ReactNode; scene?: ReactNode }) {
  const copy = useCopy()
  return (
    <>
      <a className="skip-link" href="#main">
        {copy.skip}
      </a>
      {scene}
      <Grain />
      <Header />
      <MenuOverlay />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </>
  )
}

function SiteFooter() {
  const copy = useCopy()
  const href = useHref()
  const home = useRoute() === 'home'
  return (
    <footer className="site-footer relative z-10 bg-accent text-white">
      {/* the home page ends on the contact section, the others on this line */}
      {!home && (
        <div className="page-x flex flex-wrap items-center justify-between gap-6 pb-12 pt-16 no-print">
          <p className="display-md max-w-[18ch]">{copy.contact.cta}</p>
          <a href={href('home', '#contact')} className="pill btn-white !px-6 !py-4 !text-[0.95rem]">
            {copy.contact.ctaButton}
          </a>
        </div>
      )}
      <div className="page-x">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-white/30 py-5 text-[0.9rem]">
          <span>© 2026 {PROFILE.name}</span>
          <nav aria-label={copy.footer.label} className="-mx-2 flex flex-wrap">
            {[
              [copy.nav.match, href('match')],
              [copy.nav.notes, href('notes')],
              [copy.footer.impressum, href('impressum')],
              [copy.footer.privacy, href('privacy')],
            ].map(([label, to]) => (
              <a key={to} href={to} className="px-2 py-2 underline-offset-4 hover:underline">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
