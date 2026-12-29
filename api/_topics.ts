/**
 * What a message can be about: the choices in the contact form and, in the
 * inbox, the colour and headline of the email. Shared by the page and the server.
 */
export const TOPICS = {
  job: { en: 'Job offer', de: 'Stellenangebot', color: '#1a2ffb', ink: '#ffffff', tint: '#eceeff' },
  project: { en: 'Project or collaboration', de: 'Projekt oder Zusammenarbeit', color: '#62ddcf', ink: '#0a0a0e', tint: '#e6f9f6' },
  question: { en: 'Question about my work', de: 'Frage zu meiner Arbeit', color: '#c4c1ff', ink: '#0a0a0e', tint: '#f3f2ff' },
  feedback: { en: 'Feedback or a bug', de: 'Feedback oder ein Fehler', color: '#ffc531', ink: '#0a0a0e', tint: '#fff6dd' },
  other: { en: 'Something else', de: 'Etwas anderes', color: '#0a0a0e', ink: '#ffffff', tint: '#f0f0f3' },
} as const

export type Topic = keyof typeof TOPICS
export const TOPIC_KEYS = Object.keys(TOPICS) as Topic[]
export const isTopic = (v: unknown): v is Topic => typeof v === 'string' && Object.hasOwn(TOPICS, v)
