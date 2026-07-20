import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['list']],
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
  },

  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'chromium-mobile-360', use: { ...devices['Pixel 5'], viewport: { width: 360, height: 640 } } },
    { name: 'chromium-mobile-375', use: { ...devices['iPhone SE'], viewport: { width: 375, height: 667 } } },
    { name: 'chromium-mobile-414', use: { ...devices['iPhone 14 Pro Max'], viewport: { width: 414, height: 896 } } },
    { name: 'chromium-tablet-768', use: { ...devices['iPad Mini'], viewport: { width: 768, height: 1024 } } },
  ],

  webServer: process.env.CI
    ? { command: 'pnpm preview', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 120_000 }
    : undefined,
});
