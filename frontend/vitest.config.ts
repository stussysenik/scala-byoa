import { defineConfig } from 'vitest/config'

// The machine and the Scala.js bridge are pure — no DOM needed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
