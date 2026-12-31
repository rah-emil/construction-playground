import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 4188)
/** Another build than `dist`, for a run beside other work. */
const DIST = process.env.E2E_DIST ? ` --outDir ${process.env.E2E_DIST}` : ''
/** The scene needs WebGL 2: the GPU on a Mac, the software renderer on a Linux runner without one. */
const GL_ARGS = {
  darwin: ['--use-angle=metal', '--ignore-gpu-blocklist'],
  linux: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
}
const glArgs = GL_ARGS[process.platform as keyof typeof GL_ARGS] ?? ['--ignore-gpu-blocklist']
/** Software rendering is several times slower. */
const SLOW = process.platform === 'linux'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: SLOW ? 180_000 : 60_000,
  expect: { timeout: SLOW ? 30_000 : 5_000 },
  fullyParallel: true,
  workers: SLOW ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    launchOptions: { args: glArgs },
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort --bypass-lock${DIST}`,
    url: `http://localhost:${PORT}`,
    // --bypass-lock: a preview of the same build on another port does not disturb the tests.
    // A server that already listens may be another project: fail instead of testing it.
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
