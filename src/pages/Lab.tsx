import { useEffect } from 'react'
import CustomCursor from '../components/cursor/CustomCursor'
import Shell from '../components/layout/Shell'
import Scene from '../components/ui/Scene'
import { useAmbientAudio } from '../hooks/useAmbientAudio'
import { useHoverSounds } from '../hooks/useHoverSounds'
import { useSmoothScroll } from '../hooks/useSmoothScroll'
import LabSection from '../sections/Lab'
import { scrollStore } from '../store/scrollStore'
import { useUI } from '../store/store'

const loadScene = () => import('../canvas/LabScene')

export default function Lab() {
  useSmoothScroll(false)
  useAmbientAudio(useUI((s) => s.soundOn))
  useHoverSounds()
  useEffect(() => {
    scrollStore.activeSection = 3
  }, [])
  return (
    <Shell scene={<Scene load={loadScene} />}>
      <CustomCursor />
      <LabSection />
    </Shell>
  )
}
