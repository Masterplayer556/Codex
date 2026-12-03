import { defineConfig, devices } from '@playwright/test'

// End-to-End-Tests (take-my-usage I18) gegen den fertigen Build (vite preview), Chromium und WebKit (iPhone).
// Lokal: npm run build && npm run e2e   (nur Chromium: npm run e2e -- --project=chromium)
const PORT = 4180

export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    trace: 'off',
    locale: 'de-CH',
    serviceWorkers: 'allow',
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 7'],
        // Vorinstallierter Browser in Cloud-Umgebungen
        ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
      },
    },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
})
