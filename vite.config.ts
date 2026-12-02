/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const BASE = '/travaux/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      // « prompt » : bandeau « Mise à jour disponible » (src/ui/Alertes.tsx), jamais de rechargement pendant une saisie
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Travaux',
        short_name: 'Travaux',
        description: 'Calcul des matériaux et du budget de vos travaux',
        lang: 'fr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        // identité : graphite chaud (écran de lancement) et icône jaune chantier #FFC21A ; barre du navigateur : index.html
        background_color: '#1c1a17',
        theme_color: '#1c1a17',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallback: BASE + 'index.html',
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
})
