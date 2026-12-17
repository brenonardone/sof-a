import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// No GitHub Pages o site fica em https://<usuario>.github.io/<repositorio>/.
// O workflow de deploy define BASE_PATH=/<repositorio>/.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
  build: { target: 'es2022' },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Sofía — estudo de xadrez',
        short_name: 'Sofía',
        description: 'Aberturas e táticas de xadrez: prático, acessível e gratuito. Funciona offline.',
        lang: 'pt-BR',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f4efe6',
        theme_color: '#5b6b3a',
        categories: ['education', 'games'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Pré-cache de tudo (inclusive os puzzles) para funcionar 100% offline.
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'],
        // O Stockfish (1,8 MB) não entra no precache: vai para o cache no primeiro uso.
        globIgnores: ['**/stockfish/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/stockfish/'),
            handler: 'CacheFirst',
            options: { cacheName: 'stockfish', expiration: { maxEntries: 4 } },
          },
        ],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Assume o controle da página já na primeira visita (offline imediato).
        clientsClaim: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
      reporter: ['text-summary', 'text', 'html'],
      // Meta do projeto: lógica central acima de 80%. O CI falha se cair.
      thresholds: { statements: 85, lines: 85, functions: 80, branches: 75 },
    },
  },
});
