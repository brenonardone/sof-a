#!/usr/bin/env node
/** Imprime a seção de uma versão do CHANGELOG.md (usada nas notas do release). */
import { readFileSync } from 'node:fs';

const version = process.argv[2];
if (!version) {
  console.error('uso: node scripts/release-notes.mjs 2.2.0');
  process.exit(1);
}
const text = readFileSync('CHANGELOG.md', 'utf8');
const start = text.indexOf(`## [${version}]`);
if (start < 0) {
  console.error(`Versão ${version} não encontrada no CHANGELOG.md. Mova "Não lançado" para ela antes de criar a tag.`);
  process.exit(1);
}
const next = text.indexOf('\n## [', start + 1);
console.log(text.slice(text.indexOf('\n', start) + 1, next < 0 ? undefined : next).trim());
