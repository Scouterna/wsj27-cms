import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // Every file that calls getPayload pushes the schema in dev mode, and two
    // doing it at once race to create the same tables ("relation … already
    // exists"). One file at a time; the suite takes seconds either way.
    fileParallelism: false,
  },
})
