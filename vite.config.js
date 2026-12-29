import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const buildId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/sanad/dist/' : '/',
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  plugins: [
    react(),
    {
      name: 'emit-build-version',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ build: buildId }),
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('./app.html', import.meta.url)),
      },
    },
  },
})
