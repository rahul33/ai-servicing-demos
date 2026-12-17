const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  timeout: 90000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  use: {
    channel: 'chrome',
    headless: true,
    launchOptions: { args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] },
  },
  webServer: {
    command: 'python3 -m http.server 8765 --bind 127.0.0.1',
    port: 8765,
    reuseExistingServer: true,
    timeout: 20000,
  },
});
