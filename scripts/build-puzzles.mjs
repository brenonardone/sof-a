#!/usr/bin/env node
/**
 * Gera data/puzzles/*.json a partir da Lichess Puzzle Database (CC0).
 *
 * Uso:
 *   node scripts/build-puzzles.mjs <arquivo.csv | arquivo.csv.zst> [--per-bucket 110] [--out data/puzzles]
 *
 * Baixe o arquivo em https://database.lichess.org/#puzzles
 * (lichess_db_puzzle.csv.zst). Arquivos .zst são lidos via comando `zstd`,
 * que já vem instalado nos runners Ubuntu do GitHub Actions.
 *
 * Seleção: para cada tema × nível ("balde") ficam os N puzzles de boa qualidade
 * com menor hash do ID. Assim a escolha é estável entre execuções: o PR semanal
 * só muda quando a base do Lichess muda de verdade.
 */
import { createReadStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';

export const THEMES = [
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'backRankMate',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'doubleCheck',
  'deflection',
  'attraction',
  'hangingPiece',
  'sacrifice',
  'capturingDefender',
  'anastasiaMate',
  'promotion',
  'rookEndgame',
  'discoveredCheck',
];

export const LEVELS = [
  { id: 'iniciante', min: 0, max: 1399 },
  { id: 'intermediario', min: 1400, max: 1899 },
  { id: 'avancado', min: 1900, max: 9999 },
];

const QUALITY = { maxDeviation: 90, minPopularity: 85, minPlays: 300 };

export function levelOf(rating) {
  return LEVELS.find((l) => rating >= l.min && rating <= l.max).id;
}

/** FNV-1a 32 bits: hash estável e rápido. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Converte uma linha do CSV em puzzle, ou null se não passar no filtro de qualidade. */
export function parseRow(line) {
  const cols = line.split(',');
  if (cols.length < 8) return null;
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = cols;
  const r = Number(rating);
  if (!Number.isFinite(r)) return null;
  if (Number(deviation) > QUALITY.maxDeviation) return null;
  if (Number(popularity) < QUALITY.minPopularity) return null;
  if (Number(plays) < QUALITY.minPlays) return null;
  return { id, fen, moves, rating: r, themes: themes.split(' ') };
}

function openInput(file) {
  if (file.endsWith('.zst')) {
    const child = spawn('zstd', ['-dc', file], { stdio: ['ignore', 'pipe', 'inherit'] });
    child.on('error', (err) => {
      console.error('Não foi possível rodar `zstd`. Instale-o ou descompacte o arquivo antes.', err.message);
      process.exit(1);
    });
    return child.stdout;
  }
  return createReadStream(file);
}

export async function selectPuzzles(lines, perBucket) {
  const buckets = new Map();
  for (const theme of THEMES) for (const l of LEVELS) buckets.set(`${theme}|${l.id}`, []);
  let total = 0;
  for await (const line of lines) {
    if (total++ === 0 && line.startsWith('PuzzleId')) continue;
    const p = parseRow(line);
    if (!p) continue;
    const level = levelOf(p.rating);
    const h = hash(p.id);
    for (const theme of p.themes) {
      const bucket = buckets.get(`${theme}|${level}`);
      if (!bucket) continue;
      bucket.push({ ...p, h });
      if (bucket.length > perBucket * 4) {
        bucket.sort((a, b) => a.h - b.h);
        bucket.length = perBucket;
      }
    }
  }
  for (const bucket of buckets.values()) {
    bucket.sort((a, b) => a.h - b.h);
    bucket.length = Math.min(bucket.length, perBucket);
  }
  return { buckets, total };
}

/** Uma linha por puzzle: diffs legíveis no PR. Formato: [id, fen, lances UCI, rating, temas]. */
export function serializeTheme(theme, puzzles) {
  const rows = puzzles
    .sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))
    .map((p) => '    ' + JSON.stringify([p.id, p.fen, p.moves, p.rating, p.themes.join(' ')]));
  return `{\n  "theme": ${JSON.stringify(theme)},\n  "fields": ["id", "fen", "moves", "rating", "themes"],\n  "puzzles": [\n${rows.join(',\n')}\n  ]\n}\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
  const opt = (name, def) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : def;
  };
  if (!file) {
    console.error('Uso: node scripts/build-puzzles.mjs <lichess_db_puzzle.csv[.zst]> [--per-bucket 110] [--out data/puzzles]');
    process.exit(1);
  }
  const perBucket = Number(opt('per-bucket', 110));
  const outDir = opt('out', 'data/puzzles');

  const lines = createInterface({ input: openInput(file), crlfDelay: Infinity });
  const { buckets, total } = await selectPuzzles(lines, perBucket);

  await mkdir(outDir, { recursive: true });
  const index = {
    source: 'Lichess Puzzle Database — https://database.lichess.org/#puzzles',
    license: 'CC0 1.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    rowsRead: total,
    levels: LEVELS,
    themes: {},
  };
  const unique = new Set();
  for (const theme of THEMES) {
    const puzzles = LEVELS.flatMap((l) => buckets.get(`${theme}|${l.id}`));
    puzzles.forEach((p) => unique.add(p.id));
    index.themes[theme] = Object.fromEntries(LEVELS.map((l) => [l.id, buckets.get(`${theme}|${l.id}`).length]));
    await writeFile(join(outDir, `${theme}.json`), serializeTheme(theme, puzzles));
  }
  index.uniquePuzzles = unique.size;
  await writeFile(join(outDir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log(`Lidas ${total} linhas. ${unique.size} puzzles únicos em ${THEMES.length} temas → ${outDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
