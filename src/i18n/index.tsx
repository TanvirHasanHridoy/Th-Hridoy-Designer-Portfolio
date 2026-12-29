import { createContext, useContext, type ReactNode } from 'react'
import { pathFor, type Lang, type RouteKey } from '../routes'
import type { Copy } from './en'

export type { Copy }

interface PageContext {
  copy: Copy
  lang: Lang
  route: RouteKey
}

const Context = createContext<PageContext | null>(null)

export function PageProvider({ children, ...value }: PageContext & { children: ReactNode }) {
  return <Context value={value}>{children}</Context>
}

function usePage(): PageContext {
  const page = useContext(Context)
  if (!page) throw new Error('usePage outside PageProvider')
  return page
}

/** all texts, in the language of this page */
export const useCopy = (): Copy => usePage().copy
export const useLang = (): Lang => usePage().lang
export const useRoute = (): RouteKey => usePage().route

/** address builder that stays in the current language */
export function useHref(): (key: RouteKey, hash?: string) => string {
  const { lang } = usePage()
  return (key, hash) => pathFor(key, lang, hash)
}
