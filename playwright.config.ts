import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 4188)

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    launchOptions: { args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    // --bypass-lock: a preview of the same build on another port does not disturb the tests.
    // A server that already listens may be another project: fail instead of testing it.
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
