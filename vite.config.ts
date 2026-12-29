import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  /* files dropped into src/media (see src/data/media.ts) */
  assetsInclude: ['**/*.apk', '**/*.vtt'],
  build: {
    target: 'esnext',
    manifest: !isSsrBuild, // read by scripts/prerender.mjs, then deleted
    copyPublicDir: !isSsrBuild,
    chunkSizeWarningLimit: 2400, // the physics engine is one WebAssembly file
    rollupOptions: {
      output: isSsrBuild
        ? {}
        : {
            manualChunks(id: string) {
              /* shared helpers must not end up in a big chunk, or every page loads it */
              if (id.startsWith('\0') || id.includes('vite/')) return 'react'
              if (!id.includes('node_modules')) return undefined
              if (id.includes('rapier')) return 'rapier' // Lab only
              if (/node_modules\/(three|postprocessing|@react-three\/fiber|its-fine|react-use-measure|suspend-react)\//.test(id)) return 'three'
              if (/node_modules\/(react|react-dom|scheduler|zustand|use-sync-external-store)\//.test(id)) return 'react'
              return undefined
            },
          },
    },
  },
}))
