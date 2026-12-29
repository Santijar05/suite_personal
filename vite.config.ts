import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/suite_personal/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-192.svg', 'pwa-512.svg', 'pwa-192.png', 'pwa-512.png', 'apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,png}'],
        navigateFallback: '/suite_personal/index.html',
      },
      manifest: {
        name: 'Suite personal',
        short_name: 'Suite',
        description: 'Cinco herramientas personales que viven en tu dispositivo.',
        lang: 'es',
        start_url: '/suite_personal/',
        scope: '/suite_personal/',
        display: 'standalone',
        background_color: '#FAFAF7',
        theme_color: '#2F5BEA',
        icons: [
          { src: '/suite_personal/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/suite_personal/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
