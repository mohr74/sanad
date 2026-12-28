import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/sanad/dist/' : '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('./app.html', import.meta.url)),
      },
    },
  },
})
