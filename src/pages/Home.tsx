import CustomCursor from '../components/cursor/CustomCursor'
import Shell from '../components/layout/Shell'
import { useSectionTracking } from '../hooks/useSectionTracking'
import { useSmoothScroll } from '../hooks/useSmoothScroll'
import About from '../sections/About'
import Contact from '../sections/Contact'
import FeaturedWork from '../sections/FeaturedWork'
import Hero from '../sections/Hero'
import Scene from '../components/ui/Scene'

const loadScene = () => import('../canvas/HomeScene')

export default function Home() {
  useSmoothScroll()
  useSectionTracking()
  return (
    <Shell scene={<Scene load={loadScene} />}>
      <CustomCursor />
      <Hero />
      <FeaturedWork />
      <About />
      <Contact />
    </Shell>
  )
}
