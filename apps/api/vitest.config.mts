import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['src/**/*.test.ts'], setupFiles: ['test/env.ts'] } },
      {
        test: {
          name: 'e2e',
          include: ['test/**/*.e2e.ts'],
          globalSetup: ['test/global-setup.ts'],
          setupFiles: ['test/env.ts'],
          testTimeout: 30_000,
          hookTimeout: 60_000,
          maxWorkers: 4,
          // Vitest exige un turno propio cuando el número de procesos es distinto.
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
