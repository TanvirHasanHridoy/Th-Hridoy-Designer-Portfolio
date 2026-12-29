import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type PerspectiveCamera } from 'three'
import { Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { motionOff } from '../utils/motion'
import { useUI } from '../store/store'
import { RoundedBox } from './RoundedBox'
import { playCue } from '../audio/engine'
import { scrollStore } from '../store/scrollStore'

/**
 * THE LAB — zero-gravity shapes you can pick up and throw.
 *
 * A rapier world without gravity: cobalt, matte black and chrome bodies are
 * drawn toward a resting point beside the text and collide there. The canvas
 * itself never receives pointer events, so every frame it publishes where each
 * shape is on screen (`scrollStore.pit.shapes`); Lab.tsx hit-tests presses
 * against that and sets `pit.held`. The held shape follows the pointer and
 * keeps its speed when released.
 *
 * With motion off the shapes stand still until the visitor grabs or throws one,
 * and for a few seconds after.
 */

type BodyKind = 'sphere' | 'capsule' | 'roundcube'
type Finish = 'cobalt' | 'obsidian' | 'chrome'

interface BodySpec {
  kind: BodyKind
  finish: Finish
  pos: [number, number, number]
  size: number
  rotation: number
}

function matProps(finish: Finish) {
  switch (finish) {
    case 'cobalt':
      return {
        color: '#1A2FFB',
        roughness: 0.16,
        metalness: 0.3,
        emissive: '#1A2FFB',
        emissiveIntensity: 0.32,
      }
    case 'obsidian':
      return { color: '#111116', roughness: 0.62, metalness: 0.18 }
    case 'chrome':
      return { color: '#E4E7F2', roughness: 0.1, metalness: 1 }
  }
}

function buildRoster(count: number, startX: number, scale: number): BodySpec[] {
  const specs: BodySpec[] = []
  const finishes: Finish[] = ['cobalt', 'obsidian', 'chrome', 'cobalt']
  const kinds: BodyKind[] = ['sphere', 'capsule', 'roundcube']
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.4
    const r = 2 + ((i * 37) % 19) / 9
    const kind = kinds[i % 3]
    const size =
      scale *
      (kind === 'sphere' ? 0.24 + ((i * 13) % 5) / 25 : kind === 'capsule' ? 0.19 : 0.32)
    specs.push({
      kind,
      finish: finishes[i % finishes.length],
      pos: [
        startX + Math.cos(a) * r * 0.8,
        Math.sin(a * 2.3) * r * 0.6,
        Math.sin(a) * r * 0.6,
      ],
      size,
      rotation: (i % 7) * 0.75,
    })
  }
  return specs
}

const clampAbs = (v: number, m: number) => Math.max(-m, Math.min(m, v))

/* collisions are frequent in the pit — one soft impact texture per window */
let lastImpactCue = 0
function impactCue(speed: number) {
  const now = performance.now()
  if (now - lastImpactCue < 180) return
  lastImpactCue = now
  playCue('impact', {
    intensity: Math.min(1, speed / 5),
    pan: Math.random() * 0.7 - 0.35,
  })
}

/** where the shapes gather, as a share of the visible half-width/half-height:
    right of the text on wide screens, between headline and buttons on tall ones */
const REST = { wide: { x: 0.45, y: 0.02 }, tall: { x: 0, y: -0.24 } }
const MAX_THROW = 16

const anchor = new Vector3()
const point = new Vector3()

function PitWorld() {
  /* fewer solver bodies on small screens — mobile GPUs/CPU first */
  const bodyCount = useMemo(() => {
    const small = window.innerWidth < 768
    const lowCores = (navigator.hardwareConcurrency ?? 8) <= 4
    return small || lowCores ? 20 : 34
  }, [])
  const roster = useMemo(
    () =>
      window.innerWidth < 900
        ? buildRoster(bodyCount, 0, window.innerWidth < 600 ? 0.56 : 0.8)
        : buildRoster(bodyCount, 2.1, 0.86), [bodyCount])
  const bodyRefs = useRef<Array<RapierRigidBody | null>>([])
  const scattered = useRef(scrollStore.pit.scatter)

  useEffect(
    () => () => {
      scrollStore.pit.shapes = []
      scrollStore.pit.held = -1
    },
    [],
  )

  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05)
    const cam = camera as PerspectiveCamera
    const pit = scrollStore.pit
    const tan = Math.tan((cam.fov * Math.PI) / 360)
    const halfH = tan * cam.position.z
    const halfW = halfH * cam.aspect
    const tall = size.width < 900
    const rest = tall ? REST.tall : REST.wide
    anchor.set(rest.x * halfW, cam.position.y + rest.y * halfH, 0)
    /* narrow screens: pull harder sideways so the cluster fits the width */
    const pullX = tall ? 9 : 5.2

    const toss = scattered.current !== pit.scatter
    scattered.current = pit.scatter

    bodyRefs.current.forEach((b, i) => {
      if (!b) return
      const t = b.translation()

      /* publish the on-screen circle; small shapes get a finger-sized target */
      point.set(t.x, t.y, t.z)
      const depth = cam.position.distanceTo(point)
      point.project(cam)
      const shape = (pit.shapes[i] ??= { x: 0, y: 0, r: 0, depth: 0 })
      shape.x = (point.x * 0.5 + 0.5) * size.width
      shape.y = (0.5 - point.y * 0.5) * size.height
      shape.r = Math.max(((roster[i].size * 1.3) / (tan * depth)) * (size.height / 2), 22)
      shape.depth = depth

      if (pit.held === i) {
        /* follow the ray under the pointer, at the depth it was picked up */
        point
          .set(scrollStore.pointer.x, scrollStore.pointer.y, 0.5)
          .unproject(cam)
          .sub(cam.position)
          .setLength(depth)
          .add(cam.position)
        b.setLinvel(
          {
            x: clampAbs((point.x - t.x) * 14, MAX_THROW),
            y: clampAbs((point.y - t.y) * 14, MAX_THROW),
            z: -t.z * 3,
          },
          true,
        )
        return
      }

      if (toss) {
        const a = (i / bodyCount) * Math.PI * 2
        const v = 6 + (i % 5) * 1.4
        b.setLinvel({ x: Math.cos(a) * v, y: Math.sin(a) * v * 0.7, z: ((i % 3) - 1) * 3 }, true)
        b.setAngvel({ x: v * 0.4, y: -v * 0.3, z: v * 0.2 }, true)
        return
      }

      /* spring back to the resting point; mass-free, so all sizes behave alike */
      const lv = b.linvel()
      b.setLinvel(
        {
          x: (lv.x + clampAbs(anchor.x - t.x, 6) * pullX * dt) * 0.99,
          y: (lv.y + clampAbs(anchor.y - t.y, 6) * 5.2 * dt) * 0.99,
          z: (lv.z - clampAbs(t.z, 6) * 7 * dt) * 0.99,
        },
        true,
      )
    })
  })

  return (
    <group>
      {roster.map((spec, i) => (
        <RigidBody
          key={i}
          ref={(r) => {
            bodyRefs.current[i] = r ?? null
          }}
          position={spec.pos}
          rotation={[spec.rotation, spec.rotation * 0.6, spec.rotation * 0.3]}
          colliders={spec.kind === 'roundcube' ? 'cuboid' : spec.kind === 'capsule' ? 'hull' : 'ball'}
          restitution={0.82}
          friction={0.2}
          linearDamping={0.25}
          angularDamping={0.2}
          onCollisionEnter={() => {
            const lv = bodyRefs.current[i]?.linvel()
            const speed = lv ? Math.hypot(lv.x, lv.y, lv.z) : 0
            if (speed > 1.3) impactCue(speed)
          }}
        >
          {spec.kind === 'sphere' && (
            <mesh>
              <sphereGeometry args={[spec.size, 24, 24]} />
              <meshStandardMaterial {...matProps(spec.finish)} />
            </mesh>
          )}
          {spec.kind === 'capsule' && (
            <mesh>
              <capsuleGeometry args={[spec.size, spec.size * 1.9, 8, 16]} />
              <meshStandardMaterial {...matProps(spec.finish)} />
            </mesh>
          )}
          {spec.kind === 'roundcube' && (
            <RoundedBox
              args={[spec.size * 2, spec.size * 2, spec.size * 2]}
              radius={spec.size * 0.42}
              smoothness={5}
            >
              <meshStandardMaterial {...matProps(spec.finish)} />
            </RoundedBox>
          )}
        </RigidBody>
      ))}
    </group>
  )
}

export function PhysicsPit() {
  const [still, setStill] = useState(false)
  /* starts out awake, so the shapes find their places before they hold still */
  const awakeFor = useRef(3)
  const lastToss = useRef(scrollStore.pit.scatter)

  useEffect(() => {
    useUI.getState().setSceneReady(true)
    return () => useUI.getState().setSceneReady(false)
  }, [])

  useFrame((_, delta) => {
    const { held, scatter } = scrollStore.pit
    if (held >= 0 || scatter !== lastToss.current) awakeFor.current = 4
    lastToss.current = scatter
    awakeFor.current -= Math.min(delta, 0.05)
    const next = motionOff() && awakeFor.current <= 0
    if (next !== still) setStill(next)
  })

  return (
    <Physics gravity={[0, 0, 0]} timeStep="vary" paused={still}>
      <PitWorld />
    </Physics>
  )
}
