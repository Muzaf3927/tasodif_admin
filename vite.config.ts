import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// В разработке API бэкенда проксируется, чтобы не возиться с CORS.
const BACKEND = process.env.TASODIF_API ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: BACKEND, changeOrigin: true },
      '/storage': { target: BACKEND, changeOrigin: true },
    },
  },
})
