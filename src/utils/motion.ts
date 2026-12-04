/**
 * One live answer to "does this visitor want less motion?", shared by the DOM
 * and the WebGL frame loops (the media query object is cached, so reading it
 * every frame is free).
 */
const query =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

export const prefersReducedMotion = (): boolean => query?.matches ?? false

/** Runs `fn` now and again whenever the visitor flips the OS setting. */
export function onReducedMotionChange(fn: (reduced: boolean) => void): void {
  fn(prefersReducedMotion())
  query?.addEventListener('change', (e) => fn(e.matches))
}
