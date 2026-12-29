const { defineConfig, devices } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:4173/elgabla--store/';

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }]
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10000
  },
  projects: [
    { name: 'Chrome', use: { ...devices['Desktop Chrome'], browserName: 'chromium' } },
    { name: 'Edge-Chromium-profile', use: { ...devices['Desktop Edge'], browserName: 'chromium' } },
    { name: 'Android-Chrome', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
    { name: 'iOS-Safari-WebKit', use: { ...devices['iPhone 13'], browserName: 'webkit' } }
  ],
  webServer: {
    command: 'mkdir -p /tmp/elgabla-pages-preview && ln -sfn "$PWD" /tmp/elgabla-pages-preview/elgabla--store && python3 -m http.server 4173 --bind 127.0.0.1 --directory /tmp/elgabla-pages-preview',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
