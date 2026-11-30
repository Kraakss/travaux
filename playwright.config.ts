// Tests de parcours (navigateur) : npm run e2e. Ils tournent sur la version construite (service worker compris).
import { defineConfig } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: 'list',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: `http://localhost:${PORT}/travaux/`,
    // PC : Chrome installé (pas de téléchargement) ; GitHub Actions (CI) : Chromium de Playwright, installé par le workflow
    channel: process.env.CI ? undefined : 'chrome',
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
