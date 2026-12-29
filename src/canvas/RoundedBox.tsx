import { useEffect, useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type Props = Omit<ThreeElements['mesh'], 'args'> & {
  /** width, height, depth */
  args: [number, number, number]
  radius: number
  smoothness: number
}

/** a box with rounded edges; the material goes in as a child */
export function RoundedBox({ args: [w, h, d], radius, smoothness, children, ...mesh }: Props) {
  const geometry = useMemo(
    () => new RoundedBoxGeometry(w, h, d, smoothness, radius),
    [w, h, d, smoothness, radius],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} {...mesh}>
      {children}
    </mesh>
  )
}
