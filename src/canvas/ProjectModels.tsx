import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import gsap from 'gsap'
import { useFrame, type RenderCallback } from '@react-three/fiber'
import * as THREE from 'three'
import { PROJECTS } from '../data/projects'
import { playCue } from '../audio/engine'
import { scrollStore, damp } from '../store/scrollStore'
import { motionOff } from '../utils/motion'
import { useUI } from '../store/store'
import { RoundedBox } from './RoundedBox'

/**
 * PROJECT OBJECTS — the project carousel itself. The three flagship builds
 * appear as standalone, perpetually animating 3D objects (no cards, no
 * slabs), each modelled on its product's real visual language:
 *   • JobFlow    — the light app window: a job ad, what it asks for against
 *                  the profile, a match score, the pipeline and the CV sheet
 *   • Co-doku    — the live "Nordic dark" game: split-bolt brand bar, race
 *                  bars, your board + a rival's, tool panel + keypad, mana
 *                  reactor and the Daily Challenge streak card
 *   • NapTrip    — a night sleeper-pod diorama: crescent moon, alarm clock
 *                  with geofence rings, sleeping passenger drifting zzz's,
 *                  live departure board and a shimmering journey arc
 * Zero external assets: every surface is drawn onto CanvasTextures.
 *
 * Stage choreography (per-object groups, damped per-frame):
 *   • ring    — cover-flow arrangement driven by the shared turntable
 *               angle (scrollStore.carousel): pointer drag / dot tweens /
 *               inertia create a spin that shelves objects to the sides;
 *               the fronted object idles, sways and answers hover
 *   • focus   — workFocusOpen + workFocusIndex: the tapped object scales up
 *               and pans right of the DOM detail panel (desktop) or into
 *               the upper half (portrait); every other object shrinks away
 *   • exit    — as the work section leaves, everything shrinks + spreads
 *               apart (appear ramp from WorkCarousel)
 *
 * Interaction plumbing (canvas is pointer-events:none, behind DOM):
 *   • drag-rotate / wheel zoom in focus mode are fed into
 *     scrollStore.modelSpin by FeaturedWork and integrated here
 *   • hover    — manual raycast every frame from scrollStore.pointer
 *   • hitzones — each object projects its world position into a screen-space
 *                circle in scrollStore.slotRects for DOM tap hit-tests
 *   • click    — FeaturedWork bumps scrollStore.modelPulse; models watch
 *                the counter and run their feature demo sequences
 */

const ACCENT = '#1A2FFB'
const INK = '#F0F1FA'
const CYAN = '#66FCF1' /* NapTrip's dark-theme glow color */
const ALARM = '#FF4E64'
/* JobFlow's palette, from job-flow.devhridoy.site */
const JF = {
  page: '#F6F8FC',
  card: '#FFFFFF',
  line: '#E3E7EF',
  ink: '#111827',
  body: '#4B5563',
  indigo: '#4F46E5',
  mark: '#DCE0FD',
} as const
/** white surfaces sit just under the bloom threshold, so they stay crisp */
const JF_SHADE = '#F4F5F9'
/* NapTrip night-pod palette */
const MINT = '#9FF7E4'
const CREAM = '#F2EEDC'
const PEACH = '#E9C39B'

/* world-space hit radius of each model root (generous, used for ray + rect) */
const HIT_R = [1.35, 1.85, 1.7]

/* ---------------------------------------------------------------- helpers */
function makeTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const SYNE = (px: number, w = 700) => `${w} ${px}px "Syne Variable", system-ui, sans-serif`
const JAK = (px: number, w = 700) => `${w} ${px}px "Plus Jakarta Sans Variable", system-ui, sans-serif`

const TAU = Math.PI * 2
const reduced = motionOff

/** seconds left in which the objects may move although motion is off, because the
    visitor just played something on them (counted down by the stage) */
let playing = 0

/**
 * The objects' own clock. With motion off they stand still in a settled pose
 * (the first frame runs four seconds ahead) and only move while the visitor is
 * playing a feature.
 */
function useModelFrame(run: RenderCallback) {
  const settled = useRef(false)
  useFrame((state, delta) => {
    if (!reduced() || playing > 0) run(state, delta)
    else if (settled.current) run(state, 0)
    else for (let i = 0; i < 80; i += 1) run(state, 0.05)
    settled.current = true
  })
}

export interface ModelProps {
  hovering: MutableRefObject<boolean>
  pulse: () => number
  /** active focus-panel feature row (−1 = none) — the LocatorRing anchors to it */
  feature: () => number
}

/* ---------------------------------------------------------------- hotspots —
 * Panel feature rows ↔ object parts:
 *   • hovering a row draws a pulsing locator ring at that part (anchors below)
 *   • clicking a row fires `scrollStore.modelAction` — models run one slice
 *     of their demo choreography (named per-model actions)                     */
export type HotspotAnchors = Array<[number, number, number, number]> // x, y, z, ringR

const AFDUR: Record<string, number> = {
  score: 2.6,
  chips: 3.2,
  doc: 3.2,
  kanban: 2.8,
  pdf: 3.2,
  race: 3.4,
  sabotage: 3.6,
  daily: 3.2,
  hint: 3.4,
  coop: 3.4,
  sprint: 3.4,
  arrivals: 2.3,
  pin: 1.9,
  favourites: 1.9,
}

/** camera-facing AR locator ring that swims between hovered feature anchors */
function HotspotRing({
  anchors,
  feature,
  only,
  color = ACCENT,
  solid = false,
}: {
  anchors: HotspotAnchors
  feature: () => number
  /** restrict this ring to a subset of feature indices (split anchor spaces) */
  only?: number[]
  color?: string
  /** draw plain instead of glowing, for objects with light surfaces */
  solid?: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const ringMat = useRef<THREE.MeshBasicMaterial>(null)
  const dotMat = useRef<THREE.MeshBasicMaterial>(null)
  const t = useRef(0)
  const cur = useRef({ x: 0, y: 0, z: 0, r: Math.max(anchors[0]?.[3] ?? 0.6, 0.4) })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    t.current += dt
    const g = ref.current
    const ring = ringMat.current
    const dot = dotMat.current
    if (!g || !ring || !dot) return
    const h = Math.round(feature())
    const shown = h >= 0 && h < anchors.length && (!only || only.includes(h))
    if (!shown) {
      ring.opacity = damp(ring.opacity, 0, 6, dt)
      dot.opacity = damp(dot.opacity, 0, 6, dt)
      g.visible = ring.opacity > 0.012
      return
    }
    const a = anchors[h]
    const targetR = Math.max(a[3], 0.4)
    cur.current.x = damp(cur.current.x, a[0], 9, dt)
    cur.current.y = damp(cur.current.y, a[1], 9, dt)
    cur.current.z = damp(cur.current.z, a[2], 9, dt)
    cur.current.r = damp(cur.current.r, targetR, 9, dt)

    g.visible = true
    g.position.set(cur.current.x, cur.current.y, cur.current.z)
    const pulse = cur.current.r * (1 + (reduced() ? 0 : Math.sin(t.current * 3.4) * 0.045))
    g.scale.setScalar(pulse)
    /* billboard: the locator stays readable while the object is rotated */
    g.lookAt(state.camera.position)

    /* depthTest is off on both materials, so the locator reads as an
       overlay even when the anchor sits behind the model's front face. */
    ring.opacity = damp(ring.opacity, 0.88 + Math.sin(t.current * 2.2) * 0.08, 7, dt)
    dot.opacity = damp(dot.opacity, 0.95, 8, dt)
  })

  return (
    <group ref={ref} scale={0.001} visible={false}>
      <mesh renderOrder={30} frustumCulled={false}>
        <ringGeometry args={[0.9, 1, 64]} />
        <meshBasicMaterial
          ref={ringMat}
          color={color}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          toneMapped={false}
          depthWrite={false}
          depthTest={false}
          blending={solid ? THREE.NormalBlending : THREE.AdditiveBlending}
        />
      </mesh>
      {/* bright core makes the exact target point unambiguous */}
      <mesh renderOrder={31} frustumCulled={false}>
        <circleGeometry args={[0.085, 24]} />
        <meshBasicMaterial
          ref={dotMat}
          color={solid ? color : '#FFFFFF'}
          transparent
          opacity={0}
          toneMapped={false}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
    </group>
  )
}

/* action timelines shared by the models */
type ActT = Record<string, number>

/** soft radial glow sprite (shadow under the CV window, moonlight on the pod) */
const glowTex = (inner: string, outer: string) =>
  makeTex(512, 512, (g) => {
    const rad = g.createRadialGradient(256, 256, 30, 256, 256, 248)
    rad.addColorStop(0, inner)
    rad.addColorStop(1, outer)
    g.fillStyle = rad
    g.fillRect(0, 0, 512, 512)
  })

/* =============================================================== JobFlow AI
 * Drawn on job-flow.devhridoy.site's look: white cards on a pale page, indigo
 * accents, ink text. The window tells the site's own story: a job ad with its
 * key phrases marked, what the job asks for against the profile, and the
 * application moving from Tailored to Offer. "Alex Sample" and "Northwind
 * Mobility" are the made-up people the product's own site uses.
 *
 * Everything is laid out in the window texture's pixels (1024 × 1400); `jfX`
 * and `jfY` turn those into the window's local units, so the live parts (score,
 * status pills, moving card) always sit exactly on the painted ones.          */
const JF_W = 2.2
const JF_H = 3.05
const jfX = (px: number) => (px / 1024 - 0.5) * JF_W
const jfY = (py: number) => (0.5 - py / 1400) * JF_H
const jfS = (px: number) => (px / 1024) * JF_W

const JF_ROWS = [
  { need: 'accessible interfaces', status: 'Met' },
  { need: 'React and TypeScript', status: 'Met' },
  { need: 'leading other engineers', status: 'Related' },
  { need: 'GraphQL', status: 'Missing' },
] as const
const JF_STATUS = {
  Met: { bg: '#DDF3E8', ink: '#04684C', mark: '✓' },
  Related: { bg: '#FCEBCB', ink: '#8A4B08', mark: '⇄' },
  Missing: { bg: '#FDE0E5', ink: '#B3123A', mark: '✕' },
} as const
const JF_SCORE = 78

/* pixel positions shared by the painting and the live parts */
const JF_ROW_PX = (i: number) => 690 + i * 84
const JF_PILL_X = 868
const JF_GAUGE_PX: [number, number] = [884, 572]
const JF_COL_PX = (i: number) => 56 + i * 232 + 108
const JF_CARD_PX = 1178
const JF_BUTTON_PX: [number, number] = [232, 1318]

const JOBFLOW_ANCHORS: HotspotAnchors = [
  [jfX(JF_GAUGE_PX[0]), jfY(JF_GAUGE_PX[1]), 0.14, 0.4], // match score
  [jfX(JF_PILL_X), jfY(816), 0.14, 0.5], // met / related / missing
  [-1.72, -0.1, 0.5, 0.74], // the CV sheet
  [0, jfY(JF_CARD_PX), 0.14, 0.52], // the pipeline
  [jfX(JF_BUTTON_PX[0]), jfY(JF_BUTTON_PX[1]), 0.14, 0.42], // Download PDF
]

const jfRound = (
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
) => {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fillStyle = fill
  g.fill()
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = 3
    g.stroke()
  }
}

/** one line of text with some phrases sitting on an indigo highlight */
const jfMarked = (
  g: CanvasRenderingContext2D,
  parts: Array<[text: string, marked?: boolean]>,
  x: number,
  y: number,
  px: number,
) => {
  let cx = x
  for (const [text, marked] of parts) {
    g.font = JAK(px, marked ? 700 : 500)
    const w = g.measureText(text).width
    if (marked) jfRound(g, cx - 5, y - px * 0.72, w + 10, px * 1.36, 8, JF.mark)
    g.fillStyle = marked ? JF.ink : JF.body
    g.fillText(text, cx, y)
    cx += w
  }
}

/* the product's "JF" monogram, from its own icon */
const JF_LOGO =
  'M28 0h50v48h45v22H78v17a39 39 0 0 1-78 0v-8h22v8a17 17 0 0 0 34 0V22H28zM89 0h45v22H89z'

const suiteTexture = () =>
  makeTex(1024, 1400, (g) => {
    g.fillStyle = JF.page
    g.fillRect(0, 0, 1024, 1400)
    g.textBaseline = 'middle'

    /* header */
    jfRound(g, 56, 44, 84, 84, 19, JF.indigo)
    g.save()
    g.translate(56 + (21 / 176) * 84, 44 + (25 / 176) * 84)
    g.scale(84 / 176, 84 / 176)
    g.fillStyle = '#FFFFFF'
    g.fill(new Path2D(JF_LOGO))
    g.restore()
    g.fillStyle = JF.ink
    g.font = JAK(46, 700)
    g.fillText('JobFlow AI', 164, 88)

    /* the job ad */
    jfRound(g, 56, 168, 912, 292, 26, JF.card, JF.line)
    g.fillStyle = JF.ink
    g.font = JAK(42, 700)
    g.fillText('Frontend Engineer', 92, 222)
    g.fillStyle = JF.body
    g.font = JAK(29, 500)
    g.fillText('Northwind Mobility, Berlin', 92, 270)
    jfMarked(g, [['You care about '], ['accessible interfaces', true], [', are fluent']], 92, 328, 32)
    jfMarked(g, [['in '], ['React and TypeScript', true], [', and enjoy '], ['leading', true]], 92, 376, 32)
    jfMarked(g, [['other engineers', true], ['. '], ['GraphQL', true], [' is a plus.']], 92, 424, 32)

    /* what the job asks for */
    jfRound(g, 56, 488, 912, 512, 26, JF.card, JF.line)
    g.fillStyle = JF.ink
    g.font = JAK(38, 700)
    g.fillText('What the job asks for', 92, 550)
    g.fillStyle = JF.body
    g.font = JAK(29, 500)
    g.fillText('Compared with Alex’s profile', 92, 598)
    JF_ROWS.forEach((row, i) => {
      const y = JF_ROW_PX(i)
      g.fillStyle = JF.line
      g.fillRect(92, y - 43, 840, 2)
      g.fillStyle = JF.ink
      g.font = JAK(33, 600)
      g.fillText(row.need, 92, y)
    })

    /* application pipeline: one card walks through these */
    ;['Tailored', 'Applied', 'Interviewing', 'Offer'].forEach((label, i) => {
      const x = 56 + i * 232
      jfRound(g, x, 1028, 216, 218, 20, '#EEF1F7')
      g.fillStyle = JF.ink
      g.font = JAK(27, 700)
      g.fillText(label, x + 18, 1064)
      g.setLineDash([9, 9])
      jfRound(g, x + 12, 1108, 192, 124, 14, 'rgba(255,255,255,.35)', '#CDD4E1')
      g.setLineDash([])
    })

    /* download */
    jfRound(g, 56, 1272, 352, 92, 24, JF.indigo)
    g.fillStyle = '#FFFFFF'
    g.font = JAK(34, 700)
    g.textAlign = 'center'
    g.fillText('Download PDF', 232, 1319)
    g.textAlign = 'left'
    g.fillStyle = JF.body
    g.font = JAK(28, 500)
    g.fillText('CV and cover letter, A4', 440, 1319)
  })

const jfPillTexture = (status: keyof typeof JF_STATUS) =>
  makeTex(320, 112, (g) => {
    const s = JF_STATUS[status]
    g.clearRect(0, 0, 320, 112)
    jfRound(g, 4, 4, 312, 104, 28, s.bg)
    g.fillStyle = s.ink
    g.font = JAK(52, 700)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(`${s.mark} ${status}`, 160, 59)
  })

const jfCardTexture = () =>
  makeTex(400, 256, (g) => {
    g.clearRect(0, 0, 400, 256)
    jfRound(g, 6, 6, 388, 244, 28, JF.card, JF.indigo)
    g.textBaseline = 'middle'
    g.fillStyle = JF.ink
    g.font = JAK(50, 700)
    g.fillText('Frontend', 32, 70)
    g.fillText('Engineer', 32, 126)
    g.fillStyle = JF.body
    g.font = JAK(40, 500)
    g.fillText('Northwind', 32, 192)
  })

/** the CV the app writes: rewritten bullets, and one claim held up for checking */
const jfCvTexture = () =>
  makeTex(768, 1040, (g) => {
    g.fillStyle = JF.card
    g.fillRect(0, 0, 768, 1040)
    g.textBaseline = 'middle'
    g.fillStyle = JF.ink
    g.font = JAK(56, 700)
    g.fillText('Alex Sample', 60, 92)
    g.fillStyle = JF.body
    g.font = JAK(32, 500)
    g.fillText('Frontend Engineer', 60, 146)
    const heading = (text: string, y: number) => {
      g.fillStyle = JF.ink
      g.font = JAK(32, 700)
      g.fillText(text, 60, y)
      g.fillStyle = JF.line
      g.fillRect(60, y + 28, 648, 3)
    }
    heading('Work experience', 226)
    g.fillStyle = JF.ink
    g.font = JAK(28, 700)
    g.fillText('Acme Freight', 60, 294)
    g.fillStyle = JF.body
    g.font = JAK(26, 500)
    g.textAlign = 'right'
    g.fillText('2022 to present', 708, 294)
    g.textAlign = 'left'
    const dot = (y: number) => {
      g.fillStyle = JF.body
      g.beginPath()
      g.arc(68, y, 5, 0, TAU)
      g.fill()
    }
    dot(348)
    jfMarked(g, [['Built an '], ['accessible', true], [' booking '], ['interface', true]], 92, 348, 28)
    jfMarked(g, [['with full keyboard support']], 92, 392, 28)
    dot(446)
    jfMarked(g, [['Moved a jQuery codebase to']], 92, 446, 28)
    jfMarked(g, [['React and TypeScript', true]], 92, 490, 28)
    dot(544)
    jfRound(g, 87, 524, 62, 40, 8, JF_STATUS.Related.bg)
    jfMarked(g, [['Led the onboarding of two new ']], 92, 544, 28)
    jfMarked(g, [['engineers', true]], 92, 588, 28)
    jfRound(g, 60, 632, 648, 132, 20, JF_STATUS.Related.bg)
    g.fillStyle = JF_STATUS.Related.ink
    g.font = JAK(27, 600)
    g.fillText('“Led” goes further than your profile,', 86, 678)
    g.fillText('which says “helped”. Keep it?', 86, 718)
    heading('Skills', 836)
    jfMarked(g, [['React and TypeScript', true], [', testing,']], 65, 902, 28)
    jfMarked(g, [['accessibility', true], [', design systems']], 65, 948, 28)
  })

const JOBFLOW_DEMO = 5.4
/** seconds between one status pill landing and the next */
const JF_PILL_STEP = 0.5

function JobFlowModel({ hovering, pulse, feature }: ModelProps) {
  const panel = useRef<THREE.Group>(null)
  const scan = useRef<THREE.Mesh>(null)
  const rowHi = useRef<THREE.Mesh>(null)
  const pills = useRef<THREE.Group>(null)
  const gauge = useRef<THREE.Group>(null)
  const card = useRef<THREE.Mesh>(null)
  const button = useRef<THREE.Mesh>(null)
  const cv = useRef<THREE.Group>(null)
  const cvScan = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  const demo = useRef(0)
  const score = useRef(JF_SCORE)
  const drawnScore = useRef(-1)
  const lastPulse = useRef(pulse())
  /* per-feature action timers (panel row clicks → one part of the story) */
  const act: ActT = useRef<ActT>({ score: 0, chips: 0, doc: 0, kanban: 0, pdf: 0 }).current
  const lastAct = useRef(scrollStore.modelAction.n)

  const tex = useMemo(
    () => ({
      suite: suiteTexture(),
      cv: jfCvTexture(),
      card: jfCardTexture(),
      pills: JF_ROWS.map((row) => jfPillTexture(row.status)),
      shadow: glowTex('rgba(30,27,75,.4)', 'rgba(30,27,75,0)'),
      score: makeTex(256, 256, () => undefined),
    }),
    [],
  )
  useEffect(
    () => () => {
      ;[tex.suite, tex.cv, tex.card, tex.shadow, tex.score, ...tex.pills].forEach((x) => x.dispose())
    },
    [tex],
  )

  /** repaint the score ring; only runs while the number is changing */
  const drawScore = (value: number) => {
    const canvas = tex.score.image as HTMLCanvasElement
    const g = canvas.getContext('2d')!
    g.clearRect(0, 0, 256, 256)
    g.lineCap = 'round'
    g.lineWidth = 24
    g.strokeStyle = '#E3E8F0'
    g.beginPath()
    g.arc(128, 128, 104, 0, TAU)
    g.stroke()
    g.strokeStyle = '#047857'
    g.beginPath()
    g.arc(128, 128, 104, -Math.PI / 2, -Math.PI / 2 + (TAU * Math.max(value, 1)) / 100)
    g.stroke()
    g.fillStyle = JF.ink
    g.font = JAK(92, 700)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(value), 128, 136)
    tex.score.needsUpdate = true
  }

  useModelFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    t.current += dt
    const n = pulse()
    if (n !== lastPulse.current) {
      lastPulse.current = n
      demo.current = JOBFLOW_DEMO
      score.current = 0
    }
    if (demo.current > 0) demo.current -= dt

    const fired = scrollStore.modelAction
    if (fired.n !== lastAct.current) {
      lastAct.current = fired.n
      if (fired.name && fired.name in act) {
        act[fired.name] = AFDUR[fired.name] ?? 2.5
        if (fired.name === 'score') score.current = 0
      }
    }
    for (const k in act) if (act[k] > 0) act[k] -= dt

    /* ══════════════════════════════════════════════════════════════════
       one application, end to end:
       0.0–1.0s  the CV sheet slides out and is checked line by line
       1.0–3.0s  each requirement is compared: met, related or missing
       2.6–4.0s  the match score counts up
       3.4–5.4s  the application moves from Tailored to Offer
       ══════════════════════════════════════════════════════════════════ */
    const running = demo.current > 0
    const loopT = running ? JOBFLOW_DEMO - demo.current : 0
    const cvOut = running || act.doc > 0 || act.pdf > 0 || feature() === 2

    /* the CV rests half-hidden behind the window and slides out when needed */
    if (cv.current) {
      const c = cv.current
      c.position.x = damp(c.position.x, cvOut ? -1.72 : -0.98, 4.2, dt)
      c.position.y = damp(c.position.y, cvOut ? -0.1 : -0.3, 4.2, dt)
      c.position.z = damp(c.position.z, cvOut ? 0.36 : -0.16, cvOut ? 3 : 6, dt)
      c.rotation.y = damp(c.rotation.y, cvOut ? 0.4 : 0.06, 4.2, dt)
      c.rotation.z = damp(c.rotation.z, cvOut ? -0.02 : 0.07, 4.2, dt)
    }
    if (cvScan.current) {
      const cyc = (t.current * (act.pdf > 0 ? 1.4 : 0.8)) % 1
      cvScan.current.position.y = 0.66 - cyc * 1.32
      const cm = cvScan.current.material as THREE.MeshBasicMaterial
      cm.opacity = damp(cm.opacity, cvOut ? 0.16 : 0, 5, dt)
    }

    /* requirement rows: a soft band walks down while each verdict lands */
    const pillT = act.chips > 0 ? AFDUR.chips - act.chips : running ? loopT - 1 : Infinity
    const settled = Math.floor(pillT / JF_PILL_STEP)
    if (pills.current)
      pills.current.children.forEach((c, i) => {
        const s = damp(c.scale.x, i <= settled ? 1 : 0.001, 11, dt)
        c.scale.setScalar(Math.max(s, 0.001))
      })
    if (rowHi.current) {
      const active = settled >= 0 && settled < JF_ROWS.length
      const m = rowHi.current.material as THREE.MeshBasicMaterial
      m.opacity = damp(m.opacity, active ? 0.13 : 0, 7, dt)
      if (active)
        rowHi.current.position.y = damp(rowHi.current.position.y, jfY(JF_ROW_PX(settled)), 12, dt)
    }

    /* match score */
    const counting = !running || loopT > 2.6
    if (counting) score.current = damp(score.current, JF_SCORE, 2.6, dt)
    const shownScore = Math.round(score.current)
    if (shownScore !== drawnScore.current) {
      drawnScore.current = shownScore
      drawScore(shownScore)
    }
    if (gauge.current) {
      const pop = act.score > 0 || (running && loopT > 2.6 && loopT < 4) ? 1.12 : 1
      gauge.current.scale.setScalar(damp(gauge.current.scale.x, pop, 7, dt))
    }

    /* the application card walks the four stages, then goes back to the start */
    if (card.current) {
      const u =
        act.kanban > 0
          ? (AFDUR.kanban - act.kanban) / (AFDUR.kanban - 0.5)
          : running
            ? (loopT - 3.4) / 1.6
            : 0
      const col = Math.min(3, Math.max(0, Math.floor(u * 4)))
      const c = card.current
      c.position.x = damp(c.position.x, jfX(JF_COL_PX(col)), 10, dt)
      const travel = Math.abs(jfX(JF_COL_PX(col)) - c.position.x)
      c.position.z = 0.056 + Math.min(travel, 0.3) * 0.5
      c.rotation.z = damp(c.rotation.z, travel > 0.05 ? -0.07 : 0, 9, dt)
    }

    /* Download PDF: a press, then the sheet comes out */
    if (button.current) {
      const m = button.current.material as THREE.MeshBasicMaterial
      m.opacity = damp(m.opacity, act.pdf > 2.6 ? 0.45 : 0, 10, dt)
    }

    /* window parallax + float */
    const p = scrollStore.pointerLerped
    const amp = useUI.getState().workFocusOpen ? 0.3 : 0.12
    const hov = hovering.current ? 1.35 : 1
    if (panel.current) {
      panel.current.rotation.y = damp(panel.current.rotation.y, reduced() ? 0 : p.x * amp * hov, 3.2, dt)
      panel.current.rotation.x = damp(panel.current.rotation.x, reduced() ? 0 : -p.y * amp * 0.55 * hov, 3.2, dt)
      panel.current.position.y = reduced() ? 0 : Math.sin(t.current * 0.8) * 0.05
    }

    /* reading the job ad: a band passes over the advert while the app works */
    if (scan.current) {
      const cyc = (t.current * 0.55) % 1
      scan.current.position.y = jfY(180 + cyc * 268)
      const sm = scan.current.material as THREE.MeshBasicMaterial
      sm.opacity = damp(sm.opacity, running || hovering.current ? 0.12 : 0, 5, dt)
    }
  })

  return (
    <group>
      {/* soft shadow: lifts the white window off a light page */}
      <mesh position={[0, -0.22, -0.3]}>
        <planeGeometry args={[3.3, 4.2]} />
        <meshBasicMaterial map={tex.shadow} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* the CV sheet */}
      <group ref={cv} position={[-0.98, -0.3, -0.16]} rotation={[0, 0.06, 0.07]}>
        <RoundedBox args={[1.12, 1.5, 0.024]} radius={0.012} smoothness={3}>
          <meshBasicMaterial color="#D9DEE8" toneMapped={false} />
        </RoundedBox>
        <mesh position={[0, 0, 0.016]}>
          <planeGeometry args={[1.1, 1.48]} />
          <meshBasicMaterial map={tex.cv} color={JF_SHADE} toneMapped={false} />
        </mesh>
        <mesh ref={cvScan} position={[0, 0.66, 0.021]}>
          <planeGeometry args={[1.1, 0.14]} />
          <meshBasicMaterial color={JF.indigo} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      <group ref={panel}>
        <RoundedBox args={[JF_W + 0.05, JF_H + 0.05, 0.08]} radius={0.04} smoothness={4}>
          <meshBasicMaterial color="#C9CFEA" toneMapped={false} />
        </RoundedBox>
        <mesh position={[0, 0, 0.043]}>
          <planeGeometry args={[JF_W, JF_H]} />
          <meshBasicMaterial map={tex.suite} color={JF_SHADE} toneMapped={false} />
        </mesh>
        <mesh ref={scan} position={[0, jfY(180), 0.048]}>
          <planeGeometry args={[jfS(906), 0.14]} />
          <meshBasicMaterial color={JF.indigo} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh ref={rowHi} position={[0, jfY(JF_ROW_PX(0)), 0.049]}>
          <planeGeometry args={[jfS(906), jfS(80)]} />
          <meshBasicMaterial color={JF.indigo} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>

        {/* verdict per requirement */}
        <group ref={pills}>
          {JF_ROWS.map((row, i) => (
            <mesh key={row.need} position={[jfX(JF_PILL_X), jfY(JF_ROW_PX(i)), 0.053]}>
              <planeGeometry args={[jfS(166), jfS(58)]} />
              <meshBasicMaterial map={tex.pills[i]} color={JF_SHADE} transparent toneMapped={false} depthWrite={false} />
            </mesh>
          ))}
        </group>

        {/* match score */}
        <group ref={gauge} position={[jfX(JF_GAUGE_PX[0]), jfY(JF_GAUGE_PX[1]), 0.054]}>
          <mesh>
            <planeGeometry args={[jfS(124), jfS(124)]} />
            <meshBasicMaterial map={tex.score} color={JF_SHADE} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        </group>

        {/* the application itself, moving through the pipeline */}
        <mesh ref={card} position={[jfX(JF_COL_PX(0)), jfY(JF_CARD_PX - 8), 0.056]}>
          <planeGeometry args={[jfS(196), jfS(125)]} />
          <meshBasicMaterial map={tex.card} color={JF_SHADE} transparent toneMapped={false} depthWrite={false} />
        </mesh>

        <mesh ref={button} position={[jfX(JF_BUTTON_PX[0]), jfY(JF_BUTTON_PX[1]), 0.05]}>
          <planeGeometry args={[jfS(352), jfS(92)]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>

        {/* these rings tilt with the window, so they cannot drift off their part */}
        <HotspotRing color={JF.indigo} solid anchors={JOBFLOW_ANCHORS} only={[0, 1, 3, 4]} feature={feature} />
      </group>

      {/* the CV sheet has its own space */}
      <HotspotRing color={JF.indigo} solid anchors={JOBFLOW_ANCHORS} only={[2]} feature={feature} />
    </group>
  )
}

/* ================================================================== Co-doku
 * Rebuilt on co-doku.devhridoy.site's live "Nordic dark" look: navy panels,
 * indigo (#818CF8) for you and amber (#FBBF24) for the opponent — the two
 * halves of the split-bolt logo — rounded numerals, the game's top strip
 * (difficulty · timer · hearts · Quit), the side tool panel (Undo · Redo ·
 * Notes · Erase · Hint + the 3×3 keypad with digits-left) and the amber
 * Daily Challenge card with its 7-day streak row.
 *   • centre — your board: indigo digits, teaching-hint overlay, co-op beacon
 *   • top    — brand bar + live race bars (≥90% opponent aura alert)
 *   • left   — the rival's board: amber digits, ink splats, scrambled keypad,
 *              and the voice / spectator pill beneath it
 *   • right  — the side tool panel, and the mana reactor beneath it
 *   • bottom — the Daily Challenge streak card                               */
const CD = {
  bg: '#0B1120',
  panel: '#0F172A',
  border: '#1E293B',
  grid: '#334155',
  box: '#475569',
  accent: '#818CF8',
  accentHi: '#A5B4FC',
  opp: '#FBBF24',
  ok: '#34D399',
  danger: '#FB7185',
  info: '#22D3EE',
  muted: '#94A3B8',
  user: '#C7D2FE',
  sel: '#2F3864',
  hi: '#232A5A',
  text: '#F8FAFC',
}
/* the live app sets Outfit; Plus Jakarta Sans (bundled here) is the closest
   rounded geometric fallback */
const OUT = (px: number, w = 600) =>
  `${w} ${px}px "Outfit", "Plus Jakarta Sans Variable", "Plus Jakarta Sans Variable", system-ui, sans-serif`

/* the live board: a valid 30-given puzzle in the real board's style */
const PUZZLE_ROWS = [
  '190800670',
  '807000053',
  '605710800',
  '000003496',
  '003000000',
  '000000007',
  '300980500',
  '010500008',
  '500070040',
]

const EMPTY_CELLS: Array<[number, number]> = []
for (let r = 0; r < 9; r += 1)
  for (let c = 0; c < 9; c += 1) if (PUZZLE_ROWS[r][c] === '0') EMPTY_CELLS.push([r, c])

/* backtracking solver — every digit the board shows comes from the solution,
   so the puzzle stays valid while you, your partner and the rival fill it */
const solvePuzzle = (): Record<string, number> => {
  const grid = PUZZLE_ROWS.map((r) => r.split('').map(Number))
  const ok = (r: number, c: number, v: number) => {
    for (let i = 0; i < 9; i += 1) if (grid[r][i] === v || grid[i][c] === v) return false
    const br = Math.floor(r / 3) * 3
    const bc = Math.floor(c / 3) * 3
    for (let i = 0; i < 3; i += 1)
      for (let j = 0; j < 3; j += 1) if (grid[br + i][bc + j] === v) return false
    return true
  }
  const run = (): boolean => {
    for (let r = 0; r < 9; r += 1)
      for (let c = 0; c < 9; c += 1) {
        if (grid[r][c] !== 0) continue
        for (let v = 1; v <= 9; v += 1) {
          if (!ok(r, c, v)) continue
          grid[r][c] = v
          if (run()) return true
          grid[r][c] = 0
        }
        return false
      }
    return true
  }
  const out: Record<string, number> = {}
  if (run())
    for (let r = 0; r < 9; r += 1)
      for (let c = 0; c < 9; c += 1) if (PUZZLE_ROWS[r][c] === '0') out[`${r},${c}`] = grid[r][c]
  return out
}
const SUDOKU_SOLUTION = solvePuzzle()
const solvedAt = (r: number, c: number, fallback: number) => SUDOKU_SOLUTION[`${r},${c}`] ?? fallback

/* a mid-game board: a handful of your digits already placed */
const SUDOKU_PLAYER_INIT: Record<string, number> = Object.fromEntries(
  EMPTY_CELLS.filter((_, i) => i % 5 === 1)
    .slice(0, 12)
    .map(([r, c]) => [`${r},${c}`, solvedAt(r, c, 1)]),
)

/* rival digits land in a deterministic-but-scattered order */
const rivalDigits = (n: number) => {
  const o: Record<string, number> = {}
  for (let i = 0; i < n && i < EMPTY_CELLS.length; i += 1) {
    const [r, c] = EMPTY_CELLS[(i * 5 + 3) % EMPTY_CELLS.length]
    o[`${r},${c}`] = solvedAt(r, c, ((i * 7 + 2) % 9) + 1)
  }
  return o
}

type Cell = [number, number, number]
const cellKey = (c: Cell | [number, number]) => `${c[0]},${c[1]}`

const CD_EMPTY = EMPTY_CELLS.length
const SUDOKU_FACE = 2.24
const RIVAL_FACE = 1.26
/* painted inset of the grid inside each board canvas (fraction of width) */
const BOARD_PAD = 0.03
const SUDOKU_GRID = SUDOKU_FACE * (1 - BOARD_PAD * 2)
const SUDOKU_CELL = SUDOKU_GRID / 9
const RIVAL_CELL = (RIVAL_FACE * (1 - BOARD_PAD * 2)) / 9
const cellXY = (r: number, c: number, cell = SUDOKU_CELL): [number, number] => [
  (c - 4) * cell,
  (4 - r) * cell,
]

/* every cell left to solve, in order, with its digit from the solution */
const SUDOKU_QUEUE: Cell[] = EMPTY_CELLS.filter(
  ([r, c]) => !(`${r},${c}` in SUDOKU_PLAYER_INIT),
).map(([r, c], i) => [r, c, solvedAt(r, c, (i % 9) + 1)])

/* the teaching hints walk up the technique ladder, one per hint */
const HINT_TECHNIQUES = ['NAKED SINGLE', 'HIDDEN SINGLE', 'POINTING PAIR', 'X-WING', 'SWORDFISH']

/* paints the real board: navy cells, row / column / box highlight around the
   selected cell, slate rules with bolder 3×3 boxes, white givens and your
   indigo digits (amber on the rival's board, cyan for a co-op partner) */
function paintCodoku(
  g: CanvasRenderingContext2D,
  digits: Record<string, number>,
  opts: { rival?: boolean; selected?: [number, number] | null; partner?: Set<string> } = {},
) {
  const W = g.canvas.width
  const rival = !!opts.rival
  g.clearRect(0, 0, W, W)
  g.fillStyle = CD.panel
  g.beginPath()
  g.roundRect(0, 0, W, W, W * 0.035)
  g.fill()

  const pad = W * BOARD_PAD
  const size = W - pad * 2
  const cell = size / 9

  if (opts.selected) {
    const [sr, sc] = opts.selected
    const sbr = Math.floor(sr / 3)
    const sbc = Math.floor(sc / 3)
    for (let r = 0; r < 9; r += 1)
      for (let c = 0; c < 9; c += 1) {
        const self = r === sr && c === sc
        const peer = r === sr || c === sc || (Math.floor(r / 3) === sbr && Math.floor(c / 3) === sbc)
        if (!self && !peer) continue
        g.fillStyle = self
          ? rival
            ? 'rgba(251,191,36,.24)'
            : CD.sel
          : rival
            ? 'rgba(251,191,36,.07)'
            : CD.hi
        g.fillRect(pad + c * cell, pad + r * cell, cell, cell)
      }
  }

  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = OUT(Math.round(cell * 0.56), 500)
  for (let r = 0; r < 9; r += 1)
    for (let c = 0; c < 9; c += 1) {
      const given = PUZZLE_ROWS[r][c]
      const k = `${r},${c}`
      const v = given !== '0' ? Number(given) : digits[k]
      if (!v) continue
      g.fillStyle =
        given !== '0'
          ? rival
            ? 'rgba(248,250,252,.82)'
            : CD.text
          : rival
            ? CD.opp
            : opts.partner?.has(k)
              ? CD.info
              : CD.user
      g.fillText(String(v), pad + c * cell + cell / 2, pad + r * cell + cell / 2 + cell * 0.03)
    }

  /* thin cell rules first, then the bolder 3×3 box rules over them */
  for (const bold of [false, true])
    for (let i = 1; i < 9; i += 1) {
      if ((i % 3 === 0) !== bold) continue
      g.strokeStyle = bold ? CD.box : CD.border
      g.lineWidth = bold ? W * 0.0045 : Math.max(1.5, W * 0.0022)
      const p = pad + i * cell
      g.beginPath()
      g.moveTo(p, pad)
      g.lineTo(p, W - pad)
      g.moveTo(pad, p)
      g.lineTo(W - pad, p)
      g.stroke()
    }
  g.strokeStyle = CD.grid
  g.lineWidth = W * 0.006
  g.beginPath()
  g.roundRect(pad, pad, size, size, W * 0.018)
  g.stroke()
}

/* the split-bolt logo, traced from the live SVG: an indigo and an amber half
   cut apart by a lightning bolt over a faint 3×3 grid */
function drawCodokuLogo(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const off = document.createElement('canvas')
  off.width = 176
  off.height = 176
  const o = off.getContext('2d')
  if (!o) return
  o.scale(2, 2)
  o.translate(-4, -4)
  o.beginPath()
  o.roundRect(4, 4, 88, 88, 22)
  o.clip()
  const poly = (pts: number[], fill: string) => {
    o.fillStyle = fill
    o.beginPath()
    o.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) o.lineTo(pts[i], pts[i + 1])
    o.closePath()
    o.fill()
  }
  poly([-2, -6, 70, -6, 40, 56, 60, 43, 26, 102, -2, 102], CD.accent)
  poly([98, -6, 70, -6, 40, 56, 60, 43, 26, 102, 98, 102], CD.opp)
  o.globalCompositeOperation = 'destination-out'
  o.strokeStyle = 'rgba(0,0,0,.3)'
  o.lineWidth = 3
  o.beginPath()
  for (const p of [34.5, 61.5]) {
    o.moveTo(p, 4)
    o.lineTo(p, 92)
    o.moveTo(4, p)
    o.lineTo(92, p)
  }
  o.stroke()
  o.strokeStyle = '#000'
  o.lineWidth = 8.5
  o.miterLimit = 12
  o.beginPath()
  o.moveTo(70, -6)
  o.lineTo(40, 56)
  o.lineTo(60, 43)
  o.lineTo(26, 102)
  o.stroke()
  g.drawImage(off, x, y, s, s)
}

/* header — logo tile, Co-doku wordmark, ranked ELO pill */
const codokuBrandTex = () =>
  makeTex(1024, 128, (g) => {
    g.clearRect(0, 0, 1024, 128)
    g.fillStyle = 'rgba(15,23,42,.94)'
    g.beginPath()
    g.roundRect(2, 2, 1020, 124, 30)
    g.fill()
    g.strokeStyle = CD.border
    g.lineWidth = 3
    g.stroke()

    drawCodokuLogo(g, 20, 16, 96)
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = CD.text
    g.font = OUT(50, 700)
    g.fillText('Co-doku', 136, 52)
    g.fillStyle = CD.accent
    g.font = OUT(19, 700)
    g.fillText('M U L T I P L A Y E R   S U D O K U', 138, 92)

    /* ranked pill: live dot, ELO, tier */
    g.fillStyle = 'rgba(129,140,248,.12)'
    g.beginPath()
    g.roundRect(660, 22, 342, 84, 24)
    g.fill()
    g.strokeStyle = 'rgba(129,140,248,.5)'
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = CD.ok
    g.beginPath()
    g.arc(694, 64, 9, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = CD.text
    g.font = OUT(32, 700)
    g.fillText('1450 ELO', 718, 52)
    g.fillStyle = CD.muted
    g.font = OUT(17, 600)
    g.fillText('DIAMOND IV · RANKED', 719, 84)
  })

/* race bars: you vs rival on the same puzzle */
const RACE_TRACK_L = (110 / 1024 - 0.5) * 2.24
const RACE_TRACK_W = ((1008 - 110) / 1024) * 2.24
const RACE_YOU_Y = (0.5 - 19 / 64) * 0.14
const RACE_RIVAL_Y = (0.5 - 45 / 64) * 0.14
const codokuRaceTex = () =>
  makeTex(1024, 64, (g) => {
    g.clearRect(0, 0, 1024, 64)
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.font = OUT(17, 800)
    g.fillStyle = CD.accent
    g.fillText('YOU', 18, 20)
    g.fillStyle = CD.opp
    g.fillText('RIVAL', 18, 46)
    g.fillStyle = 'rgba(148,163,184,.16)'
    for (const y of [14, 40]) {
      g.beginPath()
      g.roundRect(110, y, 898, 10, 5)
      g.fill()
    }
    /* the 90% aura-alert mark */
    g.fillStyle = 'rgba(251,191,36,.55)'
    g.fillRect(110 + 898 * 0.9 - 1, 8, 3, 48)
  })

/* the in-game top strip: difficulty · timer · hearts · mode · Quit */
const heartPath = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.beginPath()
  g.moveTo(x, y + s * 0.35)
  g.bezierCurveTo(x - s * 0.6, y - s * 0.1, x - s * 0.35, y - s * 0.62, x, y - s * 0.28)
  g.bezierCurveTo(x + s * 0.35, y - s * 0.62, x + s * 0.6, y - s * 0.1, x, y + s * 0.35)
  g.closePath()
}
const codokuStripTex = () =>
  makeTex(1024, 80, (g) => {
    g.clearRect(0, 0, 1024, 80)
    g.textBaseline = 'middle'
    g.textAlign = 'center'

    g.fillStyle = 'rgba(129,140,248,.16)'
    g.beginPath()
    g.roundRect(4, 14, 104, 52, 14)
    g.fill()
    g.fillStyle = CD.accentHi
    g.font = OUT(22, 700)
    g.fillText('EASY', 56, 41)

    g.fillStyle = 'rgba(148,163,184,.1)'
    g.beginPath()
    g.roundRect(120, 14, 150, 52, 14)
    g.fill()
    g.strokeStyle = CD.muted
    g.lineWidth = 3
    g.beginPath()
    g.arc(148, 40, 11, 0, Math.PI * 2)
    g.moveTo(148, 40)
    g.lineTo(148, 33)
    g.moveTo(148, 40)
    g.lineTo(153, 43)
    g.stroke()
    g.fillStyle = CD.text
    g.font = OUT(24, 600)
    g.textAlign = 'left'
    g.fillText('01:42', 168, 41)

    for (let i = 0; i < 3; i += 1) {
      g.fillStyle = i < 2 ? CD.danger : 'rgba(251,113,133,.25)'
      heartPath(g, 306 + i * 34, 42, 26)
      g.fill()
    }

    g.textAlign = 'center'
    g.fillStyle = CD.muted
    g.font = OUT(18, 700)
    g.fillText('SPEED RACE · SAME PUZZLE', 630, 41)

    g.fillStyle = 'rgba(251,113,133,.1)'
    g.beginPath()
    g.roundRect(888, 14, 132, 52, 14)
    g.fill()
    g.strokeStyle = 'rgba(251,113,133,.55)'
    g.lineWidth = 2.5
    g.stroke()
    g.fillStyle = CD.danger
    g.font = OUT(22, 700)
    g.fillText('Quit', 954, 41)
  })

/* side tool panel — tools row + the 3×3 keypad with digits left */
const PANEL_W = 1.06
const PANEL_H = 1.49
const panelUV = (x: number, y: number): [number, number] => [
  (x / 512 - 0.5) * PANEL_W,
  (0.5 - y / 720) * PANEL_H,
]
const PANEL_KEY_W = (464 - 16) / 3
const panelKey = (i: number) => {
  const col = i % 3
  const row = Math.floor(i / 3)
  return { x: 24 + col * (PANEL_KEY_W + 8), y: 196 + row * 170, w: PANEL_KEY_W, h: 158 }
}
const PANEL_TOOL_W = (464 - 4 * 8) / 5
const PANEL_HINT = panelUV(24 + 4 * (PANEL_TOOL_W + 8) + PANEL_TOOL_W / 2, 119)
const codokuPanelTex = () =>
  makeTex(512, 720, (g) => {
    g.fillStyle = CD.panel
    g.fillRect(0, 0, 512, 720)
    g.strokeStyle = CD.border
    g.lineWidth = 4
    g.beginPath()
    g.roundRect(3, 3, 506, 714, 30)
    g.stroke()

    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = CD.muted
    g.font = OUT(20, 600)
    g.fillText('Speed race · 2 players', 26, 42)
    g.fillStyle = CD.ok
    g.beginPath()
    g.arc(478, 42, 7, 0, Math.PI * 2)
    g.fill()

    /* tools: Undo · Redo · Notes · Erase · Hint(2) */
    const tools = ['Undo', 'Redo', 'Notes', 'Erase', 'Hint']
    tools.forEach((label, i) => {
      const x = 24 + i * (PANEL_TOOL_W + 8)
      const cx = x + PANEL_TOOL_W / 2
      const dim = i < 2
      const hint = i === 4
      g.fillStyle = hint ? 'rgba(251,191,36,.08)' : 'rgba(148,163,184,.06)'
      g.beginPath()
      g.roundRect(x, 74, PANEL_TOOL_W, 90, 16)
      g.fill()
      const ink = dim ? 'rgba(148,163,184,.45)' : hint ? CD.opp : CD.text
      g.strokeStyle = ink
      g.lineWidth = 3.5
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.beginPath()
      if (i === 0 || i === 1) {
        const d = i === 0 ? -1 : 1
        g.arc(cx, 108, 11, d < 0 ? Math.PI * 1.1 : -Math.PI * 0.1, d < 0 ? Math.PI * 2.1 : Math.PI * 0.9, d > 0)
        g.moveTo(cx + d * 11, 98)
        g.lineTo(cx + d * 12, 108)
        g.lineTo(cx + d * 3, 106)
      } else if (i === 2) {
        g.moveTo(cx - 10, 120)
        g.lineTo(cx - 8, 112)
        g.lineTo(cx + 6, 98)
        g.lineTo(cx + 11, 103)
        g.lineTo(cx - 3, 117)
        g.closePath()
      } else if (i === 3) {
        g.moveTo(cx - 12, 100)
        g.lineTo(cx + 12, 100)
        g.moveTo(cx - 4, 96)
        g.lineTo(cx + 4, 96)
        g.rect(cx - 8, 100, 16, 20)
      } else {
        g.arc(cx, 104, 10, Math.PI * 0.8, Math.PI * 2.2)
        g.moveTo(cx - 5, 116)
        g.lineTo(cx + 5, 116)
        g.moveTo(cx - 4, 121)
        g.lineTo(cx + 4, 121)
      }
      g.stroke()
      if (hint) {
        g.fillStyle = CD.opp
        g.beginPath()
        g.arc(x + PANEL_TOOL_W - 14, 86, 11, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = CD.bg
        g.font = OUT(15, 800)
        g.textAlign = 'center'
        g.fillText('2', x + PANEL_TOOL_W - 14, 87)
      }
      g.fillStyle = ink
      g.font = OUT(17, 700)
      g.textAlign = 'center'
      g.fillText(label, cx, 146)
    })

    /* keypad */
    const left = [4, 5, 3, 6, 3, 4, 4, 3, 3]
    for (let i = 0; i < 9; i += 1) {
      const k = panelKey(i)
      g.fillStyle = 'rgba(30,41,59,.55)'
      g.beginPath()
      g.roundRect(k.x, k.y, k.w, k.h, 22)
      g.fill()
      g.strokeStyle = CD.border
      g.lineWidth = 3
      g.stroke()
      g.fillStyle = CD.text
      g.font = OUT(60, 600)
      g.textAlign = 'center'
      g.fillText(String(i + 1), k.x + k.w / 2, k.y + 66)
      g.fillStyle = CD.muted
      g.font = OUT(19, 500)
      g.fillText(`${left[i]} left`, k.x + k.w / 2, k.y + 122)
    }
  })

/* the rival's keypad — repainted in scrambled order by Keypad Scramble */
function paintRivalPad(g: CanvasRenderingContext2D, order: number[], scrambled: boolean) {
  g.clearRect(0, 0, 512, 64)
  const gap = 6
  const w = (512 - gap * 8) / 9
  order.forEach((d, i) => {
    const x = i * (w + gap)
    g.fillStyle = CD.panel
    g.beginPath()
    g.roundRect(x, 4, w, 56, 10)
    g.fill()
    g.strokeStyle = scrambled ? 'rgba(251,113,133,.7)' : 'rgba(251,191,36,.3)'
    g.lineWidth = 2.5
    g.stroke()
    g.fillStyle = scrambled ? CD.danger : CD.text
    g.font = OUT(30, 600)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(d), x + w / 2, 33)
  })
}

const codokuRivalTagTex = () =>
  makeTex(512, 72, (g) => {
    g.clearRect(0, 0, 512, 72)
    g.textBaseline = 'middle'
    g.fillStyle = CD.opp
    g.beginPath()
    g.arc(18, 36, 8, 0, Math.PI * 2)
    g.fill()
    g.textAlign = 'left'
    g.font = OUT(28, 700)
    g.fillText('Rival_2048', 36, 37)
    g.fillStyle = CD.muted
    g.font = OUT(18, 600)
    g.textAlign = 'right'
    g.fillText('1462 · DIAMOND IV', 504, 38)
  })

/* Daily Challenge card: title + the 7-day streak row */
const DAILY_W = 2.24
const DAILY_H = 0.34
const dailyUV = (x: number, y: number): [number, number] => [
  (x / 1024 - 0.5) * DAILY_W,
  (0.5 - y / 156) * DAILY_H,
]
const DAY_X = (i: number) => 640 + i * 58
const DAY_Y = 102
const codokuDailyTex = () =>
  makeTex(1024, 156, (g) => {
    g.clearRect(0, 0, 1024, 156)
    g.fillStyle = CD.panel
    g.beginPath()
    g.roundRect(2, 2, 1020, 152, 26)
    g.fill()
    g.fillStyle = 'rgba(251,191,36,.07)'
    g.fill()
    g.strokeStyle = 'rgba(251,191,36,.5)'
    g.lineWidth = 3
    g.stroke()

    /* calendar glyph + TODAY */
    g.strokeStyle = CD.opp
    g.lineWidth = 3
    g.beginPath()
    g.roundRect(34, 22, 24, 22, 4)
    g.moveTo(34, 30)
    g.lineTo(58, 30)
    g.moveTo(40, 18)
    g.lineTo(40, 24)
    g.moveTo(52, 18)
    g.lineTo(52, 24)
    g.stroke()
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = CD.opp
    g.font = OUT(19, 700)
    g.fillText('Today', 70, 34)
    g.fillStyle = CD.text
    g.font = OUT(38, 700)
    g.fillText('Daily challenge', 34, 82)
    g.fillStyle = CD.muted
    g.font = OUT(19, 500)
    g.fillText('One puzzle, the same for everyone', 34, 124)

    const letters = ['S', 'S', 'M', 'T', 'W', 'T', 'F']
    const dates = ['28', '29', '30', '1', '2', '3', '4']
    letters.forEach((l, i) => {
      const x = DAY_X(i)
      const today = i === 6
      g.textAlign = 'center'
      g.fillStyle = today ? CD.opp : CD.muted
      g.font = OUT(17, 700)
      g.fillText(l, x, 46)
      g.strokeStyle = today ? CD.opp : 'rgba(148,163,184,.45)'
      g.lineWidth = today ? 3.5 : 2.5
      g.beginPath()
      g.arc(x, DAY_Y, 22, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = today ? CD.opp : CD.muted
      g.font = OUT(17, 600)
      g.fillText(dates[i], x, DAY_Y + 1)
    })
  })

/* a solved day: an amber disc with a dark tick */
const codokuDayDoneTex = () =>
  makeTex(96, 96, (g) => {
    g.clearRect(0, 0, 96, 96)
    g.fillStyle = CD.opp
    g.beginPath()
    g.arc(48, 48, 44, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = CD.bg
    g.lineWidth = 8
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(29, 50)
    g.lineTo(42, 63)
    g.lineTo(67, 35)
    g.stroke()
  })

const codokuStreakTex = () =>
  makeTex(512, 80, (g) => {
    g.clearRect(0, 0, 512, 80)
    g.fillStyle = CD.opp
    g.beginPath()
    g.roundRect(4, 4, 504, 72, 36)
    g.fill()
    /* flame */
    g.fillStyle = CD.bg
    g.beginPath()
    g.moveTo(52, 62)
    g.bezierCurveTo(30, 60, 28, 36, 46, 18)
    g.bezierCurveTo(46, 30, 54, 32, 58, 26)
    g.bezierCurveTo(70, 40, 70, 60, 52, 62)
    g.fill()
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.font = OUT(32, 800)
    g.fillText('7-day streak', 86, 42)
  })

const codokuManaTex = () =>
  makeTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.fillStyle = CD.panel
    g.beginPath()
    g.arc(128, 128, 124, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(129,140,248,.35)'
    g.lineWidth = 6
    g.stroke()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = CD.accentHi
    g.font = OUT(44, 800)
    g.fillText('MANA', 128, 118)
    g.fillStyle = CD.muted
    g.font = OUT(22, 700)
    g.fillText('REACTOR', 128, 164)
  })

/* voice + spectators pill */
const VOICE_W = 1.0
const VOICE_H = 0.1875
const codokuVoiceTex = () =>
  makeTex(512, 96, (g) => {
    g.clearRect(0, 0, 512, 96)
    g.fillStyle = 'rgba(15,23,42,.95)'
    g.beginPath()
    g.roundRect(2, 2, 508, 92, 46)
    g.fill()
    g.strokeStyle = 'rgba(34,211,238,.42)'
    g.lineWidth = 3
    g.stroke()
    /* mic */
    g.strokeStyle = CD.info
    g.lineWidth = 4
    g.lineCap = 'round'
    g.beginPath()
    g.roundRect(32, 24, 18, 30, 9)
    g.moveTo(26, 46)
    g.arc(41, 46, 15, Math.PI, 0, true)
    g.moveTo(41, 61)
    g.lineTo(41, 70)
    g.stroke()
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = CD.info
    g.font = OUT(24, 700)
    g.fillText('VOICE', 66, 49)
    /* spectators */
    g.strokeStyle = CD.muted
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(366, 48, 17, 10, 0, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = CD.muted
    g.beginPath()
    g.arc(366, 48, 5, 0, Math.PI * 2)
    g.fill()
    g.font = OUT(20, 700)
    g.fillText('3 watching', 392, 49)
  })

const codokuEloPopTex = () =>
  makeTex(256, 96, (g) => {
    g.clearRect(0, 0, 256, 96)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = 'rgba(52,211,153,.7)'
    g.shadowBlur = 14
    g.fillStyle = CD.ok
    g.font = OUT(46, 800)
    g.fillText('+15 ELO', 128, 50)
    g.shadowBlur = 0
  })

const codokuHintLabelTex = (name: string) =>
  makeTex(512, 80, (g) => {
    g.clearRect(0, 0, 512, 80)
    g.fillStyle = 'rgba(15,23,42,.95)'
    g.beginPath()
    g.roundRect(3, 3, 506, 74, 22)
    g.fill()
    g.strokeStyle = CD.accent
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = CD.opp
    g.beginPath()
    g.arc(34, 40, 8, 0, Math.PI * 2)
    g.fill()
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = CD.muted
    g.font = OUT(20, 700)
    g.fillText('HINT', 54, 41)
    g.fillStyle = CD.accentHi
    g.font = OUT(26, 800)
    g.fillText(name, 116, 41)
  })

const codokuCellRingTex = (color: string) =>
  makeTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128)
    g.strokeStyle = color
    g.lineWidth = 9
    g.beginPath()
    g.roundRect(8, 8, 112, 112, 20)
    g.stroke()
  })

/* thick ink blob with a glossy rim so it reads on the navy board */
const codokuInkTex = () =>
  makeTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128)
    const blob = (x: number, y: number, r: number) => {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
      g.stroke()
    }
    g.fillStyle = '#03050B'
    g.strokeStyle = 'rgba(165,180,252,.45)'
    g.lineWidth = 3
    blob(64, 64, 30)
    blob(96, 42, 12)
    blob(36, 92, 10)
    blob(98, 88, 7)
    g.fillStyle = 'rgba(255,255,255,.18)'
    g.beginPath()
    g.arc(54, 52, 8, 0, Math.PI * 2)
    g.fill()
  })

/* the peripheral aura alert: an amber frame that hugs your board */
const codokuAuraTex = () =>
  makeTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512)
    g.shadowColor = CD.opp
    g.shadowBlur = 34
    g.strokeStyle = 'rgba(251,191,36,.9)'
    g.lineWidth = 8
    for (let i = 0; i < 2; i += 1) {
      g.beginPath()
      g.roundRect(37, 37, 438, 438, 24)
      g.stroke()
    }
    g.shadowBlur = 0
  })

const MANA_SEGS = 24
const MANA_ON = new THREE.Color(CD.accent)
const MANA_FULL = new THREE.Color(CD.accentHi)
const MANA_OFF = new THREE.Color(CD.border)
const IDENTITY_PAD = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/* reusable vectors for the hover ray-mapping + the ink shot */
const tmpV2 = new THREE.Vector2()
const t3a = new THREE.Vector3()
const t3b = new THREE.Vector3()
const SHOT_FROM = new THREE.Vector3(1.6, -1.0, 0.0)
const SHOT_MID = new THREE.Vector3(0, 1.0, 1.2)
const SHOT_TO = new THREE.Vector3(-1.62, 0.5, -0.4)

const CODOKU_HOTSPOTS: HotspotAnchors = [
  [0, 1.44, 0.12, 0.62], // race bars + ranked ELO
  [-1.62, 0.42, -0.3, 0.78], // rival board — ink splat / scramble / cleanse
  [0.66, -1.44, 0.12, 0.46], // daily challenge — the 7-day streak row
  [0, 0.02, 0.12, 1.2], // your board — teaching hints
  [-1.62, -1.0, -0.1, 0.5], // voice + spectators pill (co-op)
]

/** a live canvas + texture pair, repainted as the game state changes */
const mkCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return { c, g, tex }
}

function CodokuModel({ hovering, pulse, feature }: ModelProps) {
  const board = useRef<THREE.Group>(null)
  const highlight = useRef<THREE.Mesh>(null)
  const brand = useRef<THREE.Mesh>(null)
  const youBar = useRef<THREE.Mesh>(null)
  const rivalBar = useRef<THREE.Mesh>(null)
  const aura = useRef<THREE.Mesh>(null)
  const eloPop = useRef<THREE.Mesh>(null)
  const rival = useRef<THREE.Group>(null)
  const rivalCursor = useRef<THREE.Mesh>(null)
  const blots = useRef<THREE.Group>(null)
  const shot = useRef<THREE.Mesh>(null)
  const sweep = useRef<THREE.Mesh>(null)
  const manaSegs = useRef<THREE.Group>(null)
  const manaCore = useRef<THREE.Mesh>(null)
  const hintBtn = useRef<THREE.Mesh>(null)
  const keyFlash = useRef<THREE.Mesh>(null)
  const hintRow = useRef<THREE.Mesh>(null)
  const hintBox = useRef<THREE.Mesh>(null)
  const hintRing = useRef<THREE.Mesh>(null)
  const hintLabel = useRef<THREE.Mesh>(null)
  const days = useRef<THREE.Group>(null)
  const todayRing = useRef<THREE.Mesh>(null)
  const streak = useRef<THREE.Mesh>(null)
  const beacon = useRef<THREE.Group>(null)
  const partnerCursor = useRef<THREE.Mesh>(null)
  const voiceBars = useRef<THREE.Group>(null)

  const t = useRef(0)
  const lastPulse = useRef(pulse())
  const act: ActT = useRef<ActT>({ race: 0, sabotage: 0, daily: 0, hint: 0, coop: 0 }).current
  const lastAct = useRef(scrollStore.modelAction.n)

  /* mutable game state — digits land, canvases repaint */
  const player = useRef<Record<string, number>>({ ...SUDOKU_PLAYER_INIT })
  const partner = useRef(new Set<string>())
  const fillAcc = useRef(0)
  const resetAcc = useRef(0)
  const rivalFilled = useRef(8)
  const rivalAcc = useRef(0)
  const youP = useRef(0.3)
  const rivalP = useRef(0.15)
  const mana = useRef(0.4)
  const eloT = useRef(0)
  const keyT = useRef(0)
  const scrambleAcc = useRef(0)
  const scrambled = useRef(false)
  const raceDone = useRef(false)
  const hintTarget = useRef<Cell | null>(null)
  const hintPlaced = useRef(false)
  const techIdx = useRef(-1)
  const coopTarget = useRef<Cell | null>(null)
  const coopPlaced = useRef(false)
  const hop = useRef({ from: new THREE.Vector2(4, 4), to: new THREE.Vector2(2, 6), k: 1 })

  const nextCell = (skip = 0): Cell | null => {
    let s = skip
    for (const c of SUDOKU_QUEUE) {
      if (cellKey(c) in player.current) continue
      if (s === 0) return c
      s -= 1
    }
    return null
  }
  const selectedCell = (): [number, number] | null => {
    const h = hintTarget.current
    if (act.hint > 0 && h && !hintPlaced.current) return [h[0], h[1]]
    const n = nextCell()
    return n ? [n[0], n[1]] : null
  }

  const main = useMemo(() => {
    const m = mkCanvas(1024, 1024)
    if (m.g) paintCodoku(m.g, SUDOKU_PLAYER_INIT, { selected: [SUDOKU_QUEUE[0][0], SUDOKU_QUEUE[0][1]] })
    return m
  }, [])
  const rivalCv = useMemo(() => {
    const m = mkCanvas(512, 512)
    if (m.g) paintCodoku(m.g, rivalDigits(8), { rival: true, selected: [2, 6] })
    return m
  }, [])
  const padCv = useMemo(() => {
    const m = mkCanvas(512, 64)
    if (m.g) paintRivalPad(m.g, IDENTITY_PAD, false)
    return m
  }, [])

  const repaintMain = () => {
    if (!main.g) return
    paintCodoku(main.g, player.current, { selected: selectedCell(), partner: partner.current })
    main.tex.needsUpdate = true
  }
  const repaintRival = (n: number) => {
    if (!rivalCv.g) return
    paintCodoku(rivalCv.g, rivalDigits(n), { rival: true, selected: [2, 6] })
    rivalCv.tex.needsUpdate = true
  }
  const repaintPad = (order: number[], scr: boolean) => {
    if (!padCv.g) return
    paintRivalPad(padCv.g, order, scr)
    padCv.tex.needsUpdate = true
  }
  const place = (c: Cell, byPartner = false) => {
    const k = cellKey(c)
    player.current[k] = c[2]
    if (byPartner) partner.current.add(k)
    else {
      keyT.current = 0.55
      if (keyFlash.current) {
        const pk = panelKey(c[2] - 1)
        const [u, v] = panelUV(pk.x + pk.w / 2, pk.y + pk.h / 2)
        keyFlash.current.position.x = u
        keyFlash.current.position.y = v
      }
    }
    repaintMain()
  }
  const resetBoard = () => {
    player.current = { ...SUDOKU_PLAYER_INIT }
    partner.current.clear()
    repaintMain()
  }

  const brandTex = useMemo(() => codokuBrandTex(), [])
  const raceTex = useMemo(() => codokuRaceTex(), [])
  const stripTex = useMemo(() => codokuStripTex(), [])
  const panelTex = useMemo(() => codokuPanelTex(), [])
  const tagTex = useMemo(() => codokuRivalTagTex(), [])
  const dailyTex = useMemo(() => codokuDailyTex(), [])
  const dayDoneTex = useMemo(() => codokuDayDoneTex(), [])
  const streakTex = useMemo(() => codokuStreakTex(), [])
  const manaTex = useMemo(() => codokuManaTex(), [])
  const voiceTex = useMemo(() => codokuVoiceTex(), [])
  const eloTex = useMemo(() => codokuEloPopTex(), [])
  const hintTexs = useMemo(() => HINT_TECHNIQUES.map((n) => codokuHintLabelTex(n)), [])
  const ringTex = useMemo(() => codokuCellRingTex(CD.accentHi), [])
  const inkTex = useMemo(() => codokuInkTex(), [])
  const auraTex = useMemo(() => codokuAuraTex(), [])
  const glow = useMemo(() => glowTex('rgba(129,140,248,.24)', 'rgba(129,140,248,0)'), [])

  useEffect(
    () => () => {
      ;[
        main.tex,
        rivalCv.tex,
        padCv.tex,
        brandTex,
        raceTex,
        stripTex,
        panelTex,
        tagTex,
        dailyTex,
        dayDoneTex,
        streakTex,
        manaTex,
        voiceTex,
        eloTex,
        ringTex,
        inkTex,
        auraTex,
        glow,
        ...hintTexs,
      ].forEach((x) => x.dispose())
    },
    [main, rivalCv, padCv, brandTex, raceTex, stripTex, panelTex, tagTex, dailyTex, dayDoneTex, streakTex, manaTex, voiceTex, eloTex, ringTex, inkTex, auraTex, glow, hintTexs],
  )

  const start = (name: string) => {
    act[name] = AFDUR[name] ?? 3
    if (name === 'race') {
      raceDone.current = false
      if (Object.keys(player.current).length > 22) resetBoard()
      rivalFilled.current = Math.min(rivalFilled.current, 10)
      repaintRival(rivalFilled.current)
    } else if (name === 'hint') {
      let target = nextCell()
      if (!target) {
        resetBoard()
        target = nextCell()
      }
      hintTarget.current = target
      hintPlaced.current = false
      techIdx.current = (techIdx.current + 1) % HINT_TECHNIQUES.length
      if (hintLabel.current)
        (hintLabel.current.material as THREE.MeshBasicMaterial).map = hintTexs[techIdx.current]
      repaintMain()
    } else if (name === 'coop') {
      let target = nextCell(2) ?? nextCell()
      if (!target) {
        resetBoard()
        target = nextCell(2)
      }
      coopTarget.current = target
      coopPlaced.current = false
    } else if (name === 'sabotage') {
      scrambleAcc.current = 0
    }
  }
  const el = (k: string) => (act[k] > 0 ? (AFDUR[k] ?? 3) - act[k] : -1)
  const fadeTo = (m: THREE.Mesh | null, o: number, rate: number, dt: number) => {
    if (!m) return
    const mat = m.material as THREE.MeshBasicMaterial
    mat.opacity = damp(mat.opacity, o, rate, dt)
    m.visible = mat.opacity > 0.01
  }

  useModelFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const g = board.current
    if (!g) return
    t.current += dt
    const T = t.current

    /* a tap on the object runs a full ranked race with sabotage */
    const n = pulse()
    if (n !== lastPulse.current) {
      lastPulse.current = n
      start('race')
      start('sabotage')
    }
    const fired = scrollStore.modelAction
    if (fired.n !== lastAct.current) {
      lastAct.current = fired.n
      if (fired.name && fired.name in act) start(fired.name)
    }
    for (const k in act) if (act[k] > 0) act[k] = Math.max(0, act[k] - dt)

    const raceEl = el('race')
    const sabEl = el('sabotage')
    const dailyEl = el('daily')
    const hintEl = el('hint')
    const coopEl = el('coop')
    const racing = raceEl >= 0

    /* ── your board: the race sprints, otherwise a calm solve ── */
    const filled = Object.keys(player.current).length
    const full = filled >= CD_EMPTY
    if (!full && (racing || (hintEl < 0 && coopEl < 0))) {
      fillAcc.current += dt
      if (fillAcc.current > (racing ? 0.07 : 1.9)) {
        fillAcc.current = 0
        const c = nextCell()
        if (c) place(c)
      }
    }
    if (racing && full && !raceDone.current) {
      raceDone.current = true
      eloT.current = 1.6
    }
    if (full && !racing && eloT.current <= 0) {
      resetAcc.current += dt
      if (resetAcc.current > 1.4) {
        resetAcc.current = 0
        resetBoard()
      }
    } else resetAcc.current = 0

    /* ── the rival keeps solving the same puzzle beside you ── */
    rivalAcc.current += dt
    const rivalStep = racing ? 0.05 : hovering.current ? 0.7 : 1.25
    if (rivalAcc.current > rivalStep) {
      rivalAcc.current = 0
      if (racing) {
        if (!raceDone.current && rivalFilled.current < 47) rivalFilled.current += 1
      } else rivalFilled.current = rivalFilled.current >= 40 ? 6 : rivalFilled.current + 1
      repaintRival(rivalFilled.current)
    }

    /* race bars + ≥90% peripheral aura alert */
    youP.current = damp(youP.current, filled / CD_EMPTY, 8, dt)
    rivalP.current = damp(rivalP.current, rivalFilled.current / CD_EMPTY, 8, dt)
    const setBar = (m: THREE.Mesh | null, p: number) => {
      if (!m) return
      const w = Math.max(RACE_TRACK_W * p, 0.001)
      m.scale.x = w
      m.position.x = RACE_TRACK_L + w / 2
    }
    setBar(youBar.current, youP.current)
    setBar(rivalBar.current, rivalP.current)
    const auraOn = racing && !raceDone.current && rivalP.current >= 0.88
    fadeTo(aura.current, auraOn ? 0.5 + Math.abs(Math.sin(T * 9)) * 0.45 : 0, 10, dt)

    /* +15 ELO pops off the ranked pill when you win */
    if (eloT.current > 0) eloT.current -= dt
    if (eloPop.current) {
      const k = 1 - Math.max(eloT.current, 0) / 1.6
      const m = eloPop.current.material as THREE.MeshBasicMaterial
      m.opacity = eloT.current > 0 ? Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.5) : 0
      eloPop.current.visible = m.opacity > 0.01
      eloPop.current.position.y = 1.66 + k * 0.32
    }
    if (brand.current) {
      const pop = eloT.current > 0 ? 1 + Math.abs(Math.sin(T * 7)) * 0.05 : 1 + (hovering.current ? 0.015 : 0)
      brand.current.scale.setScalar(damp(brand.current.scale.x, pop, 10, dt))
    }

    /* rival cursor hopping cell to cell */
    hop.current.k = Math.min(1, hop.current.k + dt * (racing ? 3 : 1.3))
    if (hop.current.k >= 1) {
      hop.current.from.copy(hop.current.to)
      const e = EMPTY_CELLS[Math.floor(Math.random() * EMPTY_CELLS.length)]
      hop.current.to.set(e[0], e[1])
      hop.current.k = 0
    }
    if (rivalCursor.current) {
      const rr = THREE.MathUtils.lerp(hop.current.from.x, hop.current.to.x, hop.current.k)
      const cc = THREE.MathUtils.lerp(hop.current.from.y, hop.current.to.y, hop.current.k)
      const [x, y] = cellXY(rr, cc, RIVAL_CELL)
      rivalCursor.current.position.x = x
      rivalCursor.current.position.y = y
    }

    /* ── mana reactor → Ink Splat (65) → refill → Keypad Scramble (90) →
          the rival answers with Cleanse & Shield ── */
    let manaTarget = 0.42 + Math.sin(T * 0.6) * 0.08
    if (sabEl >= 0) {
      if (sabEl < 0.6) manaTarget = 1
      else if (sabEl < 1.1) manaTarget = 0.35
      else if (sabEl < 1.7) manaTarget = 1
      else if (sabEl < 2.8) manaTarget = 0.1
      else manaTarget = 0.3
    }
    mana.current = damp(mana.current, manaTarget, sabEl >= 0 ? 7 : 2, dt)
    if (manaSegs.current) {
      const fullMana = mana.current > 0.96
      manaSegs.current.children.forEach((c, i) => {
        const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
        const lit = (i + 0.5) / MANA_SEGS <= mana.current
        m.color.copy(lit ? (fullMana && Math.sin(T * 18 + i) > 0 ? MANA_FULL : MANA_ON) : MANA_OFF)
      })
    }
    if (manaCore.current) {
      const s = mana.current > 0.96 ? 1 + Math.abs(Math.sin(T * 10)) * 0.08 : 1
      manaCore.current.scale.setScalar(damp(manaCore.current.scale.x, s, 12, dt))
    }

    if (shot.current) {
      const flying = sabEl >= 0.6 && sabEl < 1.1
      shot.current.visible = flying
      if (flying) {
        const u = (sabEl - 0.6) / 0.5
        const a = (1 - u) * (1 - u)
        const b = 2 * (1 - u) * u
        const c = u * u
        shot.current.position.set(
          SHOT_FROM.x * a + SHOT_MID.x * b + SHOT_TO.x * c,
          SHOT_FROM.y * a + SHOT_MID.y * b + SHOT_TO.y * c,
          SHOT_FROM.z * a + SHOT_MID.z * b + SHOT_TO.z * c,
        )
        shot.current.rotation.z = T * 9
        shot.current.scale.setScalar(0.7 + Math.sin(u * Math.PI) * 0.6)
      }
    }
    if (blots.current) {
      const want = sabEl >= 1.1 && sabEl < 2.85
      blots.current.children.forEach((c, i) => {
        const s = damp(c.scale.x, want ? 1 : 0.001, want ? 14 : 6, dt)
        c.scale.setScalar(Math.max(s, 0.001))
        c.rotation.z = Math.sin(T * 3 + i) * 0.2
      })
    }
    if (rival.current) {
      const hit = (sabEl >= 1.1 && sabEl < 1.4) || (sabEl >= 1.7 && sabEl < 2.0)
      rival.current.position.y = 0.5 + Math.sin(T * 0.9 + 1) * 0.04
      rival.current.rotation.z = hit ? Math.sin(T * 30) * 0.025 : 0
    }
    if (sabEl >= 1.7 && sabEl < 2.8) {
      scrambleAcc.current += dt
      if (scrambleAcc.current > 0.11 || !scrambled.current) {
        scrambleAcc.current = 0
        const order = [...IDENTITY_PAD]
        for (let i = order.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[order[i], order[j]] = [order[j], order[i]]
        }
        scrambled.current = true
        repaintPad(order, true)
      }
    } else if (scrambled.current) {
      scrambled.current = false
      repaintPad(IDENTITY_PAD, false)
    }
    if (sweep.current) {
      const on = sabEl >= 2.8 && sabEl < 3.5
      if (on) sweep.current.position.y = RIVAL_FACE / 2 - ((sabEl - 2.8) / 0.7) * RIVAL_FACE
      fadeTo(sweep.current, on ? 0.4 : 0, 12, dt)
    }

    /* ── teaching hint: Hint lights up, the proving house glows, the
          technique is named, then the digit lands ── */
    const h = hintTarget.current
    const hintOn = hintEl >= 0 && h !== null
    if (hintOn && h) {
      const [r, c] = h
      const [x, y] = cellXY(r, c)
      if (hintRow.current) hintRow.current.position.y = y
      if (hintBox.current) {
        const [bx, by] = cellXY(Math.floor(r / 3) * 3 + 1, Math.floor(c / 3) * 3 + 1)
        hintBox.current.position.set(bx, by, hintBox.current.position.z)
      }
      if (hintRing.current) {
        hintRing.current.position.set(x, y, hintRing.current.position.z)
        hintRing.current.scale.setScalar(1 + Math.sin(T * 8) * 0.06)
      }
      if (hintLabel.current) {
        const ly = r <= 1 ? y - SUDOKU_CELL * 1.15 : y + SUDOKU_CELL * 1.15
        hintLabel.current.position.set(THREE.MathUtils.clamp(x, -0.62, 0.62), ly, hintLabel.current.position.z)
      }
      if (hintEl > 2.1 && !hintPlaced.current) {
        hintPlaced.current = true
        place(h)
      }
    }
    const bandOn = hintOn && hintEl > 0.4 && hintEl < 3.0
    fadeTo(hintRow.current, bandOn ? 0.2 : 0, 8, dt)
    fadeTo(hintBox.current, bandOn ? 0.14 : 0, 8, dt)
    fadeTo(hintRing.current, bandOn ? 0.95 : 0, 10, dt)
    fadeTo(hintLabel.current, bandOn ? 1 : 0, 10, dt)
    fadeTo(hintBtn.current, hintOn && hintEl < 2.4 ? 0.3 + Math.abs(Math.sin(T * 6)) * 0.3 : 0, 10, dt)

    if (keyT.current > 0) keyT.current -= dt
    fadeTo(keyFlash.current, keyT.current > 0 ? 0.32 : 0, 14, dt)

    /* ── co-op: the partner pings Point-to-Cell, slides over, places ── */
    const ct = coopTarget.current
    const coopOn = coopEl >= 0 && ct !== null
    if (coopOn && ct) {
      const [x, y] = cellXY(ct[0], ct[1])
      if (beacon.current) {
        beacon.current.position.x = x
        beacon.current.position.y = y
        beacon.current.children.forEach((c, i) => {
          if (i === 2) return
          const ph = (coopEl * 1.4 + i * 0.5) % 1
          c.scale.setScalar(0.6 + ph * 1.8)
          ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.85
        })
      }
      if (partnerCursor.current) {
        const k = THREE.MathUtils.clamp(coopEl / 1.3, 0, 1)
        const e = 1 - Math.pow(1 - k, 3)
        partnerCursor.current.position.x = THREE.MathUtils.lerp(x - SUDOKU_CELL * 4, x, e)
        partnerCursor.current.position.y = THREE.MathUtils.lerp(y + SUDOKU_CELL * 3, y, e)
      }
      if (coopEl > 1.6 && !coopPlaced.current) {
        coopPlaced.current = true
        place(ct, true)
      }
    }
    if (beacon.current) beacon.current.visible = coopOn && coopEl < 3.0
    fadeTo(partnerCursor.current, coopOn && coopEl < 3.0 ? 0.3 : 0, 10, dt)

    /* ── voice equalizer ── */
    if (voiceBars.current) {
      const energy = coopEl >= 0 || racing ? 1 : hovering.current ? 0.55 : 0.28
      voiceBars.current.children.forEach((c, i) => {
        const hh = 0.35 + Math.abs(Math.sin(T * (5 + i * 0.7) + i)) * (0.9 * energy + 0.2)
        c.scale.y = damp(c.scale.y, hh, 10, dt)
      })
    }

    /* ── daily challenge: the week fills in, the streak badge pops ── */
    if (days.current)
      days.current.children.forEach((c, i) => {
        const lit = dailyEl >= 0 ? dailyEl > 0.25 + i * 0.26 : i >= 2 && i <= 5
        const s = damp(c.scale.x, lit ? 1 : 0.001, 12, dt)
        c.scale.setScalar(Math.max(s, 0.001))
      })
    const todayLit = dailyEl >= 0 && dailyEl > 0.25 + 6 * 0.26
    if (todayRing.current) todayRing.current.scale.setScalar(1 + Math.abs(Math.sin(T * 2.6)) * 0.22)
    fadeTo(todayRing.current, todayLit ? 0 : 0.35 + Math.abs(Math.sin(T * 2.6)) * 0.45, 8, dt)
    if (streak.current) {
      const on = dailyEl > 2.0
      const s = damp(streak.current.scale.x, on ? 1 + Math.sin(T * 6) * 0.03 : 0.001, on ? 12 : 6, dt)
      streak.current.scale.setScalar(Math.max(s, 0.001))
      streak.current.visible = s > 0.02
    }

    /* ── hover cell on the real board (ray → board-local 9×9) ── */
    if (highlight.current) {
      const inv = g.matrixWorld.clone().invert()
      t3a.copy(state.raycaster.ray.origin).applyMatrix4(inv)
      t3b.copy(state.raycaster.ray.direction).transformDirection(inv)
      const den = t3b.z
      let inBoard = false
      if (Math.abs(den) > 1e-4) {
        const tt = (0.05 - t3a.z) / den
        if (tt > 0) {
          tmpV2.copy(t3a).addScaledVector(t3b, tt)
          const half = SUDOKU_GRID / 2
          if (Math.abs(tmpV2.x) < half && Math.abs(tmpV2.y) < half) {
            const c = THREE.MathUtils.clamp(Math.round(tmpV2.x / SUDOKU_CELL) + 4, 0, 8)
            const r = THREE.MathUtils.clamp(4 - Math.round(tmpV2.y / SUDOKU_CELL), 0, 8)
            const [x, y] = cellXY(r, c)
            highlight.current.visible = true
            highlight.current.position.x = x
            highlight.current.position.y = y
            inBoard = true
          }
        }
      }
      if (!inBoard) highlight.current.visible = false
    }

    /* board float + pointer parallax */
    const p = scrollStore.pointerLerped
    const amp = useUI.getState().workFocusOpen ? 0.26 : 0.1
    g.rotation.y = damp(g.rotation.y, reduced() ? 0 : p.x * amp, 3, dt)
    g.rotation.x = damp(g.rotation.x, reduced() ? 0 : -p.y * amp * 0.5, 3, dt)
    g.position.y = 0.02 + Math.sin(T * 0.7) * 0.03
  })

  const fx = {
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  } as const

  return (
    <group>
      {/* indigo arena halo */}
      <mesh position={[0, 0, -0.16]}>
        <planeGeometry args={[4.8, 4.0]} />
        <meshBasicMaterial map={glow} opacity={0.6} blending={THREE.AdditiveBlending} {...fx} />
      </mesh>

      <group ref={board}>
        {/* your board */}
        <RoundedBox args={[2.34, 2.34, 0.08]} radius={0.06} smoothness={3}>
          <meshStandardMaterial color={CD.bg} roughness={0.42} metalness={0.35} envMapIntensity={0.9} />
        </RoundedBox>
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[SUDOKU_FACE, SUDOKU_FACE]} />
          <meshBasicMaterial map={main.tex} toneMapped={false} />
        </mesh>

        {/* opponent ≥90% aura alert */}
        <mesh ref={aura} position={[0, 0, 0.06]} visible={false}>
          <planeGeometry args={[2.74, 2.74]} />
          <meshBasicMaterial map={auraTex} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
        </mesh>

        {/* hovered cell */}
        <mesh ref={highlight} position={[0, 0, 0.052]} visible={false}>
          <planeGeometry args={[SUDOKU_CELL - 0.02, SUDOKU_CELL - 0.02]} />
          <meshBasicMaterial color={CD.accent} opacity={0.24} {...fx} />
        </mesh>

        {/* teaching hint: proving row + box, target ring, technique label */}
        <mesh ref={hintRow} position={[0, 0, 0.05]} visible={false}>
          <planeGeometry args={[SUDOKU_GRID, SUDOKU_CELL]} />
          <meshBasicMaterial color={CD.accent} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
        </mesh>
        <mesh ref={hintBox} position={[0, 0, 0.051]} visible={false}>
          <planeGeometry args={[SUDOKU_CELL * 3, SUDOKU_CELL * 3]} />
          <meshBasicMaterial color={CD.accent} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
        </mesh>
        <mesh ref={hintRing} position={[0, 0, 0.056]} visible={false}>
          <planeGeometry args={[SUDOKU_CELL * 1.08, SUDOKU_CELL * 1.08]} />
          <meshBasicMaterial map={ringTex} opacity={0} {...fx} />
        </mesh>
        <mesh ref={hintLabel} position={[0, 0, 0.2]} visible={false} renderOrder={5}>
          <planeGeometry args={[0.95, 0.1484]} />
          <meshBasicMaterial map={hintTexs[0]} opacity={0} {...fx} />
        </mesh>

        {/* co-op: partner's Point-to-Cell beacon + cursor */}
        <group ref={beacon} position={[0, 0, 0.058]} visible={false}>
          {[0, 1].map((i) => (
            <mesh key={i}>
              <ringGeometry args={[0.1, 0.115, 40]} />
              <meshBasicMaterial color={CD.info} opacity={0} {...fx} />
            </mesh>
          ))}
          <mesh>
            <circleGeometry args={[0.03, 20]} />
            <meshBasicMaterial color={CD.info} toneMapped={false} />
          </mesh>
        </group>
        <mesh ref={partnerCursor} position={[0, 0, 0.054]} visible={false}>
          <planeGeometry args={[SUDOKU_CELL - 0.02, SUDOKU_CELL - 0.02]} />
          <meshBasicMaterial color={CD.info} opacity={0} {...fx} />
        </mesh>

        {/* header: logo · wordmark · ranked pill */}
        <mesh ref={brand} position={[0, 1.62, 0.05]}>
          <planeGeometry args={[2.24, 0.28]} />
          <meshBasicMaterial map={brandTex} transparent toneMapped={false} />
        </mesh>
        <mesh ref={eloPop} position={[0.74, 1.66, 0.14]} visible={false} renderOrder={5}>
          <planeGeometry args={[0.5, 0.19]} />
          <meshBasicMaterial map={eloTex} opacity={0} {...fx} />
        </mesh>

        {/* live race bars */}
        <mesh position={[0, 1.4, 0.05]}>
          <planeGeometry args={[2.24, 0.14]} />
          <meshBasicMaterial map={raceTex} transparent toneMapped={false} />
        </mesh>
        <mesh ref={youBar} position={[RACE_TRACK_L, 1.4 + RACE_YOU_Y, 0.055]}>
          <planeGeometry args={[1, 0.022]} />
          <meshBasicMaterial color={CD.accent} toneMapped={false} />
        </mesh>
        <mesh ref={rivalBar} position={[RACE_TRACK_L, 1.4 + RACE_RIVAL_Y, 0.055]}>
          <planeGeometry args={[1, 0.022]} />
          <meshBasicMaterial color={CD.opp} toneMapped={false} />
        </mesh>

        {/* in-game strip: difficulty · timer · hearts · Quit */}
        <mesh position={[0, 1.245, 0.05]}>
          <planeGeometry args={[2.24, 0.175]} />
          <meshBasicMaterial map={stripTex} transparent toneMapped={false} />
        </mesh>

        {/* Daily Challenge card */}
        <mesh position={[0, -1.4, 0.05]}>
          <planeGeometry args={[DAILY_W, DAILY_H]} />
          <meshBasicMaterial map={dailyTex} transparent toneMapped={false} />
        </mesh>
        <group ref={days} position={[0, -1.4, 0.056]}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const [u, v] = dailyUV(DAY_X(i), DAY_Y)
            return (
              <mesh key={i} position={[u, v, 0]} scale={0.001}>
                <planeGeometry args={[0.104, 0.104]} />
                <meshBasicMaterial map={dayDoneTex} {...fx} />
              </mesh>
            )
          })}
        </group>
        <mesh
          ref={todayRing}
          position={[dailyUV(DAY_X(6), DAY_Y)[0], -1.4 + dailyUV(DAY_X(6), DAY_Y)[1], 0.058]}
        >
          <ringGeometry args={[0.058, 0.066, 40]} />
          <meshBasicMaterial color={CD.opp} opacity={0} {...fx} />
        </mesh>
        <mesh
          ref={streak}
          position={[dailyUV(470, 88)[0], -1.4 + dailyUV(470, 88)[1], 0.07]}
          scale={0.001}
          visible={false}
        >
          <planeGeometry args={[0.5, 0.078]} />
          <meshBasicMaterial map={streakTex} {...fx} />
        </mesh>

        {/* the rival's board, angled beside yours — same puzzle, live */}
        <group ref={rival} position={[-1.62, 0.5, -0.55]} rotation={[0.03, 0.5, 0]}>
          <RoundedBox args={[1.36, 1.36, 0.07]} radius={0.05} smoothness={3}>
            <meshStandardMaterial color="#080D1A" roughness={0.5} metalness={0.3} envMapIntensity={0.7} />
          </RoundedBox>
          <mesh position={[0, 0, 0.042]}>
            <planeGeometry args={[RIVAL_FACE, RIVAL_FACE]} />
            <meshBasicMaterial map={rivalCv.tex} toneMapped={false} />
          </mesh>
          <mesh ref={rivalCursor} position={[0, 0, 0.047]}>
            <planeGeometry args={[RIVAL_CELL - 0.008, RIVAL_CELL - 0.008]} />
            <meshBasicMaterial color={CD.opp} opacity={0.22} {...fx} />
          </mesh>
          {/* Ink Splat blots */}
          <group ref={blots}>
            {[
              [-0.28, 0.22],
              [0.3, -0.12],
              [0.04, 0.34],
              [-0.12, -0.3],
            ].map(([x, y], i) => (
              <mesh key={i} position={[x, y, 0.05]} scale={0.001}>
                <planeGeometry args={[0.32, 0.32]} />
                <meshBasicMaterial map={inkTex} {...fx} />
              </mesh>
            ))}
          </group>
          {/* Cleanse & Shield sweep */}
          <mesh ref={sweep} position={[0, 0, 0.054]} visible={false}>
            <planeGeometry args={[RIVAL_FACE, 0.12]} />
            <meshBasicMaterial color={CD.opp} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
          </mesh>
          <mesh position={[0, 0.8, 0.01]}>
            <planeGeometry args={[1.26, 0.177]} />
            <meshBasicMaterial map={tagTex} transparent toneMapped={false} />
          </mesh>
          {/* rival keypad — Keypad Scramble target */}
          <mesh position={[0, -0.8, 0.01]}>
            <planeGeometry args={[1.26, 0.1575]} />
            <meshBasicMaterial map={padCv.tex} transparent toneMapped={false} />
          </mesh>
        </group>

        {/* voice + spectators pill, under the rival */}
        <group position={[-1.62, -1.0, -0.25]} rotation={[0, 0.45, 0]}>
          <mesh>
            <planeGeometry args={[VOICE_W, VOICE_H]} />
            <meshBasicMaterial map={voiceTex} transparent toneMapped={false} />
          </mesh>
          <group ref={voiceBars} position={[0, 0, 0.012]}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <mesh key={i} position={[((176 + i * 22) / 512 - 0.5) * VOICE_W, 0, 0]}>
                <boxGeometry args={[0.022, 0.09, 0.008]} />
                <meshBasicMaterial color={CD.info} toneMapped={false} />
              </mesh>
            ))}
          </group>
        </group>

        {/* side tool panel: tools + 3×3 keypad */}
        <group position={[1.6, 0.1, -0.5]} rotation={[0.02, -0.45, 0]}>
          <RoundedBox args={[1.12, 1.55, 0.05]} radius={0.05} smoothness={3}>
            <meshStandardMaterial color={CD.panel} roughness={0.45} metalness={0.3} envMapIntensity={0.8} />
          </RoundedBox>
          <mesh position={[0, 0, 0.027]}>
            <planeGeometry args={[PANEL_W, PANEL_H]} />
            <meshBasicMaterial map={panelTex} toneMapped={false} />
          </mesh>
          <mesh ref={hintBtn} position={[PANEL_HINT[0], PANEL_HINT[1], 0.031]} visible={false}>
            <planeGeometry args={[0.19, 0.19]} />
            <meshBasicMaterial color={CD.opp} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
          </mesh>
          <mesh ref={keyFlash} position={[0, 0, 0.031]} visible={false}>
            <planeGeometry args={[(PANEL_KEY_W / 512) * PANEL_W, (158 / 720) * PANEL_H]} />
            <meshBasicMaterial color={CD.accent} opacity={0} blending={THREE.AdditiveBlending} {...fx} />
          </mesh>
        </group>

        {/* mana reactor, under the tool panel */}
        <group position={[1.6, -1.0, -0.25]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0, -0.01]}>
            <circleGeometry args={[0.3, 48]} />
            <meshBasicMaterial color={CD.bg} toneMapped={false} />
          </mesh>
          <mesh ref={manaCore}>
            <circleGeometry args={[0.17, 40]} />
            <meshBasicMaterial map={manaTex} transparent toneMapped={false} />
          </mesh>
          <group ref={manaSegs}>
            {Array.from({ length: MANA_SEGS }, (_, i) => {
              const a = Math.PI / 2 - (i / MANA_SEGS) * Math.PI * 2
              return (
                <mesh key={i} position={[Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.005]} rotation={[0, 0, a]}>
                  <boxGeometry args={[0.06, 0.036, 0.012]} />
                  <meshBasicMaterial color={CD.border} toneMapped={false} />
                </mesh>
              )
            })}
          </group>
        </group>

        {/* the Ink Splat in flight, reactor → rival */}
        <mesh ref={shot} visible={false} renderOrder={6}>
          <planeGeometry args={[0.2, 0.2]} />
          <meshBasicMaterial map={inkTex} {...fx} />
        </mesh>

        {/* locator lives inside the board's parallax group, so it tracks the
            same tilt the features are rendered with */}
        <HotspotRing color={CD.accent} anchors={CODOKU_HOTSPOTS} feature={feature} />
      </group>
    </group>
  )
}


/* ================================================================ NapTrip
 * A night-train compartment: a passenger asleep in a reclined seat, the
 * city sliding past the window, and a phone on the armrest pulsing a GPS
 * direction arrow + geofence rings toward the destination station.     */
const boardTexOf = (delayed: boolean) =>
  makeTex(640, 96, (g) => {
    g.clearRect(0, 0, 640, 96)
    g.fillStyle = 'rgba(13,16,32,.92)'
    g.beginPath()
    g.roundRect(4, 4, 632, 88, 22)
    g.fill()
    g.strokeStyle = 'rgba(102,252,241,.4)'
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = CYAN
    g.font = JAK(34)
    g.textBaseline = 'middle'
    g.fillText('BERLIN HBF', 34, 50)
    if (delayed) {
      g.fillStyle = ALARM
      g.fillText('DELAYED +4', 250, 50)
      g.fillStyle = 'rgba(242,238,220,.6)'
      g.fillText('06:46', 462, 50)
    } else {
      g.fillStyle = '#F2EEDC'
      g.fillText('· 06:42 · ON TIME', 250, 50)
    }
  })

/* night city sliding past the carriage window */
const cityTex = () => {
  const t = makeTex(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#050919')
    sky.addColorStop(0.55, '#0E1737')
    sky.addColorStop(1, '#0A1226')
    g.fillStyle = sky
    g.fillRect(0, 0, 1024, 512)

    /* sodium-vapour haze over the rooftops */
    const haze = g.createRadialGradient(720, 340, 20, 720, 340, 440)
    haze.addColorStop(0, 'rgba(255,176,120,.2)')
    haze.addColorStop(1, 'rgba(255,176,120,0)')
    g.fillStyle = haze
    g.fillRect(0, 0, 1024, 512)

    const layer = (color: string, minH: number, maxH: number, step: number, seed: number) => {
      for (let x = 0; x < 1024; x += step) {
        const h = minH + ((x * 37 + seed) % (maxH - minH))
        g.globalAlpha = 1
        g.fillStyle = color
        g.fillRect(x, 512 - h, step - 4, h)
        for (let wy = 512 - h + 14; wy < 498; wy += 18)
          for (let wx = x + 6; wx < x + step - 10; wx += 12) {
            const lit = (wx * 13 + wy * 7 + seed) % 11 < 4
            g.globalAlpha = lit ? 0.55 : 0.12
            g.fillStyle = lit ? (wx % 3 === 0 ? '#FFD9A0' : '#9FD6FF') : '#F2EEDC'
            g.fillRect(wx, wy, 4, 6)
          }
      }
      g.globalAlpha = 1
    }
    layer('#0A1024', 120, 300, 74, 11)
    layer('#05080F', 64, 200, 54, 29)
  })
  t.wrapS = THREE.RepeatWrapping
  return t
}

/* the phone's GPS screen — route, geofence, destination */
const phoneTex = () =>
  makeTex(256, 512, (g) => {
    g.clearRect(0, 0, 256, 512)
    g.fillStyle = '#08101F'
    g.beginPath()
    g.roundRect(0, 0, 256, 512, 34)
    g.fill()

    g.strokeStyle = '#16233F'
    g.lineWidth = 6
    for (let i = 0; i < 8; i += 1) {
      g.beginPath()
      g.moveTo(0, 96 + i * 50)
      g.lineTo(256, 66 + i * 50)
      g.stroke()
      g.beginPath()
      g.moveTo(24 + i * 34, 0)
      g.lineTo(58 + i * 34, 512)
      g.stroke()
    }

    g.strokeStyle = CYAN
    g.lineWidth = 5
    g.shadowColor = CYAN
    g.shadowBlur = 12
    g.beginPath()
    g.moveTo(46, 430)
    g.bezierCurveTo(62, 330, 158, 302, 196, 210)
    g.bezierCurveTo(220, 152, 190, 118, 176, 96)
    g.stroke()
    g.shadowBlur = 0

    g.strokeStyle = 'rgba(102,252,241,.45)'
    g.lineWidth = 3
    g.beginPath()
    g.arc(176, 96, 30, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = CYAN
    g.beginPath()
    g.arc(176, 96, 7, 0, Math.PI * 2)
    g.fill()

    g.fillStyle = 'rgba(8,16,31,.86)'
    g.fillRect(0, 0, 256, 64)
    g.fillStyle = MINT
    g.font = JAK(16)
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillText('GPS · 06:42', 18, 30)
    g.fillStyle = 'rgba(231,234,245,.5)'
    g.font = JAK(12)
    g.fillText('8 MIN · PLATFORM 4', 18, 50)

    g.fillStyle = 'rgba(8,16,31,.9)'
    g.fillRect(0, 440, 256, 72)
    g.textAlign = 'center'
    g.fillStyle = '#F2EEDC'
    g.font = JAK(21, 700)
    g.fillText('BERLIN HBF', 128, 468)
    g.fillStyle = MINT
    g.font = JAK(13)
    g.fillText('GEOFENCE ARMED', 128, 492)
  })

const wakeBadgeTex = () =>
  makeTex(512, 240, (g) => {
    g.clearRect(0, 0, 512, 240)
    g.fillStyle = ALARM
    g.beginPath()
    g.roundRect(6, 6, 500, 228, 64)
    g.fill()
    g.fillStyle = '#FFF'
    g.font = SYNE(84)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('WAKE UP!', 256, 96)
    g.font = JAK(30)
    g.fillText('90 M — HEAD TO PLATFORM', 256, 178)
  })

const moonTex = () =>
  makeTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.shadowColor = 'rgba(244,239,217,.55)'
    g.shadowBlur = 26
    g.fillStyle = '#F4EFD9'
    g.beginPath()
    g.arc(128, 128, 88, 0, Math.PI * 2)
    g.fill()
    g.shadowBlur = 0
    /* bite out the crescent */
    g.globalCompositeOperation = 'destination-out'
    g.beginPath()
    g.arc(166, 96, 74, 0, Math.PI * 2)
    g.fill()
    g.globalCompositeOperation = 'source-over'
  })

const starTex = () =>
  makeTex(96, 96, (g) => {
    g.clearRect(0, 0, 96, 96)
    g.strokeStyle = '#F4EFD9'
    g.lineWidth = 5
    g.lineCap = 'round'
    g.shadowColor = 'rgba(244,239,217,.8)'
    g.shadowBlur = 10
    g.beginPath()
    g.moveTo(48, 10)
    g.lineTo(48, 86)
    g.moveTo(10, 48)
    g.lineTo(86, 48)
    g.stroke()
    g.shadowBlur = 0
  })

const heartTex = () =>
  makeTex(256, 232, (g) => {
    g.clearRect(0, 0, 256, 232)
    g.lineWidth = 12
    g.strokeStyle = CYAN
    g.fillStyle = 'rgba(102,252,241,.16)'
    g.shadowColor = 'rgba(102,252,241,.7)'
    g.shadowBlur = 16
    const w = 210
    const h = 186
    const x = 23
    const y = 18
    g.beginPath()
    g.moveTo(x + w / 2, y + h)
    g.bezierCurveTo(x - 8, y + h * 0.62, x + w * 0.08, y + h * 0.06, x + w / 2, y + h * 0.3)
    g.bezierCurveTo(x + w * 0.92, y + h * 0.06, x + w + 8, y + h * 0.62, x + w / 2, y + h)
    g.closePath()
    g.fill()
    g.stroke()
    g.shadowBlur = 0
  })

const zzzTex = () =>
  makeTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128)
    g.fillStyle = MINT
    g.font = SYNE(104)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = 'rgba(159,247,228,.8)'
    g.shadowBlur = 12
    g.fillText('Z', 64, 64)
    g.shadowBlur = 0
  })

const chevronGeo = () => {
  const s = new THREE.BufferGeometry()
  s.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0.04, 0, 0, -0.03, 0.024, 0, -0.03, -0.024, 0], 3),
  )
  s.computeVertexNormals()
  return s
}

/** one chevron sliding along the route (traffic-flow feel) */
function FlowChevron({ curve, geo, offset }: { curve: THREE.CatmullRomCurve3; geo: THREE.BufferGeometry; offset: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  useModelFrame((_, delta) => {
    if (!ref.current) return
    t.current += Math.min(delta, 0.05)
    const u = (t.current * 0.09 + offset) % 1
    const v = curve.getPoint(u)
    const ahead = curve.getPoint(Math.min(u + 0.02, 1))
    ref.current.position.copy(v)
    ref.current.rotation.z = Math.atan2(ahead.y - v.y, ahead.x - v.x) - Math.PI / 2
  })
  return (
    <mesh ref={ref} geometry={geo}>
      <meshBasicMaterial color={CYAN} transparent opacity={0.9} toneMapped={false} />
    </mesh>
  )
}

function NapTripModel({ hovering, pulse, feature }: ModelProps) {
  const pod = useRef<THREE.Group>(null)
  const sleeper = useRef<THREE.Group>(null)
  const clock = useRef<THREE.Group>(null)
  const clockFace = useRef<THREE.Mesh>(null)
  const phone = useRef<THREE.Group>(null)
  const arrow = useRef<THREE.Mesh>(null)
  const pulseRings = useRef<THREE.Group>(null)
  const phoneGlow = useRef<THREE.Mesh>(null)
  const boardRef = useRef<THREE.Mesh>(null)
  const badgeRef = useRef<THREE.Mesh>(null)
  const heartRef = useRef<THREE.Mesh>(null)
  const pin = useRef<THREE.Group>(null)
  const pinRing = useRef<THREE.Mesh>(null)
  const spark = useRef<THREE.Mesh>(null)
  const arcRef = useRef<THREE.Mesh>(null)
  const zz = useRef<THREE.Group>(null)
  const t = useRef(0)
  const demoT = useRef(-1)
  const lastPulse = useRef(pulse())
  const youU = useRef(0.05)
  /* per-feature action timers: sprint / arrivals / pin / favourites */
  const act: ActT = useRef<ActT>({ sprint: 0, arrivals: 0, pin: 0, favourites: 0 }).current
  const lastAct = useRef(scrollStore.modelAction.n)

  /* the rail the carriage rides on, under the compartment */
  const CURVE = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.62, -1.18, 0.06),
        new THREE.Vector3(-0.8, -1.12, 0.06),
        new THREE.Vector3(0.02, -1.1, 0.06),
        new THREE.Vector3(0.86, -1.13, 0.06),
        new THREE.Vector3(1.62, -1.17, 0.06),
      ]),
    [],
  )
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(CURVE, 60, 0.013, 8, false), [CURVE])
  const chevGeo = useMemo(() => chevronGeo(), [])
  const halo = useMemo(() => glowTex('rgba(64,78,180,.32)', 'rgba(64,78,180,0)'), [])
  const boards = useMemo(() => [boardTexOf(false), boardTexOf(true)], [])
  const city = useMemo(() => cityTex(), [])
  const phoneScreen = useMemo(() => phoneTex(), [])
  const wake = useMemo(() => wakeBadgeTex(), [])
  const moon = useMemo(() => moonTex(), [])
  const star = useMemo(() => starTex(), [])
  const heart = useMemo(() => heartTex(), [])
  const zv = useMemo(() => zzzTex(), [])
  const phoneHalo = useMemo(() => glowTex('rgba(102,252,241,.5)', 'rgba(102,252,241,0)'), [])

  useEffect(
    () => () => {
      tubeGeo.dispose()
      chevGeo.dispose()
      halo.dispose()
      boards.forEach((b) => b.dispose())
      city.dispose()
      phoneScreen.dispose()
      wake.dispose()
      moon.dispose()
      star.dispose()
      heart.dispose()
      zv.dispose()
      phoneHalo.dispose()
    },
    [tubeGeo, chevGeo, halo, boards, city, phoneScreen, wake, moon, star, heart, zv, phoneHalo],
  )

  useModelFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    t.current += dt
    const n = pulse()
    if (n !== lastPulse.current && demoT.current < 0) {
      lastPulse.current = n
      demoT.current = 0
    } else if (n !== lastPulse.current) lastPulse.current = n
    if (demoT.current >= 0) {
      demoT.current += dt
      if (demoT.current > 3.4) {
        demoT.current = -1
        youU.current = 0.05
      }
    }
    const alarm = demoT.current >= 0

    const fired = scrollStore.modelAction
    if (fired.n !== lastAct.current) {
      lastAct.current = fired.n
      if (fired.name === 'alarm') demoT.current = 0
      else if (fired.name && fired.name in act) act[fired.name] = AFDUR[fired.name] ?? 2.4
    }
    for (const k in act) if (act[k] > 0) act[k] -= dt
    const sprinting = act.sprint > 0
    const boarding = act.arrivals > 0
    const pinning = act.pin > 0
    const favouring = act.favourites > 0

    /* pod parallax + float */
    const p = scrollStore.pointerLerped
    if (pod.current) {
      const hovF = hovering.current ? 1.6 : 1
      pod.current.rotation.y = damp(pod.current.rotation.y, reduced() ? 0 : p.x * 0.15 * hovF, 3, dt)
      pod.current.rotation.x = damp(pod.current.rotation.x, reduced() ? 0 : -p.y * 0.07 * hovF, 3, dt)
      pod.current.position.y = Math.sin(t.current * 0.75) * 0.05
    }

    /* the city keeps sliding past — faster when sprinting for a connection */
    city.offset.x = (city.offset.x + dt * (sprinting ? 0.115 : alarm ? 0.045 : 0.014)) % 1

    /* ── the phone in the armrest: GPS ping + direction arrow ── */
    if (arrow.current) {
      const beat = Math.abs(Math.sin(t.current * 2.4))
      arrow.current.position.y = 0.03 + beat * 0.022
      arrow.current.scale.setScalar(0.9 + beat * 0.35)
      const am = arrow.current.material as THREE.MeshBasicMaterial
      am.color.set(alarm && Math.sin(t.current * 14) > 0 ? ALARM : CYAN)
    }
    if (pulseRings.current) {
      pulseRings.current.children.forEach((c, i) => {
        const ph = (t.current * (alarm ? 0.85 : 0.5) + i * 0.5) % 1
        c.scale.setScalar(0.55 + ph * 1.9)
        const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
        m.opacity = (1 - ph) * (alarm ? 0.8 : 0.5)
        m.color.set(alarm && Math.sin(t.current * 14) > 0 ? ALARM : CYAN)
      })
    }
    if (phoneGlow.current) {
      const m = phoneGlow.current.material as THREE.MeshBasicMaterial
      const s = 0.5 + Math.abs(Math.sin(t.current * 1.6)) * 0.22 + (alarm ? 0.2 : 0)
      phoneGlow.current.scale.setScalar(s)
      m.opacity = damp(m.opacity, alarm ? 0.75 : hovering.current ? 0.5 : 0.32, 4, dt)
    }
    if (phone.current) {
      phone.current.rotation.z =
        Math.sin(t.current * 0.9) * 0.02 + (alarm ? Math.sin(t.current * 20) * 0.03 : 0)
    }

    /* alarm clock — rattles during the wake-up, nudges on the pin plunge */
    if (clock.current) {
      const shake = alarm
        ? Math.sin(t.current * 22) * 0.12
        : pinning
          ? Math.sin(t.current * 10) * 0.04
          : 0
      clock.current.rotation.z = damp(clock.current.rotation.z, shake, 10, dt)
    }
    if (clockFace.current) {
      const m = clockFace.current.material as THREE.MeshBasicMaterial
      m.color.set(alarm && Math.sin(t.current * 12) > 0 ? '#FFD6DC' : CREAM)
    }

    /* sleeping passenger — breathing, then a jolt awake */
    if (sleeper.current) {
      sleeper.current.scale.y = 1 + (alarm ? 0 : Math.sin(t.current * 1.7) * 0.02)
      sleeper.current.rotation.x = damp(sleeper.current.rotation.x, alarm ? -0.16 : 0, 4.5, dt)
      sleeper.current.position.y = damp(sleeper.current.position.y, alarm ? 0.03 : 0, 4, dt)
    }

    /* zzz's drift up; scramble away when the alarm fires */
    if (zz.current) {
      const speed = alarm ? 2.6 : 0.5
      zz.current.children.forEach((c, i) => {
        const ph = (t.current * speed + i / 3) % 1
        c.position.set(alarm ? ph * 0.4 : 0, ph * 0.5, i * 0.012)
        const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
        m.opacity = Math.sin(Math.PI * ph) * (alarm ? 0.9 : 0.55)
        c.scale.setScalar(0.45 + ph * 0.6)
      })
    }

    /* rail — the progress spark rides it; sprinting wakes it */
    if (spark.current) {
      youU.current = (youU.current + dt * (alarm ? 0.4 : sprinting ? 0.27 : 0.03)) % 1
      const v = CURVE.getPoint(youU.current)
      spark.current.position.set(v.x, v.y, 0.09)
      spark.current.scale.setScalar(1 + (sprinting ? Math.abs(Math.sin(t.current * 9)) * 0.5 : 0))
    }
    if (arcRef.current) {
      const m = arcRef.current.material as THREE.MeshBasicMaterial
      m.opacity = damp(m.opacity, sprinting || alarm ? 0.75 : 0.4, 5, dt)
    }

    /* departure board — flips to a delay alert on 'arrivals' */
    if (boardRef.current) {
      const m = boardRef.current.material as THREE.MeshBasicMaterial
      m.map = boarding ? boards[1] : boards[0]
      boardRef.current.position.y = 1.47 + (boarding ? Math.abs(Math.sin(t.current * 5.5)) * 0.05 : 0)
    }

    if (badgeRef.current) {
      const want = alarm ? 1 + Math.abs(Math.sin(t.current * 6)) * 0.08 : 0.001
      badgeRef.current.scale.setScalar(Math.max(want, 0.001))
    }

    /* destination pin — bobbing idle, bounces on the 'pin' plunge */
    if (pin.current) {
      pin.current.position.y =
        pinning ? 0.3 + Math.abs(Math.sin(t.current * 9)) * 0.16 : 0.18 + Math.sin(t.current * 1.6) * 0.03
    }
    if (pinRing.current) {
      const m = pinRing.current.material as THREE.MeshBasicMaterial
      m.color.set(pinning && Math.sin(t.current * 8) > 0 ? ACCENT : CYAN)
      pinRing.current.scale.setScalar(
        1 + (pinning ? Math.abs(Math.sin(t.current * 6.5)) * 0.16 : Math.sin(t.current * 1.15) * 0.07),
      )
    }

    if (heartRef.current) {
      heartRef.current.scale.setScalar(1 + (favouring ? Math.abs(Math.sin(t.current * 8)) * 0.2 : 0))
    }
  })

  return (
    <group>
      {/* moonlit halo */}
      <mesh position={[0, 0, -0.24]}>
        <planeGeometry args={[4.4, 3.8]} />
        <meshBasicMaterial
          map={halo}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <group ref={pod}>
        {/* carriage wall */}
        <RoundedBox args={[2.52, 2.5, 0.08]} radius={0.1} smoothness={4} position={[0.14, 0.38, -0.38]}>
          <meshStandardMaterial color="#0B1128" roughness={0.72} metalness={0.2} envMapIntensity={0.5} />
        </RoundedBox>

        {/* window frame + sliding night city */}
        <RoundedBox args={[2.26, 1.2, 0.1]} radius={0.09} smoothness={4} position={[0.18, 0.72, -0.29]}>
          <meshStandardMaterial color="#151D3E" roughness={0.5} metalness={0.45} envMapIntensity={0.8} />
        </RoundedBox>
        <mesh position={[0.18, 0.72, -0.232]}>
          <planeGeometry args={[2.0, 0.98]} />
          <meshBasicMaterial map={city} toneMapped={false} />
        </mesh>
        {/* window mullion + glass sheen */}
        <mesh position={[0.18, 0.72, -0.224]}>
          <boxGeometry args={[0.035, 0.98, 0.012]} />
          <meshBasicMaterial color="#0A0F22" toneMapped={false} />
        </mesh>

        {/* crescent moon + stars inside the view */}
        <mesh position={[-0.42, 1.0, -0.218]}>
          <planeGeometry args={[0.4, 0.4]} />
          <meshBasicMaterial map={moon} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {[
          [-0.78, 1.12],
          [0.58, 1.14],
          [0.98, 0.98],
        ].map(([x, y], i) => (
          <mesh key={i} position={[x, y, -0.216]} rotation={[0, 0, i * 0.6]}>
            <planeGeometry args={[0.07, 0.07]} />
            <meshBasicMaterial map={star} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        ))}

        {/* live VBB departure board above the window */}
        <mesh ref={boardRef} position={[0.18, 1.47, -0.16]}>
          <planeGeometry args={[1.7, 0.255]} />
          <meshBasicMaterial map={boards[0]} transparent toneMapped={false} depthWrite={false} />
        </mesh>

        {/* seat pedestal + cushion */}
        <RoundedBox args={[0.82, 0.52, 0.5]} radius={0.08} smoothness={3} position={[0.06, -0.9, 0.06]}>
          <meshStandardMaterial color="#0E1530" roughness={0.6} metalness={0.3} envMapIntensity={0.6} />
        </RoundedBox>
        <RoundedBox args={[1.18, 0.2, 0.8]} radius={0.09} smoothness={4} position={[0.08, -0.6, 0.08]}>
          <meshStandardMaterial color="#243562" roughness={0.78} metalness={0.08} envMapIntensity={0.5} />
        </RoundedBox>

        {/* reclined backrest + headrest */}
        <RoundedBox
          args={[0.3, 1.26, 0.8]}
          radius={0.12}
          smoothness={4}
          position={[-0.6, -0.02, 0.08]}
          rotation={[0, 0, 0.1]}
        >
          <meshStandardMaterial color="#1A2550" roughness={0.8} metalness={0.08} envMapIntensity={0.5} />
        </RoundedBox>
        <RoundedBox
          args={[0.24, 0.34, 0.5]}
          radius={0.09}
          smoothness={3}
          position={[-0.68, 0.5, 0.08]}
          rotation={[0, 0, 0.1]}
        >
          <meshStandardMaterial color="#26366A" roughness={0.75} metalness={0.06} envMapIntensity={0.45} />
        </RoundedBox>

        {/* armrests */}
        <RoundedBox args={[0.9, 0.13, 0.18]} radius={0.05} smoothness={3} position={[0.14, -0.3, 0.5]}>
          <meshStandardMaterial color="#101A38" roughness={0.5} metalness={0.35} envMapIntensity={0.7} />
        </RoundedBox>
        <RoundedBox args={[0.9, 0.13, 0.18]} radius={0.05} smoothness={3} position={[0.14, -0.3, -0.34]}>
          <meshStandardMaterial color="#101A38" roughness={0.5} metalness={0.35} envMapIntensity={0.7} />
        </RoundedBox>

        {/* sleeping passenger */}
        <group ref={sleeper}>
          {/* torso */}
          <RoundedBox
            args={[0.46, 0.8, 0.36]}
            radius={0.14}
            smoothness={3}
            position={[-0.26, -0.12, 0.06]}
            rotation={[0, 0, 0.16]}
          >
            <meshStandardMaterial color="#3A4568" roughness={0.82} metalness={0.04} envMapIntensity={0.4} />
          </RoundedBox>
          {/* neck pillow */}
          <mesh position={[-0.34, 0.29, 0.08]} rotation={[1.2, 0, 0.2]}>
            <torusGeometry args={[0.13, 0.045, 12, 28]} />
            <meshStandardMaterial color={CREAM} roughness={0.85} metalness={0.02} envMapIntensity={0.35} />
          </mesh>
          {/* head, hair, closed eyes */}
          <mesh position={[-0.36, 0.46, 0.05]} rotation={[0, 0, 0.22]}>
            <sphereGeometry args={[0.16, 28, 20]} />
            <meshStandardMaterial color={PEACH} roughness={0.7} metalness={0.02} envMapIntensity={0.35} />
          </mesh>
          <mesh position={[-0.39, 0.55, 0.03]} scale={[1, 0.8, 1]}>
            <sphereGeometry args={[0.164, 24, 16]} />
            <meshStandardMaterial color="#191E38" roughness={0.85} metalness={0.05} envMapIntensity={0.3} />
          </mesh>
          <mesh position={[-0.42, 0.48, 0.192]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.055, 0.009, 0.008]} />
            <meshBasicMaterial color="#1A1A24" toneMapped={false} />
          </mesh>
          <mesh position={[-0.3, 0.47, 0.192]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.055, 0.009, 0.008]} />
            <meshBasicMaterial color="#1A1A24" toneMapped={false} />
          </mesh>
          {/* arm resting on the near armrest toward the phone */}
          <mesh position={[0.1, -0.19, 0.32]} rotation={[0, 0, -0.42]}>
            <boxGeometry args={[0.46, 0.13, 0.14]} />
            <meshStandardMaterial color="#3A4568" roughness={0.82} metalness={0.04} envMapIntensity={0.4} />
          </mesh>
          <mesh position={[0.3, -0.24, 0.44]}>
            <sphereGeometry args={[0.062, 18, 14]} />
            <meshStandardMaterial color={PEACH} roughness={0.7} metalness={0.02} envMapIntensity={0.35} />
          </mesh>
          {/* legs + blanket */}
          <RoundedBox
            args={[0.62, 0.2, 0.28]}
            radius={0.08}
            smoothness={3}
            position={[0.34, -0.49, 0.18]}
          >
            <meshStandardMaterial color="#26315A" roughness={0.85} metalness={0.03} envMapIntensity={0.3} />
          </RoundedBox>
          <RoundedBox
            args={[0.62, 0.19, 0.26]}
            radius={0.08}
            smoothness={3}
            position={[0.34, -0.49, -0.12]}
          >
            <meshStandardMaterial color="#26315A" roughness={0.85} metalness={0.03} envMapIntensity={0.3} />
          </RoundedBox>
          <RoundedBox
            args={[0.66, 0.13, 0.68]}
            radius={0.1}
            smoothness={3}
            position={[0.3, -0.4, 0.03]}
            rotation={[0, 0, -0.03]}
          >
            <meshStandardMaterial color="#2C3D79" roughness={0.9} metalness={0.02} envMapIntensity={0.25} />
          </RoundedBox>
        </group>

        {/* drifting zzz's */}
        <group ref={zz} position={[-0.42, 0.68, 0.16]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, i * 0.08, i * 0.012]} scale={0.3 + i * 0.12}>
              <planeGeometry args={[0.16, 0.16]} />
              <meshBasicMaterial map={zv} transparent opacity={0.4} toneMapped={false} depthWrite={false} />
            </mesh>
          ))}
        </group>

        {/* the phone — GPS arrow + pulsing geofence rings */}
        <group ref={phone} position={[0.5, -0.2, 0.52]} rotation={[-0.5, 0.02, -0.04]}>
          <mesh ref={phoneGlow} position={[0, 0, -0.03]}>
            <planeGeometry args={[0.8, 1.0]} />
            <meshBasicMaterial
              map={phoneHalo}
              transparent
              opacity={0.35}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <RoundedBox args={[0.2, 0.4, 0.02]} radius={0.03} smoothness={3}>
            <meshStandardMaterial color="#0A0E1B" roughness={0.35} metalness={0.6} envMapIntensity={0.9} />
          </RoundedBox>
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[0.175, 0.36]} />
            <meshBasicMaterial map={phoneScreen} toneMapped={false} />
          </mesh>
          {/* direction arrow — points along the route */}
          <mesh ref={arrow} position={[0, 0.03, 0.035]} rotation={[0, 0, -0.72]}>
            <coneGeometry args={[0.028, 0.09, 18]} />
            <meshBasicMaterial color={CYAN} toneMapped={false} />
          </mesh>
          {/* GPS ping rings */}
          <group ref={pulseRings}>
            {[0, 1].map((i) => (
              <mesh key={i} position={[0, -0.06, 0.03]}>
                <ringGeometry args={[0.085, 0.092, 40]} />
                <meshBasicMaterial
                  color={CYAN}
                  transparent
                  opacity={0.5}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* alarm clock on the fold-down table (the wake trigger) */}
        <group ref={clock} position={[1.2, -0.16, 0.3]} scale={0.72}>
          <mesh>
            <torusGeometry args={[0.27, 0.035, 12, 40]} />
            <meshBasicMaterial color="#2A3357" toneMapped={false} />
          </mesh>
          <mesh ref={clockFace} position={[0, 0, 0.01]}>
            <circleGeometry args={[0.26, 36]} />
            <meshBasicMaterial color={CREAM} toneMapped={false} />
          </mesh>
          <mesh position={[0.045, 0.012, 0.03]} rotation={[0, 0, 2.0]}>
            <boxGeometry args={[0.028, 0.13, 0.012]} />
            <meshBasicMaterial color="#20263E" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.065, 0.04]} rotation={[0, 0, Math.PI]}>
            <boxGeometry args={[0.02, 0.13, 0.012]} />
            <meshBasicMaterial color={CYAN} toneMapped={false} />
          </mesh>
          <mesh position={[-0.13, 0.28, 0]}>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshBasicMaterial color={ALARM} toneMapped={false} />
          </mesh>
          <mesh position={[0.13, 0.28, 0]}>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshBasicMaterial color={ALARM} toneMapped={false} />
          </mesh>
        </group>

        {/* destination pin + geofence ring, floating off the phone */}
        <group ref={pin} position={[0.5, 0.18, 0.4]}>
          <mesh rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.15, 20]} />
            <meshBasicMaterial color={CYAN} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.04, 16, 12]} />
            <meshBasicMaterial color={CYAN} toneMapped={false} />
          </mesh>
        </group>
        <mesh ref={pinRing} position={[0.5, 0.1, 0.36]}>
          <ringGeometry args={[0.3, 0.33, 40]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.4} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* saved-favourites heart */}
        <mesh ref={heartRef} position={[0.96, 0.02, 0.42]}>
          <planeGeometry args={[0.3, 0.27]} />
          <meshBasicMaterial map={heart} transparent toneMapped={false} depthWrite={false} />
        </mesh>

        {/* rail + flow shimmer under the carriage */}
        <mesh ref={arcRef} geometry={tubeGeo}>
          <meshBasicMaterial color={CYAN} transparent opacity={0.4} toneMapped={false} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <FlowChevron key={i} curve={CURVE} geo={chevGeo} offset={i / 3} />
        ))}
        <mesh ref={spark} position={[CURVE.getPoint(0.05).x, CURVE.getPoint(0.05).y, 0.09]}>
          <circleGeometry args={[0.045, 24]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
        </mesh>

        {/* locator rings share the pod's parallax transform, so they stay
            locked to the clock / board / phone when the pointer moves */}
        <HotspotRing
          color={CYAN}
          anchors={[
            [1.2, -0.16, 0.34, 0.46], // alarm clock — wake-up alarms
            [0.15, -1.12, 0.12, 1], // rail + spark — trip state machine
            [0.18, 1.47, -0.14, 0.45], // departure board — live VBB arrivals
            [0.5, 0.1, 0.36, 0.45], // GPS pin + rings — geofence
            [0.96, 0.02, 0.46, 0.34], // heart tile — offline favourites
          ]}
          feature={feature}
        />
      </group>

      {/* WAKE UP badge */}
      <mesh ref={badgeRef} position={[1.16, 0.98, 0.16]} scale={0.001}>
        <planeGeometry args={[0.88, 0.41]} />
        <meshBasicMaterial map={wake} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}


/* ================================================================= ring stage */
const STEP = (Math.PI * 2) / PROJECTS.length
const DEPTH = 6.0
const TILT = 0.42
const wrapPi = (x: number) => {
  const r = ((x % TAU) + TAU) % TAU
  return r > Math.PI ? r - TAU : r
}
const smoothstep = (a: number, b: number, x: number) => {
  const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}

/* how wide and tall each object is in its own units, to fit it into its hero tile */
const EXTENT = [
  { w: 3.3, h: 3.5 },
  { w: 4.5, h: 4.1 },
  { w: 3.9, h: 3.4 },
]

const MODELS = [JobFlowModel, CodokuModel, NapTripModel]
const pulseNow = () => scrollStore.modelPulse

/**
 * ProjectModels — the carousel ring. All three project objects stay mounted
 * and live; the fronted one drives `useUI.featuredIndex` (re-render on
 * integer change only), the focused one is lifted to the right of the DOM
 * detail panel while the rest recede.
 */
export function ProjectModels({ appear }: { appear: MutableRefObject<number> }) {
  const ring = useRef<THREE.Group>(null)
  const slots = useRef<Array<THREE.Group | null>>([null, null, null])
  const presence = useRef([1, 1, 1])
  const lastFeatured = useRef(-1)
  const hover = useRef(false)
  const bob = useRef(0)
  const focusK = useRef(0)
  const wasHero = useRef<boolean | null>(null)
  const lastPlays = useRef(0)
  const lift = useRef([0, 0, 0])
  const w = useMemo(() => new THREE.Vector3(), [])
  const sphere = useMemo(() => new THREE.Sphere(new THREE.Vector3(), 1), [])

  /* rect stores die with the stage so no stale hit zones linger */
  useEffect(
    () => () => {
      scrollStore.slotRects.forEach((r) => (r.ok = false))
    },
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const g = ring.current
    if (!g) return
    const ui = useUI.getState()
    const car = scrollStore.carousel
    const spin = scrollStore.modelSpin
    const focusing = ui.workFocusOpen && ui.workFocusIndex !== null
    const focusIdx = Math.min(PROJECTS.length - 1, Math.max(0, ui.workFocusIndex ?? 0))
    focusK.current = damp(focusK.current, focusing ? 1 : 0, 3.4, dt)
    const focus = focusK.current

    /* hero ⇄ ring: cut to the new place (`appear` restarts at the same moment) */
    const stage = scrollStore.heroStage
    const hero = stage.active

    /* something was played on an object: let it finish, even with motion off */
    const plays = scrollStore.modelPulse + scrollStore.modelAction.n
    playing = plays !== lastPlays.current ? 6 : Math.max(0, playing - dt)
    lastPlays.current = plays

    /* the DOM asked for a project: turn the ring the short way round */
    if (car.turnTo >= 0) {
      const base = -car.turnTo * STEP
      car.turnTo = -1
      car.spin = 0
      gsap.to(car, {
        angle: base - Math.round((base - car.angle) / TAU) * TAU,
        duration: reduced() ? 0 : 1.05,
        ease: 'power3.inOut',
        overwrite: true,
      })
    }
    if (car.dragging) gsap.killTweensOf(car)
    const cut = wasHero.current !== hero
    wasHero.current = hero

    /* turntable integration — idle drift, settle-snap (was the slab carousel) */
    if (!car.dragging && !hero) {
      const idle = car.interacted || reduced() ? 0 : 0.035
      car.spin = damp(car.spin, idle, 0.8, dt)
      const tweening = gsap.isTweening(car)
      if (!tweening && car.interacted && Math.abs(car.spin) < 0.06) {
        const snapped = Math.round(car.angle / STEP) * STEP
        car.angle = damp(car.angle, snapped, 2.2, dt)
      }
    }
    if (!hero) car.angle += car.spin * dt

    /* ring-wide pointer tilt + ambient breathing.
       portrait: lift the whole ring into the free upper half so the bottom
       context card never covers the objects (mobile bug) */
    const vwPortrait = scrollStore.viewport.width || window.innerWidth
    const vhPortrait = scrollStore.viewport.height || window.innerHeight
    /* Mirrors the focus layout switch in FeaturedWork: portrait-shaped
       viewports, plus narrow devices held upright, use the upper-band focus
       pose. Landscape phones keep the side-panel pose. */
    const portrait =
      vwPortrait / vhPortrait < 0.85 || (vwPortrait < 768 && vhPortrait > vwPortrait)
    const reduce = reduced()
    bob.current += dt * 0.6
    const p = scrollStore.pointerLerped
    g.rotation.x = damp(g.rotation.x, reduce ? 0 : -p.y * 0.035, 3, dt)
    g.position.y = damp(
      g.position.y,
      (reduce ? 0 : Math.sin(bob.current) * 0.03) + (portrait ? 0.55 : 0.04),
      3,
      dt,
    )

    /* camera framing */
    const cam = state.camera as THREE.PerspectiveCamera
    const camZ = Math.max(state.camera.position.z, 6)
    const halfW = Math.tan((cam.fov * Math.PI) / 360) * camZ * (cam.aspect || 1)
    const halfH = Math.tan((cam.fov * Math.PI) / 360) * camZ
    const vw = vwPortrait
    const vh = vhPortrait
    const fit = THREE.MathUtils.clamp((halfW * 0.8) / 2.55, 0.48, 1.05)
    const spreadX = THREE.MathUtils.clamp(halfW * 0.84, 4.6, 7.6)

    /* drag-rotate inertia + zoom (fed by FeaturedWork while in focus mode) */
    if (focus > 0.55) {
      spin.yaw += spin.yawVel * dt
      spin.pitch += spin.pitchVel * dt
      spin.pitch = THREE.MathUtils.clamp(spin.pitch, -0.55, 0.55)
      spin.yawVel = damp(spin.yawVel, 0, 2.4, dt)
      spin.pitchVel = damp(spin.pitchVel, 0, 2.4, dt)
    } else {
      spin.yaw = damp(spin.yaw, 0, 1.5, dt)
      spin.pitch = damp(spin.pitch, 0, 1.5, dt)
      spin.zoomTarget = damp(spin.zoomTarget, 1, 2, dt)
    }
    spin.zoom = damp(spin.zoom, spin.zoomTarget, 6, dt)

    /* section-exit choreography: objects shrink + drift apart as appear↓ */
    const out = 1 - Math.min(1, appear.current)
    const shrink = 0.4 + 0.6 * appear.current

    /* which object fronts the camera right now */
    let featured = 0
    let bestAbs = Infinity
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const phi = wrapPi(i * STEP + car.angle)
      const a = Math.abs(phi)
      if (a < bestAbs) {
        bestAbs = a
        featured = i
      }
    }
    if (featured !== lastFeatured.current) {
      lastFeatured.current = featured
      useUI.getState().setFeaturedIndex(featured)
    }

    /* per-object placement — focus pose vs cover-flow pose */
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const slot = slots.current[i]
      if (!slot) continue
      if (hero) {
        /* standing in its tile and scrolling away with it like any other part of
           the page: the DOM lays the tiles out and measures them */
        const tile = stage.tiles[i]
        if (!tile) {
          slot.visible = false
          continue
        }
        const perPx = (halfH * 2) / vh
        const up = (lift.current[i] = damp(lift.current[i], stage.hover === i ? 1 : 0, 8, dt))
        const size = Math.min((tile.w * perPx) / EXTENT[i].w, (tile.h * perPx) / EXTENT[i].h)
        const x = (tile.x + tile.w / 2 - vw / 2) * perPx
        const y = (vh / 2 - (tile.y + tile.h / 2 - scrollStore.scrollY)) * perPx
        const float = reduce ? 0 : Math.sin(bob.current * 1.1 + i * 2.1) * 0.03
        slot.position.set(
          cam.position.x + x,
          cam.position.y + y - g.position.y + float + up * size * 0.12,
          0,
        )
        slot.scale.setScalar(size * (1 + up * 0.06) * (0.85 + 0.15 * Math.min(1, appear.current)))
        slot.rotation.set(0, (reduce ? 0 : p.x * 0.12) - (i - 1) * 0.12 + up * 0.18, 0)
        slot.visible = appear.current > 0.05
        continue
      }
      if (cut) {
        slot.position.set((wrapPi(i * STEP + car.angle) / Math.PI) * spreadX, 0, -DEPTH)
        slot.scale.setScalar(0.001)
      }
      const isFocusSlot = focusing && i === focusIdx
      /* non-focused objects recede out of the frame while one is expanded */
      const wantPresence = focusing && i !== focusIdx ? 0 : 1
      presence.current[i] = damp(presence.current[i], wantPresence, wantPresence ? 2.8 : 7, dt)
      const pres = presence.current[i] * shrink

      if (isFocusSlot && focus > 0.001) {
        /* FOCUS — scale up + pan right of the detail panel (desktop) or
           into the upper half above the bottom sheet (portrait).
           portrait subtracts the ring's +0.55 group lift (keeps the
           world-space upper-half target) and drops a touch lower so the
           object clears the section heading. */
        const tx = portrait ? 0 : halfW * 0.36
        const ty = portrait ? halfH * 0.36 - 0.2 : -0.25
        const tz = 2.1
        /* portrait tablets have more band above the bottom sheet than phones,
           so let the focused object fill it without clipping the panel */
        const focusZoom = portrait ? (vwPortrait >= 700 ? 0.74 : 0.64) : 1.04
        const ts = fit * focusZoom * spin.zoom
        slot.position.set(
          damp(slot.position.x, tx, 3.4, dt),
          damp(slot.position.y, ty, 3.4, dt),
          damp(slot.position.z, tz, 3.4, dt),
        )
        slot.scale.setScalar(damp(slot.scale.x, ts * pres, 3.4, dt))
        /* showcase rotation: user drag-rotate + gentle pointer parallax */
        slot.rotation.y = damp(
          slot.rotation.y,
          spin.yaw + (reduce ? 0 : p.x * 0.06),
          4.5,
          dt,
        )
        slot.rotation.x = damp(slot.rotation.x, spin.pitch, 4.5, dt)
        slot.visible = pres > 0.012 && appear.current > 0.05
      } else {
        const phi = wrapPi(i * STEP + car.angle)
        const absPhi = Math.abs(phi)
        const n = absPhi / Math.PI
        const edgeFade = 1 - smoothstep(2.1, 2.9, absPhi)
        const front = 1 - Math.min(1, n * 3.4)
        /* pedestal sway for the fronted object (+hover presentation wobble),
           shelved objects keep still */
        const sway =
          front *
          (reduce
            ? 0
            : 0.06 * Math.sin(bob.current * 0.7 + i * 1.7) +
              (hover.current && i === featured ? 0.05 * Math.sin(bob.current * 1.7) : 0))
        const ts = fit * (0.94 + (1 - n) * 0.1)
        slot.position.set(
          damp(slot.position.x, (phi / Math.PI) * spreadX * (1 + out * 1.1), 7, dt),
          damp(slot.position.y, reduce ? 0 : Math.sin(bob.current * 1.25 + i * 2.3) * 0.05, 6, dt),
          damp(slot.position.z, -DEPTH * Math.pow(Math.sin((n * Math.PI) / 2), 1.2), 5, dt),
        )
        slot.scale.setScalar(damp(slot.scale.x, ts * pres, 5, dt))
        slot.rotation.y = damp(slot.rotation.y, -phi * TILT + sway, 4.5, dt)
        slot.rotation.x = damp(slot.rotation.x, reduce ? 0 : -p.y * 0.03, 4, dt)
        slot.visible = pres > 0.012 && edgeFade > 0.02 && appear.current > 0.05
      }
    }

    /* per-frame raycast + screen-space hit circles for the DOM layer */
    const ray = state.raycaster
    ray.setFromCamera(scrollStore.pointer as THREE.Vector2, cam)
    let over = false
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const slot = slots.current[i]
      const rect = scrollStore.slotRects[i]
      rect.ok = false
      if (!slot || !slot.visible || hero) continue
      slot.getWorldPosition(w)
      const dist = Math.max(cam.position.distanceTo(w), 0.001)
      /* only the object the user can sensibly act on raycasts: the fronted
         object while browsing, the expanded one while in focus */
      const primary = focusing ? i === focusIdx : i === featured
      if (primary && !car.dragging) {
        sphere.center.copy(w)
        sphere.radius = HIT_R[i] * slot.scale.x
        over = ray.ray.intersectsSphere(sphere) || over
      }
      w.project(cam)
      rect.x = (w.x * 0.5 + 0.5) * vw
      rect.y = (1 - (w.y * 0.5 + 0.5)) * vh
      const pxPerUnit = vh / (2 * Math.tan((cam.fov * Math.PI) / 360) * dist)
      rect.r = Math.max(HIT_R[i] * slot.scale.x * pxPerUnit, 40)
      rect.ok = true
    }

    if (over !== hover.current) {
      hover.current = over
      if (over) playCue('model')
      useUI.getState().setModelHover(over)
    }
  })

  return (
    <group ref={ring}>
      {PROJECTS.map((p, i) => {
        const Model = MODELS[i]
        return (
          <group
            key={p.id}
            ref={(r) => {
              slots.current[i] = r
            }}
          >
            <Model
              hovering={hover}
              pulse={pulseNow}
              feature={() =>
                useUI.getState().workFocusOpen && useUI.getState().workFocusIndex === i
                  ? (scrollStore.hotspot ?? -1)
                  : -1
              }
            />
          </group>
        )
      })}
    </group>
  )
}
