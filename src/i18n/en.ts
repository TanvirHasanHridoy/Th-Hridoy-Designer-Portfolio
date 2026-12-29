import type { ProjectId } from '../data/projects'

interface ProjectCopy {
  /** two or three words under the object in the hero */
  kind: string
  tags: string[]
  description: string
  /** one line each; order matches FEATURE_ACTIONS in data/projects.ts */
  features: string[]
}
interface Named {
  name: string
  text: string
}

/** All English texts except the project pages, notes and legal pages (src/content). */
export const en = {
  skip: 'Skip to the content',
  role: 'Full-stack developer',
  place: 'Chemnitz, Germany',

  nav: {
    label: 'Main',
    home: 'Home',
    work: 'Work',
    about: 'About',
    notes: 'Notes',
    match: 'Job match',
    lab: 'Lab',
    contact: 'Contact',
    menu: 'Menu',
    close: 'Close',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    menuLabel: 'Site navigation',
    /** the switch shows the other language, written in that language */
    otherLang: 'Deutsch',
    otherLangShort: 'DE',
  },
  settings: {
    toDark: 'Switch to dark',
    toLight: 'Switch to light',
    pause: 'Pause motion',
    play: 'Allow motion',
    sound: 'Sound',
  },

  hero: {
    headline: ['I build full-stack web apps,', 'real-time 3D graphics', 'and interactive experiences.'],
    intro:
      'Three of my projects: a job-application helper, a multiplayer Sudoku site and a travel alarm for phones. I’m open to working-student and entry-level roles.',
    objects: 'My projects',
    seeWork: 'See the work',
    contact: 'Contact me',
    now: 'Now, December 2026:',
    nowText: 'making NapTrip’s alarm more dependable and rebuilding this website.',
  },

  work: {
    title: 'Three projects, up close',
    intro: 'Keep scrolling and each project comes to the front in turn. Open one to play its features, or read how I built it.',
    introOpen: 'Drag the object to turn it, or click it to replay its story. Press Esc to close.',
    introOpenNoScene: 'Use the arrow keys to switch projects. Press Esc to close.',
    arena: 'Projects. Left and right arrow keys switch between them, Enter shows the features.',
    dragHint: 'Drag to spin',
    keysHint: 'Arrow keys to switch, Enter to open',
    drag: 'Drag',
    readMore: 'How I built it',
    showFeatures: 'Play features',
    openLive: 'Open live',
    viewSource: 'View source',
    choose: 'Choose a project',
    show: (title: string) => `Show ${title}`,
    previous: (title: string) => `Previous project: ${title}`,
    next: (title: string) => `Next project: ${title}`,
    panel: (title: string) => `${title}: features`,
    closePanel: 'Close features',
    privateCode: 'The code is private. I’m happy to walk you through it.',
    noDemo: 'No live demo yet.',
    whatItDoes: 'What it does',
    pick: 'Pick one to see it on the object.',
    main: 'The main features',
    tour: 'Play the tour',
    stopTour: 'Stop the tour',
    builtWith: 'Built with',
    view: 'Object view',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Reset view',
    video: 'Watch it work',
    download: 'Download the Android app',
  },

  projects: {
    'job-flow': {
      kind: 'Job applications',
      tags: ['AI', 'Next.js', 'PostgreSQL', 'PDF export'],
      description:
        'Helps you apply for jobs: it adapts your CV and cover letter to each job ad, scores how well you match and tracks every application.',
      features: [
        'Scores how well your CV fits a job ad: AI sorts the skills, plain code does the maths, so every score can be checked',
        'Rewrites your CV and cover letter for each job, and shows which skills match exactly, nearly or not at all',
        'German CV and cover-letter layouts (DIN 5008), plus UK and US versions',
        'A board that follows every application through each stage and keeps its history',
        'PDFs with real, selectable text that hiring software can read',
      ],
    },
    'sudoku-online': {
      kind: 'Multiplayer Sudoku',
      tags: ['Real-time', 'WebSockets', 'WebRTC', 'Ranked play'],
      description:
        'Multiplayer Sudoku in the browser: race other players, team up on one board or solve the daily puzzle. Solo games also work offline.',
      features: [
        'Race other players on the same puzzle, with ranked matches and a rating that moves up or down',
        'Solve quickly to charge abilities, like splashing ink on a rival’s board or scrambling their keypad',
        'One new puzzle for everyone at midnight, with a streak calendar and a leaderboard',
        'Hints that explain the next logical step, from beginner to expert techniques',
        'Solve one board together, with voice chat, pointers and live spectators',
      ],
    },
    naptrip: {
      kind: 'Travel alarm',
      tags: ['Mobile app', 'Expo', 'React Native'],
      description:
        'A travel alarm for phones, built as a prototype: it follows your journey and wakes you before your stop.',
      features: [
        'Wakes you when you get close to your stop, even if your phone is on silent',
        'Follows the journey and shows progress, distance left and estimated arrival',
        'Live arrival boards for Berlin and Brandenburg, with delays before you board',
        'A dark map: long-press to drop a pin and see the wake-up zone',
        'Keeps favourites and recent trips on your phone, so they work offline',
      ],
    },
  } as Record<ProjectId, ProjectCopy>,

  about: {
    title: ['Full-stack developer,', 'based in Chemnitz.'],
    bio: [
      'I build complete products with React and Node.js: APIs and live connections on the server, front ends for the web, and Expo apps for phones.',
      'Lately that means an app that tailors CVs to job ads, a multiplayer Sudoku site with voice chat, and an alarm that wakes you before your stop. I enjoy problems like matchmaking, keeping devices in sync, offline storage and generating PDFs.',
    ],
    open: 'Open to work',
    openText: 'Working-student and entry-level roles in Germany:',
    roles: ['Software developer', 'Software engineer', 'IT specialist'],
    match: 'Check me against your job ad',
    toolsTitle: 'What I work with',
    tools: [
      { name: 'TypeScript', text: 'JobFlow AI, NapTrip, this site' },
      { name: 'React', text: 'Co-doku, this site' },
      { name: 'Next.js', text: 'JobFlow AI' },
      { name: 'Node.js and Express', text: 'Chemnitz Institutions' },
      { name: 'PostgreSQL and Prisma', text: 'JobFlow AI' },
      { name: 'Supabase', text: 'JobFlow AI, Co-doku' },
      { name: 'WebSockets and WebRTC', text: 'Co-doku' },
      { name: 'React Native and Expo', text: 'NapTrip' },
      { name: 'LLM APIs', text: 'JobFlow AI (DeepSeek, Gemini, OpenRouter, SAIA)' },
      { name: 'Three.js and GSAP', text: 'This site' },
    ] as Named[],
    reposTitle: 'Code to look at',
    repos: {
      karaoke: {
        name: 'Karaoke Recorder',
        text: 'Chrome extension: sing along with YouTube karaoke, record your voice, tune it and download the mix.',
      },
      institutions: {
        name: 'Chemnitz Institutions',
        text: 'A directory of institutions in Chemnitz, with a React front end and a Node/Express API.',
      },
      site: { name: 'This website', text: 'The 3D scenes, the physics and the pages you’re reading.' },
    },
    timelineTitle: 'So far',
    timeline: [
      { name: '2026', text: 'Built NapTrip and rebuilt this portfolio with live 3D and physics' },
      { name: '2025', text: 'Built JobFlow AI and Co-doku' },
      { name: '2024', text: 'Built the Chemnitz Institutions directory' },
      { name: '2023', text: 'First portfolio, then an online shop with its own REST API' },
      { name: '2019–22', text: 'Learned JavaScript and React Native with small practice apps' },
    ] as Named[],
  },

  contact: {
    title: 'Write to me',
    text: 'I’m looking for a working-student or entry-level role in Germany as a software developer, software engineer or IT specialist.',
    basedIn: 'Based in',
    localTime: (time: string) => `${time} local time`,
    elsewhere: 'Elsewhere',
    name: 'Name',
    namePlaceholder: 'Your name',
    email: 'Email',
    emailPlaceholder: 'you@company.com',
    message: 'Message',
    messagePlaceholder: 'Your message',
    topic: 'What is it about?',
    noScript: 'The contact form needs JavaScript. Without it, please write to me on',
    topicPlaceholder: 'Choose a topic',
    trap: 'Website',
    send: 'Send message',
    sending: 'Sending…',
    linkedin: 'Message on LinkedIn',
    sentTitle: 'Message sent',
    sentText: (name: string) => `Thank you, ${name}. Your message is on its way to my inbox. I’ll reply to`,
    sentAgain: 'Write another message',
    problems: {
      invalid: 'Please check your email address and write at least 10 characters.',
      links: 'Your message has too many links. Please keep it to three.',
      limit: 'You have already sent a few messages. Please try again in an hour, or write to me on LinkedIn.',
      blocked: 'The spam check stopped this message. Please reload the page and try again, or write to me on LinkedIn.',
      error: 'Your message was not sent. Your text is still here, so you can try again, or write to me on LinkedIn.',
    },
    privacy: 'An invisible check keeps spam out. How your message is handled is described in the',
    privacyLink: 'privacy notice',
    cta: 'Looking for a developer?',
    ctaButton: 'Contact me',
  },

  footer: { impressum: 'Impressum', privacy: 'Privacy', label: 'Legal and more' },

  page: {
    whatFor: 'What it is',
    who: 'For whom',
    hard: 'The hard part',
    choices: 'Choices I made',
    proof: 'See for yourself',
    tour: 'A tour of the features',
    tourStep: (n: number, total: number) => `${n} of ${total}`,
    tourPrev: 'Previous feature',
    tourNext: 'Next feature',
    tourAuto: 'Play all',
    tourStop: 'Stop',
    seeIn3d: 'Turn the object in 3D',
    nextProject: 'Next project',
    objectAlt: (title: string) => `3D model of ${title}`,
    status: 'Status',
    year: 'Year',
    allNotes: 'All notes',
    minutes: (n: number) => `${n} min read`,
  },

  sudoku: {
    title: 'Try a round',
    intro: 'A Sudoku with one solution. Three wrong digits and it’s over. Pick a square, then a digit, or use the arrow and number keys.',
    board: 'Sudoku board',
    digits: 'Enter a digit',
    cell: (row: number, column: number, digit: string) => `Row ${row}, column ${column}, ${digit || 'empty'}`,
    hintButton: 'Hint',
    restart: 'Start again',
    lives: (n: number) => (n === 1 ? '1 try left' : `${n} tries left`),
    right: (digit: string) => `${digit} fits.`,
    wrong: (digit: string, left: number) => `${digit} doesn’t go there. ${left === 1 ? 'One try' : `${left} tries`} left.`,
    lost: 'That was the third wrong digit. Start again?',
    solved: 'Solved. Well done!',
    hint: (digit: string, house: 'row' | 'column' | 'box' | null) =>
      house
        ? `In this ${house}, ${digit} fits in only one square: the selected one. That’s called a hidden single.`
        : `Every other digit is already in this square’s row, column or box. Only ${digit} is left, a naked single.`,
  },

  notes: {
    title: 'Notes',
    intro: 'How some of the harder parts of my projects work. Everything described here is public code you can open and check.',
    read: 'Read',
  },

  lab: {
    title: ['Pick a shape up.', 'Throw it.'],
    text: 'They have weight, bounce off each other and drift back. The physics runs in your browser.',
    noScene: 'This part needs 3D graphics, which your browser has switched off.',
    throwAll: 'Throw them all',
    back: 'Back to the projects',
    grab: 'Grab',
    loading: 'Loading the shapes…',
  },

  match: {
    title: 'Check me against your job ad',
    intro:
      'Paste a job ad in English or German. This page lists the skills it names, and shows which of them you can see in my projects.',
    label: 'Job ad',
    placeholder: 'Paste the text of the ad here',
    button: 'Compare',
    clear: 'Clear',
    empty: 'I found no skills I know the name of in this text. Paste the part of the ad that lists the requirements.',
    needText: 'Paste a job ad first.',
    result: (found: number, total: number) => `${found} of ${total} skills named in the ad appear in my projects`,
    resultOne: (found: number): string =>
      found ? 'The one skill named in the ad appears in my projects' : 'The one skill named in the ad does not appear in my projects',
    found: 'In my projects',
    related: 'Something close',
    missing: 'Not shown on this site',
    relatedTo: (skill: string) => `close to ${skill}`,
    seenIn: 'seen in',
    missingNote: 'That doesn’t always mean I can’t do it. Ask me.',
    howTitle: 'How this works',
    how: [
      'Your text stays in this browser tab. It is not sent or saved anywhere.',
      'There is no AI in it. A short script looks for the names of about 80 common tools and skills, in English and German, and compares them with the ones my projects use.',
      'It counts every skill the same, and it does not look at experience, degrees, languages or how important a skill is to you. So treat the number as a starting point.',
    ],
    contact: 'Write to me about this job',
  },
}

export type Copy = typeof en
