import type { ReactElement } from 'react'
import type { NoteSlug } from '../../routes'

export interface Note {
  title: string
  summary: string
  /** ISO date, shown in the page's language */
  date: string
  minutes: number
  /** the public code it describes */
  source: { label: string; href: string }
  body: ReactElement
}
export type Notes = Record<NoteSlug, Note>
