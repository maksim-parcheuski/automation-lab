import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  forbidOnly: true,
  timeout: 10000,
  expect: { timeout: 1500 },
  use: { baseURL, browserName: 'chromium' },
  webServer: {
    command: 'node shop/server.js',
    url: baseURL,
    reuseExistingServer: false,
  },
});
