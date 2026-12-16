import { defineConfig } from 'vitest/config';

// No GitHub Pages o site fica em https://<usuario>.github.io/<repositorio>/.
// O workflow de deploy define BASE_PATH=/<repositorio>/.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  build: { target: 'es2022' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
