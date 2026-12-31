import { defineConfig } from '@playwright/test'
import base from './playwright.config'
// Dua pemain sungguhan di dua konteks browser, dengan emulator Firebase.
export default defineConfig({ ...base, testDir: 'tests/online', workers: 3, timeout: 150000, use: { ...base.use, baseURL: 'http://localhost:5201', actionTimeout: 15000 }, webServer: { command: 'npx vite --mode emulator --port 5201 --strictPort', url: 'http://localhost:5201', reuseExistingServer: true } })
