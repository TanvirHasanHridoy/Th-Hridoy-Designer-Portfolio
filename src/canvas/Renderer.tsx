import { useEffect, useInsertionEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot, extend, type ReconcilerRoot } from '@react-three/fiber'
import {
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { useUI } from '../store/store'

/* Only what the scenes use as JSX elements. React Three Fiber's own <Canvas>
   registers all of Three.js, which would ship every class it has. A new element
   (say <boxHelper>) has to be added here; Rapier uses <object3D>. */
extend({
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
})

/** Full-window WebGL canvas; what goes in are Three.js elements. */
export default function Renderer({
  running,
  maxDpr,
  children,
}: {
  running: boolean
  maxDpr: number
  children: ReactNode
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const setSceneFailed = useUI((s) => s.setSceneFailed)
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize({ width, height })
    })
    observer.observe(canvasRef.current!.parentElement!)
    return () => observer.disconnect()
  }, [])

  /* released only on the real unmount, not on StrictMode's rehearsal */
  useInsertionEffect(
    () => () => {
      root.current?.unmount()
      root.current = null
    },
    [],
  )

  useLayoutEffect(() => {
    root.current ??= createRoot(canvasRef.current!)
    root.current
      .configure({
        frameloop: running ? 'always' : 'never',
        dpr: [1, maxDpr],
        camera: { position: [0, 0.1, 8], fov: 42, near: 0.1, far: 80 },
        gl: { antialias: false, alpha: true, powerPreference: 'high-performance', stencil: false },
        size: { ...size, top: 0, left: 0 },
      })
      .catch(() => setSceneFailed(true))
    root.current.render(
      <ErrorBoundary label="3D scene" onFail={() => setSceneFailed(true)}>
        {children}
      </ErrorBoundary>,
    )
  })

  return <canvas ref={canvasRef} className="block size-full" />
}
