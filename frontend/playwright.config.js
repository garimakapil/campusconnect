import { defineConfig, devices } from '@playwright/test'
import { randomBytes } from 'node:crypto'

process.env.CAMPUSCONNECT_QA_PASSWORD ||= randomBytes(32).toString('base64url')

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:5178', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { command: 'node scripts/qa-backend.mjs', url: 'http://127.0.0.1:8009/api/v1/health/', reuseExistingServer: false, timeout: 120000 },
    { command: 'npm run dev -- --host 127.0.0.1 --port 5178 --strictPort', url: 'http://127.0.0.1:5178',
      env: { VITE_API_BASE_URL: 'http://127.0.0.1:8009/api/v1' }, reuseExistingServer: false, timeout: 120000 },
  ],
})
