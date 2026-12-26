import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'db', include: ['tests/db/**/*.test.ts'], hookTimeout: 30_000 } },
    ],
  },
})
