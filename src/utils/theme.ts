import type { ThemeMode } from '../store/store'

const query =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

/** The theme outside the Lab: whatever the visitor's device is set to. */
export const systemTheme = (): ThemeMode => (query?.matches ? 'dark' : 'light')

export function onSystemThemeChange(fn: () => void): () => void {
  query?.addEventListener('change', fn)
  return () => query?.removeEventListener('change', fn)
}
