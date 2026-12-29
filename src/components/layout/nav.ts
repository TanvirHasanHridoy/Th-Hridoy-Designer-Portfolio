import { useCopy, useHref, useRoute } from '../../i18n'
import { useUI } from '../../store/store'

/** Main links in reading order — shared by the header and the phone menu. */
export function useNavItems() {
  const t = useCopy().nav
  const href = useHref()
  const route = useRoute()
  const section = useUI((s) => s.currentSection)
  const home = route === 'home'
  return [
    { label: t.work, href: href('home', '#work'), current: home ? section === '#work' : route.startsWith('work/') },
    { label: t.about, href: href('home', '#about'), current: home && section === '#about' },
    { label: t.notes, href: href('notes'), current: route.startsWith('notes') },
    { label: t.lab, href: href('lab'), current: route === 'lab' },
    { label: t.contact, href: href('home', '#contact'), current: home && section === '#contact' },
  ]
}
