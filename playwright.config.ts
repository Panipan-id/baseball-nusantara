import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60000, fullyParallel: true, workers: 4, reporter: 'list',
  use: { baseURL: 'http://localhost:5202' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'ponsel', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  ],
  webServer: { command: 'npx vite --mode luring --port 5202 --strictPort', url: 'http://localhost:5202', reuseExistingServer: true },
})
