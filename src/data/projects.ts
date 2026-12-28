/**
 * Featured work — the three flagship projects only (per user request):
 * JobFlow AI, Co-doku and NapTrip.
 * `tech`/`features` power the focus-mode detail panel; `features` order must
 * match FEATURE_ACTIONS in FeaturedWork (each line plays its own 3D action).
 * `tone` drives each slab's procedural gradient cover (no image assets);
 * live 3D models per project live in `src/canvas/ProjectModels.tsx`.
 */
export type ProjectId = 'job-flow' | 'sudoku-online' | 'naptrip'

export interface Project {
  id: ProjectId
  index: string
  title: string
  year: string
  tags: string[]
  description: string
  /** chips in the focus detail panel */
  tech: string[]
  /** headline features shown in the focus detail panel */
  features: string[]
  /** public source repo — omit when the repo is private */
  href?: string
  demo?: string
  tone: [string, string] // gradient stops
  ink: string // big numeral color on the cover
}

export const PROJECTS: Project[] = [
  {
    id: 'job-flow',
    index: '01',
    title: 'JobFlow AI',
    year: '2025',
    tags: ['ai', 'next.js', 'prisma', 'postgres', 'pdf-web'],
    description:
      'Helps you apply for jobs: it adapts your CV and cover letter to each job ad, scores how well you match and tracks every application.',
    tech: ['Next.js 16', 'DeepSeek', 'Gemini', 'OpenRouter', 'SAIA (GWDG)', 'Prisma + Supabase', 'React PDF Engine', 'Tailwind v4', 'TypeScript'],
    features: [
      'Scores how well your CV fits a job ad: AI sorts the skills, plain code does the maths, so every score can be checked',
      'Rewrites your CV and cover letter for each job, and shows which skills match exactly, nearly or not at all',
      'German CV and cover-letter layouts (DIN 5008), plus UK and US versions',
      'A board that follows every application through each stage and keeps its history',
      'PDFs with real, selectable text that hiring software can read',
    ],
    demo: 'https://job-flow.devhridoy.site',
    tone: ['#1A2FFB', '#0A0A0E'],
    ink: '#F0F1FA',
  },
  {
    id: 'sudoku-online',
    index: '02',
    title: 'Co-doku',
    year: '2025',
    tags: ['realtime', 'websockets', 'webrtc', 'elo-ranks'],
    description:
      'Multiplayer Sudoku in the browser: race other players, team up on one board or solve the daily puzzle. Solo games also work offline.',
    tech: ['React 19 + Vite', 'WebSockets', 'WebRTC P2P Voice', 'Supabase Auth & DB', 'Tailwind v4', 'PWA · offline'],
    features: [
      'Race other players on the same puzzle, with ranked matches and a rating that moves up or down',
      'Solve quickly to charge abilities, like splashing ink on a rival’s board or scrambling their keypad',
      'One new puzzle for everyone at midnight, with a streak calendar and a leaderboard',
      'Hints that explain the next logical step, from beginner to expert techniques',
      'Solve one board together, with voice chat, pointers and live spectators',
    ],
    demo: 'https://co-doku.devhridoy.site',
    tone: ['#0A0A0E', '#2439E0'],
    ink: '#F0F1FA',
  },
  {
    id: 'naptrip',
    index: '03',
    title: 'NapTrip',
    year: '2025',
    tags: ['expo', 'react-native', 'typescript', 'mobile'],
    description:
      'A travel alarm for phones, built as a prototype: it follows your journey and wakes you before your stop.',
    tech: ['Expo + React Native', 'TypeScript', 'VBB / HAFAS Transit API', 'Expo Location', 'AsyncStorage', 'EAS Build'],
    features: [
      'Wakes you when you get close to your stop, even if your phone is on silent',
      'Follows the journey and shows progress, distance left and estimated arrival',
      'Live arrival boards for Berlin and Brandenburg, with delays before you board',
      'A dark map: long-press to drop a pin and see the wake-up zone',
      'Keeps favourites and recent trips on your phone, so they work offline',
    ],
    href: 'https://github.com/TanvirHasanHridoy/NapTrip',
    tone: ['#2B2BD8', '#0A0A0E'],
    ink: '#F0F1FA',
  },
]
