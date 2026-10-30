import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    globalSetup: './tests/e2e/global-setup.ts',
    fileParallelism: false,
    include: ['tests/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
      },
      include: [
        'src/server/**/*.ts',
        'src/shared/**/*.ts',
      ],
      exclude: [
        'src/**/*.d.ts',
        'src/server/index.ts',
        'src/server/db/seed-data.ts',
      ],
    },
    testTimeout: 15000,
  },
});
