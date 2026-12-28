/**
 * About-section data — the developer profile behind the portfolio.
 * Sourced from the public GitHub profile (TanvirHasanHridoy), the shipped
 * projects and their real tech choices. Edit freely: this file is the single
 * source of truth for the About section copy.
 */

export const PROFILE = {
  name: 'S M Tanvir Hasan Hridoy',
  role: 'Full-Stack Developer',
  location: 'Chemnitz, Germany',
  timezone: 'Europe/Berlin · CET / CEST',
  /** hero line under the headline */
  intro:
    'My latest projects are a job-application helper, a multiplayer Sudoku site and a travel alarm for phones. I’m open to working-student and entry-level roles.',
  openTo: 'Open to working-student and entry-level roles in Germany',
  roles: ['Software developer', 'Software engineer', 'IT specialist'],
  links: {
    github: 'https://github.com/TanvirHasanHridoy',
    linkedin: 'https://www.linkedin.com/in/th-hridoy/',
  },
  bio: [
    'I build complete products with React and Node.js: APIs and live connections on the server, front ends for the web, and Expo apps for phones.',
    'Lately that means an app that tailors CVs to job ads, a multiplayer Sudoku site with voice chat, and an alarm that wakes you before your stop. I enjoy problems like matchmaking, keeping devices in sync, offline storage and generating PDFs.',
  ],
} as const

/**
 * Contact address for the privacy notice only (deliberately not in the footer). Assembled at runtime so the
 * plain address never sits in the HTML or bundle for simple scrapers.
 */
export const contactEmail = (): string => ['th.hridoy2021', 'gmail.com'].join('@')

/**
 * Contact form endpoint. The footer posts JSON to this URL directly. A
 * Formspree form ID is public by design (it is visible in every submission),
 * so the live one is the default; set VITE_CONTACT_ENDPOINT to override it.
 */
export const CONTACT_ENDPOINT =
  (import.meta.env.VITE_CONTACT_ENDPOINT ?? '').trim() || 'https://formspree.io/f/mzegovrk'

/** Public repositories worth opening first. */
export const REPOS: Array<{ name: string; text: string; href: string }> = [
  {
    name: 'Karaoke Recorder',
    text: 'Chrome extension: sing along with YouTube karaoke, record your voice, tune it and download the mix.',
    href: 'https://github.com/TanvirHasanHridoy/karaoke-recorder',
  },
  {
    name: 'Chemnitz Institutions',
    text: 'A directory of institutions in Chemnitz, with a React front end and a Node/Express API.',
    href: 'https://github.com/TanvirHasanHridoy/Chemnitz-Institutions-Frontend',
  },
  {
    name: 'This website',
    text: 'The 3D scenes and physics you’re scrolling past, built with React Three Fiber.',
    href: 'https://github.com/TanvirHasanHridoy/Th-Hridoy-Designer-Portfolio',
  },
]

/** The tools I use most, each with the project that shows it. */
export const TOOLS: Array<{ name: string; usedIn: string }> = [
  { name: 'TypeScript', usedIn: 'JobFlow AI, NapTrip, this site' },
  { name: 'React', usedIn: 'Co-doku, this site' },
  { name: 'Next.js', usedIn: 'JobFlow AI' },
  { name: 'Node.js and Express', usedIn: 'Chemnitz Institutions' },
  { name: 'PostgreSQL and Prisma', usedIn: 'JobFlow AI' },
  { name: 'Supabase', usedIn: 'JobFlow AI, Co-doku' },
  { name: 'WebSockets and WebRTC', usedIn: 'Co-doku' },
  { name: 'React Native and Expo', usedIn: 'NapTrip' },
  { name: 'LLM APIs', usedIn: 'JobFlow AI (DeepSeek, Gemini, OpenRouter, SAIA)' },
  { name: 'Three.js and GSAP', usedIn: 'This site' },
]

/** Short timeline, from the public GitHub history. */
export const TIMELINE: Array<{ year: string; text: string }> = [
  { year: '2026', text: 'Rebuilt this portfolio with live 3D and physics' },
  { year: '2025', text: 'Built JobFlow AI, Co-doku and NapTrip' },
  { year: '2024', text: 'Built the Chemnitz Institutions directory' },
  { year: '2023', text: 'First portfolio, then an online shop with its own REST API' },
  { year: '2019–22', text: 'Learned JavaScript and React Native with small practice apps' },
]
