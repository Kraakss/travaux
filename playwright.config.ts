// Tests de parcours (navigateur) : npm run e2e. Ils tournent sur la version construite (service worker compris).
import { defineConfig } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}/travaux/`,
    // Chrome installé sur le PC (pas de téléchargement) ; sinon : npx playwright install chromium et retirer cette ligne
    channel: 'chrome',
    locale: 'fr-FR',
    serviceWorkers: 'allow',
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/travaux/`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
