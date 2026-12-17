import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Im Dev-Modus läuft die API daneben mit `npm run dev:api`.
const api = { '/api': 'http://localhost:8787' }

export default defineConfig({
  server: { proxy: api },
  preview: { proxy: api },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Stricken',
        short_name: 'Stricken',
        lang: 'de',
        display: 'standalone',
        theme_color: '#fdf3f5',
        background_color: '#fdf3f5',
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom', setupFiles: ['./src/testing/setup.ts'] },
})
