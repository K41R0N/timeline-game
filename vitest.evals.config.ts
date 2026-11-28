import { defineConfig } from 'vitest/config';
import path from 'node:path';

/** The browser UX eval; `npm run eval` runs it against a production server it starts. */
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  test: {
    environment: 'node',
    include: ['evals/**/*.eval.ts'],
    testTimeout: 15 * 60 * 1000,
  },
});
