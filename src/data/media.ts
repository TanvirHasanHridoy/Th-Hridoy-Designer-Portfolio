/**
 * Videos and the NapTrip app file. Nothing here needs editing for a video: put
 * the file in `src/media` under one of these names and the project page shows a
 * player on the next build. Until then visitors see nothing about it.
 *
 *   jobflow.mp4 (or .webm)      naptrip.mp4 (or .webm)      co-doku.mp4
 *   jobflow.jpg                 optional still shown before playing
 *   jobflow.en.vtt / .de.vtt    optional subtitles
 *   naptrip.apk                 the Android app (GitHub refuses files over 100 MB)
 */
import type { Lang, WorkSlug } from '../routes'

const files = import.meta.glob<string>('../media/*.{mp4,webm,jpg,vtt,apk}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const file = (name: string): string | undefined => files[`../media/${name}`]

/** where the app is hosted, if it is not in src/media (for example a GitHub release) */
const APK_ELSEWHERE = ''

export const APK_URL: string | null = file('naptrip.apk') ?? (APK_ELSEWHERE || null)

export interface Video {
  src: string
  poster?: string
  captions: Array<{ lang: Lang; src: string }>
}

export function videoFor(slug: WorkSlug): Video | null {
  const src = file(`${slug}.mp4`) ?? file(`${slug}.webm`)
  if (!src) return null
  return {
    src,
    poster: file(`${slug}.jpg`),
    captions: (['en', 'de'] as const).flatMap((lang) => {
      const vtt = file(`${slug}.${lang}.vtt`)
      return vtt ? [{ lang, src: vtt }] : []
    }),
  }
}
