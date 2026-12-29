/** The playable board on the Co-doku page: the puzzle, its solution and one hint. */
export const PUZZLE = '190800670807000053605710800000003496003000000000000007300980500010500008500070040'

const row = (i: number) => Math.floor(i / 9)
const col = (i: number) => i % 9
const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3)

export const sees = (a: number, b: number): boolean =>
  a !== b && (row(a) === row(b) || col(a) === col(b) || box(a) === box(b))

const cells = Array.from({ length: 81 }, (_, i) => i)
const HOUSES = (['row', 'column', 'box'] as const).flatMap((kind) => {
  const of = { row, column: col, box }[kind]
  return Array.from({ length: 9 }, (_, n) => ({ kind, n, cells: cells.filter((i) => of(i) === n) }))
})

const candidates = (grid: string, i: number): string[] =>
  grid[i] !== '0' ? [] : [...'123456789'].filter((d) => !cells.some((j) => sees(i, j) && grid[j] === d))

function solve(grid: string): string | null {
  let best = -1
  let options: string[] = []
  for (const i of cells) {
    if (grid[i] !== '0') continue
    const c = candidates(grid, i)
    if (best < 0 || c.length < options.length) {
      best = i
      options = c
    }
  }
  if (best < 0) return grid
  for (const d of options) {
    const done = solve(grid.slice(0, best) + d + grid.slice(best + 1))
    if (done) return done
  }
  return null
}
export const SOLUTION = solve(PUZZLE)!

export interface Hint {
  cell: number
  digit: string
  /** the squares that prove it */
  because: number[]
  house: 'row' | 'column' | 'box' | null
}

/** The easiest next step: the only digit for a square, or the only square for a digit. */
export function findHint(grid: string): Hint | null {
  for (const house of HOUSES) {
    for (const digit of '123456789') {
      const spots = house.cells.filter((i) => candidates(grid, i).includes(digit))
      if (spots.length === 1) return { cell: spots[0], digit, because: house.cells, house: house.kind }
    }
  }
  for (const i of cells) {
    const c = candidates(grid, i)
    if (c.length === 1) {
      return { cell: i, digit: c[0], because: cells.filter((j) => sees(i, j) && grid[j] !== '0'), house: null }
    }
  }
  return null
}
