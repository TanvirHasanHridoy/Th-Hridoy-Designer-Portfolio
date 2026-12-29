import { useState, type KeyboardEvent } from 'react'
import { Lightbulb, RotateCcw } from 'lucide-react'
import { useCopy } from '../i18n'
import { Part } from '../pages/Work'
import { PUZZLE, SOLUTION, findHint, sees, type Hint } from './puzzle'

const LIVES = 3

/** A small Sudoku in the style of Co-doku, played right on its project page. */
export default function Sudoku() {
  const t = useCopy().sudoku
  const [grid, setGrid] = useState(PUZZLE)
  const [at, setAt] = useState(2)
  const [mistakes, setMistakes] = useState(0)
  const [wrong, setWrong] = useState<{ cell: number; digit: string } | null>(null)
  const [hint, setHint] = useState<Hint | null>(null)
  const [message, setMessage] = useState('')

  const solved = grid === SOLUTION
  const lost = mistakes >= LIVES
  const over = solved || lost

  const restart = () => {
    setGrid(PUZZLE)
    setMistakes(0)
    setWrong(null)
    setHint(null)
    setMessage('')
  }

  const enter = (digit: string) => {
    if (over || grid[at] !== '0') return
    setHint(null)
    if (SOLUTION[at] !== digit) {
      setWrong({ cell: at, digit })
      setMistakes(mistakes + 1)
      setMessage(mistakes + 1 >= LIVES ? t.lost : t.wrong(digit, LIVES - mistakes - 1))
      return
    }
    const next = grid.slice(0, at) + digit + grid.slice(at + 1)
    setWrong(null)
    setGrid(next)
    setMessage(next === SOLUTION ? t.solved : t.right(digit))
  }

  const showHint = () => {
    const h = findHint(grid)
    if (!h || over) return
    setHint(h)
    setWrong(null)
    setAt(h.cell)
    setMessage(t.hint(h.digit, h.house))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault()
      enter(e.key)
      return
    }
    const r = Math.floor(at / 9)
    const c = at % 9
    const to =
      e.key === 'ArrowLeft' ? r * 9 + Math.max(0, c - 1)
      : e.key === 'ArrowRight' ? r * 9 + Math.min(8, c + 1)
      : e.key === 'ArrowUp' ? Math.max(0, r - 1) * 9 + c
      : e.key === 'ArrowDown' ? Math.min(8, r + 1) * 9 + c
      : -1
    if (to < 0) return
    e.preventDefault()
    setAt(to)
    e.currentTarget.querySelector<HTMLElement>(`[data-cell="${to}"]`)?.focus()
  }

  const shown = (i: number) => (wrong?.cell === i ? wrong.digit : grid[i] === '0' ? '' : grid[i])

  return (
    <Part title={t.title}>
      <div className="needs-js grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div role="grid" aria-label={t.board} className="sudoku" onKeyDown={onKeyDown}>
          {Array.from({ length: 9 }, (_, r) => (
            <div role="row" key={r} className="contents">
              {Array.from({ length: 9 }, (_, c) => {
                const i = r * 9 + c
                const value = shown(i)
                return (
                  <button
                    key={c}
                    type="button"
                    role="gridcell"
                    data-cell={i}
                    tabIndex={i === at ? 0 : -1}
                    aria-selected={i === at}
                    aria-label={t.cell(r + 1, c + 1, value)}
                    onClick={() => setAt(i)}
                    data-given={PUZZLE[i] !== '0' ? '' : undefined}
                    data-wrong={wrong?.cell === i ? '' : undefined}
                    data-near={sees(i, at) ? '' : undefined}
                    data-same={value && value === grid[at] ? '' : undefined}
                    data-because={hint?.because.includes(i) ? '' : undefined}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <p className="text-[0.95rem] leading-relaxed">{t.intro}</p>
          <div role="group" aria-label={t.digits} className="grid grid-cols-9 gap-1.5 lg:grid-cols-3">
            {[...'123456789'].map((d) => (
              <button key={d} type="button" onClick={() => enter(d)} disabled={over} className="digit">
                {d}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={showHint} disabled={over} className="pill min-h-11 disabled:opacity-50">
              <Lightbulb size={16} aria-hidden />
              {t.hintButton}
            </button>
            <button type="button" onClick={restart} className="pill min-h-11">
              <RotateCcw size={15} aria-hidden />
              {t.restart}
            </button>
          </div>
          <p className="text-[0.95rem] font-semibold">{t.lives(Math.max(0, LIVES - mistakes))}</p>
          <p role="status" className="min-h-[4.5rem] leading-relaxed">
            {message}
          </p>
        </div>
      </div>
    </Part>
  )
}
