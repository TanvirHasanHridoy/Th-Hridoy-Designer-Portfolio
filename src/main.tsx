import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import '@fontsource-variable/syne'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './styles/index.css'
import App from './App'
import { onReducedMotionChange } from './utils/motion'

/* prefers-reduced-motion: every gsap tween still reaches its end state, it just
   gets there immediately (the ticker that drives scrolling is unaffected) */
onReducedMotionChange((reduced) => {
  gsap.globalTimeline.timeScale(reduced ? 1000 : 1)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
