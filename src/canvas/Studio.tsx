import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Color,
  DoubleSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
} from 'three'
import { BloomEffect, EffectComposer, EffectPass, RenderPass, VignetteEffect } from 'postprocessing'
import { scrollStore } from '../store/scrollStore'

/** glowing panels the objects reflect: colour, strength, position, size */
const PANELS = [
  { color: '#F0F1FA', intensity: 2.4, position: [0, 6, -6], size: [10, 6] },
  { color: '#1A2FFB', intensity: 3.2, position: [-8, 1, 2], size: [6, 10] },
  { color: '#101024', intensity: 1.1, position: [8, -2, 4], size: [6, 10] },
] as const

/** Lights and reflections, all computed here: no image files to download. */
export function Lights() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    const room = new Scene()
    for (const panel of PANELS) {
      const mesh = new Mesh(
        new PlaneGeometry(panel.size[0], panel.size[1]),
        new MeshBasicMaterial({
          color: new Color(panel.color).multiplyScalar(panel.intensity),
          side: DoubleSide,
          toneMapped: false,
        }),
      )
      mesh.position.fromArray(panel.position)
      mesh.lookAt(0, 0, 0)
      room.add(mesh)
    }
    const generator = new PMREMGenerator(gl)
    const target = generator.fromScene(room)
    scene.environment = target.texture
    generator.dispose()
    room.children.forEach((mesh) => {
      ;(mesh as Mesh<PlaneGeometry, MeshBasicMaterial>).geometry.dispose()
      ;(mesh as Mesh<PlaneGeometry, MeshBasicMaterial>).material.dispose()
    })
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl, scene])

  return (
    <>
      {/* cold key + cobalt rim accents */}
      <ambientLight intensity={0.35} />
      <directionalLight position={[-6, 8, 4]} intensity={1.4} color="#E7EAFF" />
      <directionalLight position={[5, -4, -4]} intensity={0.5} color="#1A2FFB" />
      <pointLight position={[0, -3, -5]} intensity={2.2} color="#1A2FFB" distance={18} />
    </>
  )
}

/** phones / low-core machines keep true MSAA, just at a lighter sample count */
const compactDevice = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4

/** Soft glow on the brightest spots, slightly darker corners, smooth edges. */
const BLOOM = 0.55

export function Effects() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const bloom = useMemo(
    () => new BloomEffect({ intensity: BLOOM, luminanceThreshold: 0.9, luminanceSmoothing: 0.1, mipmapBlur: true }),
    [],
  )
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, {
      multisampling: compactDevice ? 2 : 4,
      frameBufferType: HalfFloatType,
    })
    c.addPass(new RenderPass(scene, camera))
    c.addPass(
      new EffectPass(
        camera,
        bloom,
        new VignetteEffect({ offset: 0.28, darkness: 0.35 }),
      ),
    )
    return c
  }, [gl, scene, camera, bloom])

  useEffect(() => {
    /* three can't tone-map into the composer's buffers */
    const before = gl.toneMapping
    gl.toneMapping = NoToneMapping
    return () => {
      gl.toneMapping = before
      composer.dispose()
    }
  }, [gl, composer])
  useEffect(() => composer.setSize(size.width, size.height), [composer, size, dpr])

  useFrame((_, delta) => {
    /* on the coloured hero tiles a glow would only look like a smudge */
    bloom.intensity = scrollStore.heroStage.active ? 0 : BLOOM
    composer.render(delta)
  }, 1)
  return null
}
