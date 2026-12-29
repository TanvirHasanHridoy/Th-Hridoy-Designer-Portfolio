import { create } from 'zustand'

interface UIState {
  /** WebGL could not start — the page shows pictures of the objects instead */
  sceneFailed: boolean
  setSceneFailed: (v: boolean) => void

  /** the 3D objects are on screen, so the pictures standing in for them can go */
  sceneReady: boolean
  setSceneReady: (v: boolean) => void

  menuOpen: boolean
  setMenuOpen: (v: boolean) => void

  soundOn: boolean
  setSoundOn: (v: boolean) => void

  /** Anchor of the home section in view (e.g. '#work') — marks the current nav link */
  currentSection: string
  setCurrentSection: (v: string) => void

  /** Work-carousel turntable should be visible (work section on screen) */
  carouselActive: boolean
  setCarouselActive: (v: boolean) => void

  /** Which project object currently faces the camera (0..2, set from the canvas) */
  featuredIndex: number
  setFeaturedIndex: (v: number) => void

  /** Pointer is over the interactive 3D project model (canvas → DOM cursor) */
  modelHover: boolean
  setModelHover: (v: boolean) => void

  /** Focus mode: detail panel expanded for the featured project */
  workFocusOpen: boolean

  /** Which project object is expanded in focus mode (null while closed) —
      decoupled from featuredIndex so tapping a side object can expand the
      project the user actually clicked, even while the ring still has to
      tween it to the front */
  workFocusIndex: number | null
  /** Expand project `i`: opens focus mode and expands that object */
  openFocus: (i: number) => void
  /** Leave focus mode (object docks back into the ring) */
  closeFocus: () => void
}

export const useUI = create<UIState>((set) => ({
  sceneFailed: false,
  setSceneFailed: (v) => set({ sceneFailed: v }),

  sceneReady: false,
  setSceneReady: (v) => set((s) => (s.sceneReady === v ? s : { sceneReady: v })),

  menuOpen: false,
  setMenuOpen: (v) => set({ menuOpen: v }),

  soundOn: false,
  setSoundOn: (v) => set({ soundOn: v }),

  currentSection: '#hero',
  setCurrentSection: (v) => set((s) => (s.currentSection === v ? s : { currentSection: v })),

  carouselActive: false,
  setCarouselActive: (v) => set((s) => (s.carouselActive === v ? s : { carouselActive: v })),

  featuredIndex: 0,
  setFeaturedIndex: (v) => set((s) => (s.featuredIndex === v ? s : { featuredIndex: v })),

  modelHover: false,
  setModelHover: (v) => set((s) => (s.modelHover === v ? s : { modelHover: v })),

  workFocusOpen: false,
  workFocusIndex: null,
  openFocus: (i) =>
    set((s) =>
      s.workFocusOpen && s.workFocusIndex === i ? s : { workFocusIndex: i, workFocusOpen: true },
    ),
  closeFocus: () =>
    set((s) => (s.workFocusOpen ? { workFocusOpen: false, workFocusIndex: null } : s)),
}))

/* DEV ONLY: console access for browser QA */
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__useUI = useUI
  void import('./scrollStore').then((m) => {
    ;(window as unknown as Record<string, unknown>).__scrollStore = m.scrollStore
  })
}
