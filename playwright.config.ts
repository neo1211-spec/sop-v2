import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: process.env.CI ? 'https://checklist-app-pi-gray.vercel.app' : 'http://localhost:3456',
    screenshot: 'only-on-failure',
  },
  webServer: process.env.CI ? undefined : {
    command: 'npm run dev -- -p 3456',
    port: 3456,
    reuseExistingServer: true,
  },
});
