import type { Lang } from '../routes'

type Text = string | { en: string; de: string }

export interface Skill {
  name: Text
  /** how ads write it; matched as whole words. */
  find: RegExp
  /** where it can be seen. Only what this site already states about a project. */
  seen?: string[]
  /** the nearest thing in the projects, if the skill itself isn't there */
  near?: Text
}

const JOBFLOW = 'JobFlow AI'
const CODOKU = 'Co-doku'
const NAPTRIP = 'NapTrip'
const CHEMNITZ = 'Chemnitz Institutions'
const KARAOKE = 'Karaoke Recorder'
const SITE = 'this site'

/** whole word or phrase; German compounds may continue ("React-Kenntnisse") */
const w = (pattern: string, flags = 'gi') => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_+#])`, `u${flags}`)
/** names that are also ordinary words: capital letters count */
const exact = (pattern: string) => w(pattern, 'g')

/** Order matters: longer names first ("React Native" before "React"). */
export const SKILLS: Skill[] = [
  { name: 'React Native', find: w('react[ -]native'), seen: [NAPTRIP] },
  { name: 'Expo', find: exact('Expo'), seen: [NAPTRIP] },
  { name: 'Next.js', find: w('next\\.?js'), seen: [JOBFLOW] },
  { name: 'React', find: exact('REACT|React(?:\\.?[Jj][Ss])?|react\\.?js'), seen: [CODOKU, CHEMNITZ, SITE] },
  { name: 'TypeScript', find: w('typescript'), seen: [JOBFLOW, NAPTRIP, SITE] },
  { name: 'JavaScript', find: w('java[ -]?script|ecmascript|es6\\+?'), seen: [CODOKU, KARAOKE, CHEMNITZ] },
  { name: 'Node.js', find: exact('Node(?:\\.?[Jj][Ss])?|node\\.?js'), seen: [CHEMNITZ] },
  { name: 'Express', find: exact('Express(?:\\.?js)?'), seen: [CHEMNITZ] },
  { name: 'HTML', find: w('html5?'), seen: [SITE] },
  { name: 'CSS', find: w('css3?'), seen: [SITE] },
  { name: 'Tailwind CSS', find: w('tailwind'), seen: [JOBFLOW, CODOKU, SITE] },
  { name: 'Vite', find: w('vite'), seen: [CODOKU, SITE] },
  { name: 'PostgreSQL', find: w('postgres(?:ql)?'), seen: [JOBFLOW] },
  { name: 'Prisma', find: exact('Prisma'), seen: [JOBFLOW] },
  { name: 'Supabase', find: w('supabase'), seen: [JOBFLOW, CODOKU] },
  { name: { en: 'WebSockets, real-time', de: 'WebSockets, Echtzeit' }, find: w('web-?sockets?|real-?time|echtzeit\\w*|socket\\.io'), seen: [CODOKU] },
  { name: 'WebRTC', find: w('webrtc'), seen: [CODOKU] },
  { name: { en: 'REST APIs', de: 'REST-APIs' }, find: w('rest(?:ful)?[ -](?:apis?|services?|schnittstellen?)|restful|apis?|schnittstellen(?:entwicklung)?'), seen: [CHEMNITZ] },
  { name: { en: 'Large language models, AI', de: 'Sprachmodelle, KI' }, find: w('llms?|large language models?|gen(?:erative)?[ -]?ai|openai|chatgpt|ki|ai|künstliche[nr]? intelligenz|artificial intelligence|sprachmodelle?n?'), seen: [JOBFLOW] },
  { name: { en: 'Mobile apps', de: 'Mobile Apps' }, find: w('mobile[ns]? (?:apps?|applications?|development|anwendungen|entwicklung)|app-?entwicklung'), seen: [NAPTRIP] },
  { name: 'Android', find: w('android'), seen: [NAPTRIP] },
  { name: { en: 'Installable web apps (PWA)', de: 'Installierbare Web-Apps (PWA)' }, find: w('pwas?|progressive web apps?|service workers?'), seen: [CODOKU] },
  { name: { en: 'Browser extensions', de: 'Browser-Erweiterungen' }, find: w('(?:browser|chrome)[ -](?:extensions?|erweiterung(?:en)?)'), seen: [KARAOKE] },
  { name: 'Three.js, WebGL', find: w('three\\.?js|webgl'), seen: [SITE] },
  { name: { en: 'Animation (GSAP)', de: 'Animation (GSAP)' }, find: w('gsap|web ?animation(?:en|s)?'), seen: [SITE] },
  { name: { en: 'Accessibility', de: 'Barrierefreiheit' }, find: w('accessibility|a11y|wcag|bitv|barrierefrei\\w*'), seen: [SITE] },
  { name: { en: 'Responsive design', de: 'Responsives Design' }, find: w('responsives?(?: web)?[ -]?design|mobile[ -]first|responsive (?:web|layouts?|websites?|uis?|oberflächen)'), seen: [SITE] },
  { name: { en: 'Web performance', de: 'Ladezeiten, Performance' }, find: w('web performance|core web vitals|performance[ -]?optimi[sz]\\w+'), seen: [SITE] },
  { name: { en: 'More than one language', de: 'Mehrsprachigkeit' }, find: w('i18n|internationali[sz]\\w+|locali[sz]ation|lokalisierung|mehrsprachige?\\w*'), seen: [SITE] },
  { name: { en: 'PDF generation', de: 'PDF-Erzeugung' }, find: w('pdf[ -](?:generation|export|erzeugung|erstellung)'), seen: [JOBFLOW] },
  { name: { en: 'Full-stack development', de: 'Full-Stack-Entwicklung' }, find: w('full[ -]?stack\\w*'), seen: [JOBFLOW, CHEMNITZ] },
  { name: 'Git, GitHub', find: w('git|github|versionsverwaltung|version control'), seen: [SITE, NAPTRIP, KARAOKE] },
  { name: 'Vercel', find: exact('Vercel'), seen: [SITE] },

  { name: 'GitLab', find: w('gitlab'), near: 'GitHub' },
  { name: 'SQL', find: exact('SQL'), near: 'PostgreSQL, Prisma' },
  { name: 'MySQL, MariaDB', find: w('mysql|mariadb'), near: 'PostgreSQL' },
  { name: 'MS SQL Server', find: w('(?:ms[ -]?sql|sql[ -]server|t-sql|mssql)'), near: 'PostgreSQL' },
  { name: 'Oracle', find: exact('Oracle|PL/SQL'), near: 'PostgreSQL' },
  { name: 'Firebase', find: w('firebase|firestore'), near: 'Supabase' },
  { name: 'Vue.js', find: w('vue(?:\\.?js)?|nuxt(?:\\.?js)?'), near: 'React' },
  { name: 'Angular', find: w('angular(?:js)?'), near: 'React, TypeScript' },
  { name: 'Svelte', find: w('svelte(?:kit)?'), near: 'React' },
  { name: 'NestJS', find: w('nest\\.?js'), near: 'Node.js, Express' },
  { name: 'GraphQL', find: w('graphql'), near: { en: 'REST APIs', de: 'REST-APIs' } },
  { name: 'Redux', find: exact('Redux'), near: 'Zustand' },
  { name: 'Sass', find: w('sass|scss'), near: 'CSS, Tailwind CSS' },
  { name: 'Bootstrap', find: exact('Bootstrap'), near: 'Tailwind CSS' },
  { name: 'Webpack', find: w('webpack'), near: 'Vite' },
  { name: 'jQuery', find: w('jquery'), near: 'JavaScript' },
  { name: 'iOS, Swift', find: exact('iOS|Swift(?:UI)?|Objective-C'), near: 'React Native' },
  { name: 'Kotlin', find: w('kotlin'), near: 'React Native' },
  { name: 'Flutter', find: w('flutter'), near: 'React Native' },
  { name: 'CI/CD', find: w('ci ?/ ?cd|continuous (?:integration|delivery|deployment)|github actions|jenkins'), near: 'Vercel, EAS Build' },
  { name: { en: 'Authentication', de: 'Authentifizierung' }, find: w('oauth2?|authentication|authentifizierung|single sign-on|sso'), near: 'Supabase' },

  { name: 'MongoDB', find: w('mongo(?:db)?') },
  { name: 'Redis', find: w('redis') },
  { name: { en: 'Automated tests', de: 'Automatisierte Tests' }, find: w('(?:unit|integration|e2e|end-to-end)[ -]?tests?(?:ing)?|automatisierte[nr]? tests?|automated tests?|test automation|testautomatisierung|jest|vitest|cypress|playwright|selenium|junit') },
  { name: 'Docker', find: w('docker|podman') },
  { name: 'Kubernetes', find: w('kubernetes|k8s|openshift') },
  { name: 'AWS', find: exact('AWS|Amazon Web Services') },
  { name: 'Azure', find: exact('Azure') },
  { name: 'Google Cloud', find: w('google cloud|gcp') },
  { name: 'Terraform, Ansible', find: w('terraform|ansible') },
  { name: 'Java', find: exact('Java') },
  { name: 'Spring', find: exact('Spring Boot|Spring(?: Framework| MVC)?(?! 20)') },
  { name: 'C#, .NET', find: /(?<![\p{L}\p{N}])(?:C#|\.NET|ASP\.NET|Blazor)(?![\p{L}\p{N}])/gu },
  { name: 'C, C++', find: /(?<![\p{L}\p{N}])(?:C\/C\+\+|C\+\+|embedded C)(?![\p{L}\p{N}])/gu },
  { name: 'Python', find: w('python|django|fastapi|flask') },
  { name: 'PHP', find: w('php|laravel|symfony') },
  { name: 'Ruby', find: exact('Ruby(?: on Rails)?') },
  { name: 'Go', find: exact('Golang|Go(?=[,;/]| und | and | or | oder |\\))') },
  { name: 'Rust', find: exact('Rust') },
  { name: { en: 'WordPress, CMS', de: 'WordPress, CMS' }, find: w('wordpress|typo3|drupal|cms|contentful|strapi') },
  { name: 'Figma', find: exact('Figma|Adobe XD|Sketch') },
  { name: { en: 'Scrum, agile work', de: 'Scrum, agiles Arbeiten' }, find: w('scrum|kanban|agile[nmrs]?|jira') },
  { name: 'Linux', find: w('linux|ubuntu|debian|unix') },
  { name: 'Bash, PowerShell', find: w('bash|shell[ -]?(?:scripts?|scripting|skripte?)|powershell') },
  { name: 'Windows Server, Active Directory', find: w('windows[ -]server|active directory|entra id|azure ad') },
  { name: 'Microsoft 365', find: exact('Microsoft 365|Office 365|M365|MS[ -]Office|Exchange') },
  { name: { en: 'Networks', de: 'Netzwerke' }, find: w('tcp/ip|dns|dhcp|vpn|firewalls?|networking|netzwerk\\w*|lan/wlan') },
  { name: { en: 'User support', de: 'Anwendersupport' }, find: w('help ?desk|service ?desk|(?:first|second|1st|2nd)[ -]level(?:[ -]support)?|it-support|anwendersupport|user support|ticketsystem\\w*|ticketing') },
  { name: { en: 'Virtual machines', de: 'Virtualisierung' }, find: w('vmware|hyper-v|proxmox|virtuali[sz]\\w+') },
  { name: 'SAP', find: exact('SAP|ABAP|S/4HANA') },
  { name: { en: 'Machine learning', de: 'Maschinelles Lernen' }, find: w('machine learning|maschinelles lernen|pytorch|tensorflow|scikit-learn') },
  { name: { en: 'IT security', de: 'IT-Sicherheit' }, find: w('it[ -]security|it-sicherheit|cyber ?security|owasp|informationssicherheit') },
]

const text = (value: Text, lang: Lang) => (typeof value === 'string' ? value : value[lang])

export interface Found {
  name: string
  seen: string[]
  near?: string
}

/** Skills named in an ad, in the order of the list above. */
export function findSkills(ad: string, lang: Lang): Found[] {
  let rest = ad
  const found: Found[] = []
  for (const skill of SKILLS) {
    let hit = false
    /* take the words out, so "React Native" doesn't also count as "React" */
    rest = rest.replace(skill.find, () => {
      hit = true
      return ' '
    })
    if (!hit) continue
    found.push({
      name: text(skill.name, lang),
      seen: (skill.seen ?? []).map((s) => (s === SITE ? { en: 'this site', de: 'diese Website' }[lang] : s)),
      near: skill.near && text(skill.near, lang),
    })
  }
  return found
}
