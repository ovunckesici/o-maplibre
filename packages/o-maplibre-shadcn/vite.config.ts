import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite-plus'
import { dependencies, peerDependencies } from './package.json'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@/registry/new-york/ui': fileURLToPath(new URL('./src/components/ui', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    conditions: ['omap-source', ...defaultClientConditions],
  },
  test: { environment: 'jsdom' },
  build: {
    copyPublicDir: false,
    cssCodeSplit: false,
    lib: {
      cssFileName: 'style',
      entry: { index: 'src/index.ts' },
      formats: ['es'],
    },
    rolldownOptions: { external: Object.keys({ ...dependencies, ...peerDependencies }) },
  },
})
