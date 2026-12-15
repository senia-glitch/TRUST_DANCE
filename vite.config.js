import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// API requests go to the FastAPI backend (backend/, port 8010) through the dev server.
const apiTarget = process.env.TRUSTDANS_API_URL || 'http://127.0.0.1:8010'

// Public path of the built site: '/' by default, '/trustdans/' when it shares a domain with another site.
const basePath = process.env.TRUSTDANS_BASE_PATH || '/'
if (!/^\/([\w-]+\/)*$/.test(basePath)) {
  throw new Error(`TRUSTDANS_BASE_PATH must look like / or /name/, got ${basePath}`)
}

export default defineConfig({
  base: basePath,
  plugins: [vue()],
  server: { proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
  preview: { proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
})
