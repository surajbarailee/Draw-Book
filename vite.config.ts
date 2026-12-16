import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the app from /<repo-name>/. The deploy workflow sets
  // BASE_PATH; local dev and preview use the root.
  base: process.env.BASE_PATH ?? '/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
