import { Suspense, lazy, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { ParticleField } from './ParticleField'
import { CameraRig } from './CameraRig'
import { WorkCarousel } from './WorkCarousel'
import { QualityGovernor } from './QualityGovernor'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { useUI } from '../store/store'

/* the rapier world (+ its ~800 KB WASM payload) is a separate chunk. Reaching
   #work warms it (see useSectionTracking); it renders once the Lab is active */
const PhysicsPit = lazy(() =>
  import('./PhysicsPit').then((m) => ({ default: m.PhysicsPit })),
)

/* phones / low-core machines keep true MSAA, just at a lighter sample count */
const compactDevice =
  typeof window !== 'undefined' &&
  (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4)

/* never supersample beyond the display; adaptive governor can step down */
const displayDpr =
  typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
const initialQuality =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('quality')
    : null

/**
 * Requests nothing until the Lab first becomes active. It owns its Suspense
 * boundary so loading physics never blanks the rest of the scene, and its own
 * error boundary so a failed chunk only costs the pit.
 */
function LazyPit() {
  const pitActive = useUI((s) => s.pitActive)
  if (!pitActive) return null
  return (
    <ErrorBoundary label="physics pit">
      <Suspense fallback={null}>
        <PhysicsPit />
      </Suspense>
    </ErrorBoundary>
  )
}

/**
 * THE persistent WebGL canvas.
 *
 * There is exactly one `<Canvas>` for the entire application. It is
 * position-fixed, full-viewport, sits behind the DOM (z-index 0,
 * pointer-events: none) and choreographs itself by reading the reactive
 * `scrollStore` inside useFrame. It only renders while a section with 3D in it
 * is on screen.
 */
export function SceneCanvas() {
  /* About and Contact have nothing 3D to show: fade the canvas out there and,
     once the exit animations are done, stop rendering altogether */
  const needed = useUI(
    (s) =>
      s.carouselActive ||
      s.pitActive ||
      s.currentSection === '#hero' ||
      s.currentSection === '#work',
  )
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
      className="fixed inset-0 z-0"
      style={{ pointerEvents: 'none', opacity: needed ? 1 : 0, transition: 'opacity .6s var(--e-out)' }}
    >
      <Canvas
        frameloop={running ? 'always' : 'never'}
        dpr={[1, initialQuality === 'low' ? 1 : displayDpr]}
        camera={{ position: [0, 0.1, 9], fov: 42, near: 0.1, far: 80 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        style={{ position: 'fixed', inset: 0 }}
      >
        <QualityGovernor maxDpr={displayDpr} />
        <Suspense fallback={null}>
          <CameraRig />

          {/* light rig — cold key + cobalt rim accents */}
          <ambientLight intensity={0.35} />
          <directionalLight position={[-6, 8, 4]} intensity={1.4} color="#E7EAFF" />
          <directionalLight position={[5, -4, -4]} intensity={0.5} color="#1A2FFB" />
          <pointLight position={[0, -3, -5]} intensity={2.2} color="#1A2FFB" distance={18} />

          {/* offline procedural environment (no HDR download) */}
          <Environment resolution={512} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#F0F1FA" position={[0, 6, -6]} scale={[10, 6, 1]} />
            <Lightformer form="rect" intensity={3.2} color="#1A2FFB" position={[-8, 1, 2]} scale={[6, 10, 1]} />
            <Lightformer form="rect" intensity={1.1} color="#101024" position={[8, -2, 4]} scale={[6, 10, 1]} />
          </Environment>

          <ParticleField />
          <WorkCarousel />
          <LazyPit />

          {/* postprocessing MSAA is what actually anti-aliases the composer
              render target; the renderer's antialias flag alone was unused. */}
          <EffectComposer multisampling={compactDevice ? 2 : 4}>
            <Bloom intensity={0.55} luminanceThreshold={0.9} luminanceSmoothing={0.1} mipmapBlur />
            <Vignette offset={0.28} darkness={0.35} eskil={false} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  )
}
