/** Facts about the owner that are the same in both languages. Texts: `src/i18n`. */
export const PROFILE = {
  name: 'S M Tanvir Hasan Hridoy',
  links: {
    github: 'https://github.com/TanvirHasanHridoy',
    linkedin: 'https://www.linkedin.com/in/th-hridoy/',
  },
} as const

/** Contact address for the privacy notice (deliberately not in the footer). */
export const PRIVACY_EMAIL = 'th.hridoy2021@gmail.com'

/** Impressum block, the same one JobFlow AI publishes in its privacy notice. */
export const RESPONSIBLE = {
  name: 'S M Tanvir Hasan Hridoy',
  street: 'Vetterstr 54/207',
  city: '09126 Chemnitz',
  email: 'th.hridoy2013@gmail.com',
} as const

/**
 * Where a checked message goes while `api/contact.ts` has no mail key. A
 * Formspree form ID is public by design (it is visible in every submission),
 * so the live one is the default; set VITE_CONTACT_ENDPOINT to override it.
 */
export const CONTACT_ENDPOINT =
  (import.meta.env.VITE_CONTACT_ENDPOINT ?? '').trim() || 'https://formspree.io/f/mzegovrk'

/** The check every message passes first (api/contact.ts) */
export const CONTACT_GATE = '/api/contact'

/** Public repositories worth opening first; their texts are in `about.repos`. */
export const REPO_LINKS = {
  karaoke: 'https://github.com/TanvirHasanHridoy/karaoke-recorder',
  institutions: 'https://github.com/TanvirHasanHridoy/Chemnitz-Institutions-Frontend',
  site: 'https://github.com/TanvirHasanHridoy/Th-Hridoy-Designer-Portfolio',
} as const
