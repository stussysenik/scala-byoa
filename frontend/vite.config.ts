import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import UnoCSS from 'unocss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [UnoCSS(), react()],
  server: {
    proxy: {
      // Play backend in dev — same-origin /api, no CORS dance.
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:9000',
        changeOrigin: true,
      },
    },
  },
})
