/**
 * One live answer to "should things stand still?", shared by the DOM and the
 * WebGL frame loops. The device's reduced-motion setting decides until the
 * visitor uses the button in the header or menu; that choice is remembered.
 * `<html data-motion="off">` mirrors it for CSS (set before the first paint by
 * the inline script in index.html).
 */
import { useSyncExternalStore } from 'react'
import { readChoice, saveChoice } from './storage'

const query =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

const listeners = new Set<() => void>()
let off = false

const resolve = () => {
  const choice = readChoice('motion')
  off = choice ? choice === 'off' : (query?.matches ?? false)
}
const publish = () => {
  document.documentElement.toggleAttribute('data-motion-off', off)
  listeners.forEach((fn) => fn())
}

if (query) {
  resolve()
  query.addEventListener('change', () => {
    resolve()
    publish()
  })
}

/** true when decorative movement must stop */
export const motionOff = (): boolean => off

export function setMotionOff(next: boolean): void {
  /* back in line with the device setting: nothing worth remembering */
  saveChoice('motion', next === (query?.matches ?? false) ? null : next ? 'off' : 'on')
  off = next
  publish()
}

export function onMotionChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const useMotionOff = (): boolean => useSyncExternalStore(onMotionChange, motionOff, () => false)
