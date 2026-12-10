/**
 * Browser smoke tests (e2e/*.e2e.ts): take each survey, open its results and
 * download the PDF, against the built site. Run after a build:
 *
 *   npm run build && npm run test:e2e
 *
 * Files end in .e2e.ts so Vitest (unit tests) doesn't pick them up.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run preview -- --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    // When Astro detects an AI coding agent, `astro preview` starts the
    // server in the background and exits at once, which Playwright reads as
    // "exited early". This variable makes Astro skip that detection and run
    // in the foreground. It is internal to Astro, not documented: if a future
    // Astro renames it, these tests fail that same way under an agent, and
    // the check in node_modules/astro/dist/cli/preview/index.js shows the new
    // name. It has no effect in CI or a normal terminal.
    env: { ASTRO_PREVIEW_BACKGROUND: '1' },
  },
});
