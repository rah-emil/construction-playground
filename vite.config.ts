import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Relative base: the static build works from any sub-path, including GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Fixed ports: Vite's defaults often belong to other local projects. Fail instead of taking a random one.
  server: { port: 5180, strictPort: true },
  preview: { port: 4188, strictPort: true },
  optimizeDeps: { exclude: ['@babylonjs/havok'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      treeshake: {
        // Data modules only export. Without this an entry file (`@/catalog`) pulls everything it re-exports into the
        // first chunk, also what a single lazy screen needs.
        moduleSideEffects: [
          { test: /\/src\/(catalog|education|environment)\/.*\.(ts|json)$/, sideEffects: false },
        ],
      },
    },
  },
  test: { environment: 'happy-dom', include: ['tests/{unit,integration}/**/*.test.ts'] },
})
