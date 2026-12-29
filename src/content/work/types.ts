import type { WorkSlug } from '../../routes'

/**
 * One project page. Every sentence has to be checkable: in the public code, on
 * the live site or in this repository. What only the owner knows (motives,
 * lessons, numbers of users) is left out until they add it.
 */
export interface Study {
  /** page title for search engines and shared links */
  metaTitle: string
  metaDescription: string
  lead: string
  what: string[]
  who: string
  status: string
  hardTitle: string
  hard: string[]
  choices: Array<{ title: string; text: string }>
  proof: Array<{ title: string; text: string; href?: string }>
  /** short names of the five features, for the tour (texts come from i18n) */
  tour: string[]
}
export type Studies = Record<WorkSlug, Study>
