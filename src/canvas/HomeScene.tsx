import { useUI } from '../store/store'
import Stage from './Stage'
import { WorkCarousel } from './WorkCarousel'

/** Home: the project objects in the hero tiles and in the ring below. */
export default function HomeScene() {
  /* the other sections have nothing 3D to show */
  const needed = useUI(
    (s) => s.carouselActive || s.currentSection === '#hero' || s.currentSection === '#work',
  )
  return (
    <Stage needed={needed}>
      <WorkCarousel />
    </Stage>
  )
}
