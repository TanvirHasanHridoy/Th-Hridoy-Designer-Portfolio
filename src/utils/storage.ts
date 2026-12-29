/**
 * The only two things this site ever keeps on a visitor's device: a theme or a
 * motion setting they picked themselves. The privacy notice says so; update it
 * if anything is added here.
 */
export type ChoiceKey = 'theme' | 'motion'

export function readChoice(key: ChoiceKey): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null // storage blocked: the setting just lasts for this page
  }
}

export function saveChoice(key: ChoiceKey, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    /* see readChoice */
  }
}
