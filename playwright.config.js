import { defineConfig, devices } from '@playwright/test';

// Local: levanta tests/server.mjs con las cabeceras de netlify.toml.
// Producción: BASE_URL=https://linky-sifrah.netlify.app npm test
// CHROMIUM_PATH: usar un Chromium ya instalado en vez del de Playwright.
const remoto = process.env.BASE_URL;
const puerto = process.env.PORT || 4273;

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: remoto || `http://localhost:${puerto}`,
    viewport: { width: 1440, height: 1000 },
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    permissions: ['clipboard-read', 'clipboard-write'],
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [{ name: 'chromium' }],
  webServer: remoto ? undefined : { command: 'node tests/server.mjs', env: { PORT: String(puerto) }, url: `http://localhost:${puerto}/`, reuseExistingServer: false },
});
