import { defineConfig, devices } from '@playwright/test';

const ADMIN_URL = process.env['ADMIN_URL'] ?? 'http://localhost:5173';
const LIFF_URL = process.env['LIFF_URL'] ?? 'http://localhost:5174';
const API_URL = process.env['API_URL'] ?? 'http://localhost:8787';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: ADMIN_URL,
    trace: 'on-first-retry'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The three dev servers are started by `pnpm dev` (or CI) before this runs.
  // Playwright only waits for them.
  webServer: [
    {
      command: 'pnpm --filter @prison-hq/api dev',
      url: `${API_URL}/health`,
      reuseExistingServer: true,
      timeout: 120_000
    },
    {
      command: 'pnpm --filter @prison-hq/admin dev',
      url: ADMIN_URL,
      reuseExistingServer: true,
      timeout: 120_000
    },
    {
      command: 'pnpm --filter @prison-hq/liff dev',
      url: LIFF_URL,
      reuseExistingServer: true,
      timeout: 120_000
    }
  ]
});
