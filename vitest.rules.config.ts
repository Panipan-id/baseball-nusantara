import { defineConfig } from 'vitest/config'
// Tes aturan basis data, dijalankan di dalam emulator lewat `npm run test:online`.
export default defineConfig({ test: { include: ['tests/online/*.rules.ts'], testTimeout: 20000, fileParallelism: false } })
