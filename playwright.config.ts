import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4173/solitaire-collection/',
    trace: 'on-first-retry',
  },
  projects: Array.of(
    {
      name: 'Desktop Chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'Desktop Firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'Desktop WebKit (Safari)',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'Mobile Touch (iPhone)',
      use: { ...devices['iPhone 13'] },
    }
  ),
  webServer: {
    command: 'npm run preview -- --port 4173',
    url: 'http://localhost:4173/solitaire-collection/',
    reuseExistingServer: !process.env.CI,
  },
});
