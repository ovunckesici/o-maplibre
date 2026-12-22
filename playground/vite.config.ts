import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite-plus'

export default defineConfig(({ command }) => ({
  plugins: [vue(), tailwindcss()],
  publicDir: fileURLToPath(new URL('../packages/o-maplibre-shadcn/public', import.meta.url)),
  resolve: {
    alias: {
      '@/registry/new-york/ui': fileURLToPath(
        new URL('../packages/o-maplibre-shadcn/src/components/ui', import.meta.url),
      ),
      '@/lib/utils': fileURLToPath(
        new URL('../packages/o-maplibre-shadcn/src/lib/utils.ts', import.meta.url),
      ),
    },
    // Follow package sources during development, test their public dist entry points on build.
    conditions: command === 'serve' ? ['omap-source', ...defaultClientConditions] : undefined,
    dedupe: ['vue', 'maplibre-gl'],
  },
}))
