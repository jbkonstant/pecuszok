import { defineConfig } from '@playwright/test';

const baza = `http://localhost:4399${(process.env.BASE || '').replace(/\/$/, '')}/`;
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000, // galeria 3D bez karty graficznej rysuje się wolno
  expect: { timeout: 30_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: baza, channel: 'chrome', trace: 'retain-on-failure', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  projects: [
    { name: 'komputer', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'telefon', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: { command: 'npm run preview -- --port 4399 --ignore-lock', url: baza, reuseExistingServer: false },
});
