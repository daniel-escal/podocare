import { defineConfig } from '@playwright/test';

/** Necesita la base de datos, la API y la web en marcha con los datos de demostración. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  workers: 2,
  reporter: 'list',
  outputDir: '.data/playwright',
  use: {
    baseURL: process.env.WEB_URL ?? 'http://localhost:5180',
    channel: 'chrome',
    actionTimeout: 6_000,
    locale: 'es-ES',
    screenshot: 'only-on-failure',
  },
});
