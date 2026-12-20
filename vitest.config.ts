import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'packages/*/tests/**/*.test.ts',
      'services/*/tests/**/*.test.ts',
      'workers/*/tests/**/*.test.ts',
    ],
    clearMocks: true,
    restoreMocks: true,
  },
});
