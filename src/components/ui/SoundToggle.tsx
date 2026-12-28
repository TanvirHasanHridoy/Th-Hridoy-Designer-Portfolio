import { useUI } from '../../store/store'
import { cn } from '../../utils/cn'

/** ambient sound switch — lives in the Lab, and in the header while sound is on */
export default function SoundToggle({ className }: { className?: string }) {
  const soundOn = useUI((s) => s.soundOn)
  const setSoundOn = useUI((s) => s.setSoundOn)

  return (
    <button
      type="button"
      data-cursor-variant="magnetic"
      data-cursor=""
      aria-pressed={soundOn}
      onClick={() => setSoundOn(!soundOn)}
      className={cn('pill pointer-events-auto btn-blank transition-colors', className)}
    >
      <span className={cn('eq', soundOn && 'is-on')} aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
      Sound
    </button>
  )
}
