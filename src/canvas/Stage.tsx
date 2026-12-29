import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { CameraRig } from './CameraRig'
import { ParticleField } from './ParticleField'
import { QualityGovernor } from './QualityGovernor'
import Renderer from './Renderer'
import { Effects, Lights } from './Studio'

/* never supersample beyond the display; adaptive governor can step down */
const displayDpr = Math.min(2, window.devicePixelRatio || 1)
const lowQuality = new URLSearchParams(window.location.search).get('quality') === 'low'

/**
 * The one WebGL canvas of a page: fixed, full-viewport, behind the DOM and
 * without pointer events. It fades out and stops rendering while `needed` is
 * false (sections without any 3D).
 */
export default function Stage({ needed, children }: { needed: boolean; children: ReactNode }) {
  const [running, setRunning] = useState(true)
  useEffect(() => {
    if (needed) {
      setRunning(true)
      return
    }
    const id = window.setTimeout(() => setRunning(false), 900)
    return () => window.clearTimeout(id)
  }, [needed])

  return (
    <div
      aria-hidden
      data-scene={running ? 'running' : 'paused'}
      className="scene"
      style={{ opacity: needed ? 1 : 0 }}
    >
      <Renderer running={running} maxDpr={lowQuality ? 1 : displayDpr}>
        <QualityGovernor maxDpr={displayDpr} />
        <Lights />
        <Suspense fallback={null}>
          <CameraRig />
          <ParticleField />
          {children}
        </Suspense>
        <Effects />
      </Renderer>
    </div>
  )
}
