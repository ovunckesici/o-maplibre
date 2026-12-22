import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index' },
    // Keep the worker URL for the app's Vite build instead of inlining it in the library.
    rolldownOptions: {
      external: [
        'vue',
        'maplibre-gl',
        'maplibre-gl/dist/maplibre-gl-worker.mjs?url',
        '@geoman-io/maplibre-geoman-free',
      ],
    },
  },
})
