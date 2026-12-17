#!/usr/bin/env node
/**
 * Mede o tamanho do build (dist/) e falha se o carregamento inicial passar do orçamento.
 * Uso: npm run build && node scripts/bundle-size.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

// Orçamento do carregamento inicial (index.html + JS e CSS de entrada), em kB gzip.
const BUDGET_INITIAL_KB = 32;

const dir = 'dist/assets';
const files = readdirSync(dir).filter((f) => /\.(js|css)$/.test(f));
const gz = (f) => gzipSync(readFileSync(join(dir, f))).length / 1024;
const html = readFileSync('dist/index.html', 'utf8');
const entry = files.filter((f) => html.includes(f));
const rows = files.map((f) => ({ f, raw: statSync(join(dir, f)).size / 1024, gz: gz(f) })).sort((a, b) => b.gz - a.gz);

const initial = entry.reduce((n, f) => n + gz(f), 0) + gzipSync(html).length / 1024;
const total = rows.reduce((n, r) => n + r.gz, 0);
console.log('Maiores arquivos (kB):');
for (const r of rows.slice(0, 12)) console.log(`  ${r.f.padEnd(42)} ${r.raw.toFixed(1).padStart(7)}  gzip ${r.gz.toFixed(1).padStart(6)}`);
console.log(`\nCarregamento inicial: ${initial.toFixed(1)} kB gzip (orçamento ${BUDGET_INITIAL_KB} kB): ${entry.join(', ')}`);
console.log(`Total JS+CSS: ${total.toFixed(1)} kB gzip em ${rows.length} arquivos`);
if (initial > BUDGET_INITIAL_KB) {
  console.error(`\n✗ O carregamento inicial passou do orçamento (${initial.toFixed(1)} > ${BUDGET_INITIAL_KB} kB).`);
  process.exit(1);
}
console.log('✓ Dentro do orçamento.');
