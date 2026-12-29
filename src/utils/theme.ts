/**
 * Light or dark: the device decides until the visitor uses the switch. The
 * inline script in index.html applies the same rule before the first paint.
 */
import { useSyncExternalStore } from 'react'
import { readChoice, saveChoice } from './storage'

export type ThemeMode = 'light' | 'dark'

const query =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null
const listeners = new Set<() => void>()

const system = (): ThemeMode => (query?.matches ? 'dark' : 'light')
const resolve = (): ThemeMode => {
  const choice = readChoice('theme')
  return choice === 'light' || choice === 'dark' ? choice : system()
}

let theme: ThemeMode = query ? resolve() : 'light'

const apply = (next: ThemeMode) => {
  theme = next
  const root = document.documentElement
  if (!root.hasAttribute('data-theme-fixed')) root.dataset.theme = next
  listeners.forEach((fn) => fn())
}

query?.addEventListener('change', () => apply(resolve()))

export function setTheme(next: ThemeMode): void {
  saveChoice('theme', next === system() ? null : next)
  apply(next)
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const useTheme = (): ThemeMode => useSyncExternalStore(subscribe, () => theme, () => 'light')
