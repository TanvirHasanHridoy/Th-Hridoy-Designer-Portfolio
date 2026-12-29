import { useCopy } from '../../i18n'
import { useUI } from '../../store/store'
import { cn } from '../../utils/cn'

/** ambient sound switch — lives in the Lab */
export default function SoundToggle({ className }: { className?: string }) {
  const soundOn = useUI((s) => s.soundOn)
  const setSoundOn = useUI((s) => s.setSoundOn)
  const t = useCopy().settings

  return (
    <button
      type="button"
      aria-pressed={soundOn}
      onClick={() => setSoundOn(!soundOn)}
      className={cn('pill btn-blank', className)}
    >
      <span className={cn('eq', soundOn && 'is-on')} aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
      {t.sound}
    </button>
  )
}
