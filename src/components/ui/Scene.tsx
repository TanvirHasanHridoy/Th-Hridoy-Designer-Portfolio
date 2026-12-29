import { Suspense, lazy, useEffect, useMemo, useState, type ComponentType } from 'react'
import { useUI } from '../../store/store'
import ErrorBoundary from './ErrorBoundary'

/** WebGL available and not a software stand-in the browser itself warns about */
function hasWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

/**
 * Loads a 3D scene once the page is readable and the browser has a moment to
 * spare, so its code never delays the text. If it can't run, the page carries
 * on without it (`sceneFailed`).
 */
export default function Scene({ load }: { load: () => Promise<{ default: ComponentType }> }) {
  const [wanted, setWanted] = useState(false)
  const setSceneFailed = useUI((s) => s.setSceneFailed)
  const Lazy = useMemo(() => lazy(load), [load])

  useEffect(() => {
    if (!hasWebGL()) {
      setSceneFailed(true)
      return
    }
    let idle = 0
    let timer = 0
    const start = () => {
      if ('requestIdleCallback' in window) idle = requestIdleCallback(() => setWanted(true), { timeout: 1500 })
      else timer = setTimeout(() => setWanted(true), 200)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    return () => {
      window.removeEventListener('load', start)
      if (idle) cancelIdleCallback(idle)
      clearTimeout(timer)
    }
  }, [setSceneFailed])

  if (!wanted) return null
  return (
    <ErrorBoundary label="3D scene" onFail={() => setSceneFailed(true)}>
      <Suspense fallback={null}>
        <Lazy />
      </Suspense>
    </ErrorBoundary>
  )
}
