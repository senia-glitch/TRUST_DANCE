import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// API requests go to the FastAPI backend (backend/, port 8010) through the dev server.
const apiTarget = process.env.TRUSTDANS_API_URL || 'http://127.0.0.1:8010'

export default defineConfig({
  plugins: [vue()],
  server: { proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
  preview: { proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
})
