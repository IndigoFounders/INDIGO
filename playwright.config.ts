import { defineConfig, devices } from '@playwright/test';

// En CI contra una preview de Vercel: BASE_URL=https://... npm run test:e2e
const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
// Opcional: un Chromium ya instalado (p. ej. en entornos sin `playwright install`).
const executablePath = process.env.PW_CHROMIUM_PATH;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'off', ...(executablePath && { launchOptions: { executablePath } }) },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  ...(!process.env.BASE_URL && {
    webServer: {
      command: 'npx astro dev --host 127.0.0.1 --port 4321 --ignore-lock',
      url: `${baseURL}/es/`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  }),
});
