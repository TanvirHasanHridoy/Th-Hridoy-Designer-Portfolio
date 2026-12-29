import { Moon, Pause, Play, Sun } from 'lucide-react'
import { useCopy, useLang, useRoute } from '../../i18n'
import { alwaysDark, pathFor } from '../../routes'
import { setMotionOff, useMotionOff } from '../../utils/motion'
import { setTheme, useTheme } from '../../utils/theme'

/** `labelled` shows the words next to the icon (phone menu) */
interface Props {
  labelled?: boolean
}

const buttonClass = (labelled?: boolean) =>
  labelled ? 'pill needs-js' : 'icon-button needs-js pointer-events-auto'

/** stops everything that moves by itself; remembered for the next visit */
export function MotionToggle({ labelled }: Props) {
  const t = useCopy().settings
  const off = useMotionOff()
  const label = off ? t.play : t.pause
  const Icon = off ? Play : Pause
  return (
    <button type="button" data-motion-toggle onClick={() => setMotionOff(!off)} aria-label={label} title={label} className={buttonClass(labelled)}>
      <Icon size={17} aria-hidden />
      {labelled && label}
    </button>
  )
}

export function ThemeToggle({ labelled }: Props) {
  const t = useCopy().settings
  const theme = useTheme()
  const route = useRoute()
  if (alwaysDark(route)) return null
  const label = theme === 'dark' ? t.toLight : t.toDark
  const Icon = theme === 'dark' ? Sun : Moon
  return (
    <button type="button" data-theme-toggle onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={label} title={label} className={buttonClass(labelled)}>
      <Icon size={17} aria-hidden />
      {labelled && label}
    </button>
  )
}

/** the same page in the other language */
export function LanguageLink({ labelled }: Props) {
  const t = useCopy().nav
  const route = useRoute()
  const other = useLang() === 'en' ? 'de' : 'en'
  return (
    <a
      href={pathFor(route, other)}
      hrefLang={other}
      lang={other}
      data-language-link
      className={labelled ? 'pill' : 'icon-button pointer-events-auto text-[0.9rem] font-semibold'}
    >
      {labelled ? (
        t.otherLang
      ) : (
        <>
          {t.otherLangShort}
          <span className="sr-only"> {t.otherLang}</span>
        </>
      )}
    </a>
  )
}
