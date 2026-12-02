import { defineConfig } from '@playwright/test';
const port = Number(process.env.E2E_PORT ?? 4420);
export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  workers: 1,
  reporter: [['list'], ['junit', { outputFile: '../../.reports/e2e.xml' }]],
  use: { baseURL: `http://127.0.0.1:${port}`, viewport: { width: 1280, height: 860 } },
  webServer: { command: `node --no-warnings test/e2e/serve.ts`, cwd: '../..', url: `http://127.0.0.1:${port}/health`, env: { PORT: String(port), TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? '' }, reuseExistingServer: false, timeout: 120_000, stdout: 'pipe' },
});
