import type { WorkSlug } from '../routes'

/**
 * The three projects: everything that is the same in both languages. Their
 * texts live in `src/i18n` (short) and `src/content/work` (project pages).
 * The order here is the order on the page and in the 3D ring; live 3D models
 * per project live in `src/canvas/ProjectModels.tsx`.
 */
export type ProjectId = 'job-flow' | 'sudoku-online' | 'naptrip'

export interface Project {
  id: ProjectId
  slug: WorkSlug
  title: string
  year: string
  tech: string[]
  /** public source repo — omit when the repo is private */
  href?: string
  demo?: string
}

export const PROJECTS: Project[] = [
  {
    id: 'job-flow',
    slug: 'jobflow',
    title: 'JobFlow AI',
    year: '2025',
    tech: ['Next.js 16', 'TypeScript', 'Prisma', 'Supabase', 'React PDF', 'Tailwind CSS 4', 'DeepSeek', 'Gemini', 'OpenRouter', 'SAIA (GWDG)'],
    demo: 'https://job-flow.devhridoy.site',
  },
  {
    id: 'sudoku-online',
    slug: 'co-doku',
    title: 'Co-doku',
    year: '2025',
    tech: ['React 19', 'Vite', 'WebSockets', 'WebRTC', 'Supabase', 'Tailwind CSS 4', 'PWA'],
    demo: 'https://co-doku.devhridoy.site',
  },
  {
    id: 'naptrip',
    slug: 'naptrip',
    title: 'NapTrip',
    year: '2026',
    tech: ['React Native', 'Expo', 'TypeScript', 'Expo Location', 'Notifee', 'AsyncStorage', 'VBB and BVG transit APIs', 'EAS Build'],
    href: 'https://github.com/TanvirHasanHridoy/NapTrip',
  },
]

/** feature order must match `projects[id].features` in the copy files */
export const FEATURE_ACTIONS: Record<ProjectId, string[]> = {
  'job-flow': ['score', 'chips', 'doc', 'kanban', 'pdf'],
  'sudoku-online': ['race', 'sabotage', 'daily', 'hint', 'coop'],
  naptrip: ['alarm', 'sprint', 'arrivals', 'pin', 'favourites'],
}
