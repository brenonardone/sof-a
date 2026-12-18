#!/usr/bin/env node
/**
 * Gera data/puzzles/ a partir da Lichess Puzzle Database (CC0).
 *
 * Uso:
 *   node scripts/build-puzzles.mjs <arquivo.csv | arquivo.csv.zst> [--per-bucket 92] [--out data/puzzles]
 *
 * Baixe o arquivo em https://database.lichess.org/#puzzles
 * (lichess_db_puzzle.csv.zst). Arquivos .zst são lidos via comando `zstd`,
 * que já vem instalado nos runners Ubuntu do GitHub Actions.
 *
 * Saída:
 *   <tema>/<nível>.json   um arquivo por tema × faixa de rating (carregado sob demanda)
 *   aberturas.json        puzzles saídos de cada abertura do repertório (OpeningTags do Lichess)
 *   index.json            contagens, níveis e origem
 *
 * Seleção:
 * - filtro de qualidade (desvio, popularidade, número de jogadas);
 * - cada puzzle é validado com o chess.js (todos os lances legais);
 * - deduplicação: cada puzzle entra em um único tema, o mais raro dos que ele tem;
 * - balanceamento: no máximo N por tema × nível, escolhidos pelo menor hash do ID.
 *   Assim a escolha é estável entre execuções: o PR semanal só muda quando a base muda.
 */
import { createReadStream, readdirSync, readFileSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { Chess } from 'chess.js';

/** Temas do app. `tags`: temas do Lichess que entram nele (por padrão, o próprio id). */
export const THEMES = [
  // Mates
  { id: 'mateIn1' },
  { id: 'mateIn2' },
  { id: 'mateIn3' },
  { id: 'mateIn4', tags: ['mateIn4', 'mateIn5'] },
  { id: 'backRankMate' },
  { id: 'smotheredMate' },
  { id: 'anastasiaMate' },
  { id: 'arabianMate' },
  { id: 'bodenMate' },
  { id: 'doubleBishopMate' },
  { id: 'dovetailMate' },
  { id: 'hookMate' },
  // Táticas
  { id: 'fork' },
  { id: 'pin' },
  { id: 'skewer' },
  { id: 'discoveredAttack' },
  { id: 'discoveredCheck' },
  { id: 'doubleCheck' },
  { id: 'deflection' },
  { id: 'attraction' },
  { id: 'interference' },
  { id: 'clearance' },
  { id: 'xRayAttack' },
  { id: 'intermezzo' },
  { id: 'hangingPiece' },
  { id: 'trappedPiece' },
  { id: 'capturingDefender' },
  { id: 'sacrifice' },
  { id: 'quietMove' },
  { id: 'defensiveMove' },
  { id: 'zugzwang' },
  { id: 'kingsideAttack' },
  { id: 'exposedKing' },
  { id: 'attackingF2F7' },
  { id: 'promotion', tags: ['promotion', 'underPromotion'] },
  // Fases e avaliação
  { id: 'opening' },
  { id: 'middlegame' },
  { id: 'crushing' },
  { id: 'equality' },
  // Finais
  { id: 'pawnEndgame' },
  { id: 'rookEndgame' },
  { id: 'bishopEndgame' },
  { id: 'knightEndgame' },
  { id: 'queenEndgame', tags: ['queenEndgame', 'queenRookEndgame'] },
];

export const LEVELS = [
  { id: 'iniciante', min: 0, max: 1399 },
  { id: 'intermediario', min: 1400, max: 1899 },
  { id: 'avancado', min: 1900, max: 2299 },
  { id: 'mestre', min: 2300, max: 9999 },
];

const QUALITY = { maxDeviation: 90, minPopularity: 80, minPlays: 200 };
/** Puzzles por abertura do repertório. */
const PER_OPENING = 24;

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
  const [id, fen, moves, rating, deviation, popularity, plays, themes, , openings = ''] = cols;
  const r = Number(rating);
  if (!Number.isFinite(r)) return null;
  if (Number(deviation) > QUALITY.maxDeviation) return null;
  if (Number(popularity) < QUALITY.minPopularity) return null;
  if (Number(plays) < QUALITY.minPlays) return null;
  return { id, fen, moves, rating: r, themes: themes.split(' '), openings: openings ? openings.split(' ') : [] };
}

/** Todos os lances legais a partir da FEN e pelo menos 2 (lance do adversário + solução). */
export function isValid(p) {
  const ms = p.moves.split(' ');
  if (ms.length < 2 || ms.length % 2 !== 0) return false;
  try {
    const chess = new Chess(p.fen);
    for (const m of ms) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return true;
  } catch {
    return false;
  }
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

/** "Sicilian Defense: Najdorf Variation" → "Sicilian_Defense_Najdorf_Variation" (formato do OpeningTags). */
export function openingTag(name) {
  return name.replace(/[:,.'’]/g, '').replace(/-/g, '_').trim().replace(/\s+/g, '_');
}

/** Famílias do repertório e as tags do Lichess de cada uma (campo `catalog`). */
function openingTagsByFamily(dir = 'data/openings') {
  const out = new Map();
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    if (d.catalog?.length) out.set(d.id, new Set(d.catalog.map(openingTag)));
  }
  return out;
}

const tagsOf = (th) => th.tags ?? [th.id];

export async function selectPuzzles(lines, perBucket, families = new Map()) {
  const cap = perBucket * 6;
  const buckets = new Map();
  for (const th of THEMES) for (const l of LEVELS) buckets.set(`${th.id}|${l.id}`, []);
  const tagToTheme = new Map(THEMES.flatMap((th) => tagsOf(th).map((tag) => [tag, th.id])));
  const byOpening = new Map([...families.keys()].map((id) => [id, []]));
  let total = 0;
  let invalid = 0;
  const trim = (list, n) => {
    list.sort((a, b) => a.h - b.h);
    list.length = Math.min(list.length, n);
  };
  for await (const line of lines) {
    if (total++ === 0 && line.startsWith('PuzzleId')) continue;
    const p = parseRow(line);
    if (!p) continue;
    const level = levelOf(p.rating);
    const themes = [...new Set(p.themes.map((tag) => tagToTheme.get(tag)).filter(Boolean))];
    const fams = p.openings.length ? [...families].filter(([, tags]) => p.openings.some((o) => tags.has(o))).map(([id]) => id) : [];
    if (!themes.length && !fams.length) continue;
    const h = hash(p.id);
    const item = { ...p, h, appThemes: themes };
    for (const th of themes) {
      const bucket = buckets.get(`${th}|${level}`);
      bucket.push(item);
      if (bucket.length > cap * 2) trim(bucket, cap);
    }
    for (const id of fams) {
      const list = byOpening.get(id);
      list.push(item);
      if (list.length > PER_OPENING * 40) trim(list, PER_OPENING * 20);
    }
  }
  for (const b of buckets.values()) trim(b, cap);

  // Validação com o chess.js só dos candidatos que podem entrar (bem mais rápido que validar tudo).
  const validity = new Map();
  const valid = (p) => {
    if (!validity.has(p.id)) {
      const ok = isValid(p);
      if (!ok) invalid++;
      validity.set(p.id, ok);
    }
    return validity.get(p.id);
  };

  // Deduplicação: os temas mais raros escolhem primeiro; um puzzle entra em um tema só.
  const taken = new Set();
  const chosen = new Map();
  const order = [...buckets.entries()].sort((a, b) => a[1].length - b[1].length);
  for (const [key, list] of order) {
    const pick = [];
    for (const p of list) {
      if (pick.length >= perBucket) break;
      if (taken.has(p.id) || !valid(p)) continue;
      taken.add(p.id);
      pick.push(p);
    }
    chosen.set(key, pick);
  }

  // Puzzles de abertura: espalhados pelas faixas de rating, do mais fácil ao mais difícil.
  const openings = new Map();
  for (const [id, all] of byOpening) {
    const list = all.sort((a, b) => a.h - b.h).filter(valid);
    const perLevel = Math.ceil(PER_OPENING / LEVELS.length);
    const pick = [];
    for (const l of LEVELS) pick.push(...list.filter((p) => levelOf(p.rating) === l.id).slice(0, perLevel));
    for (const p of list) if (pick.length < PER_OPENING && !pick.includes(p)) pick.push(p);
    openings.set(id, pick.slice(0, PER_OPENING).sort((a, b) => a.rating - b.rating));
  }
  return { buckets: chosen, openings, total, invalid };
}

const row = (p) => JSON.stringify([p.id, p.fen, p.moves, p.rating, p.themes.join(' ')]);

/** Uma linha por puzzle: diffs legíveis no PR. Formato: [id, fen, lances UCI, rating, temas]. */
export function serializeTheme(theme, level, puzzles) {
  const rows = [...puzzles].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id)).map((p) => '    ' + row(p));
  return `{\n  "theme": ${JSON.stringify(theme)},\n  "level": ${JSON.stringify(level)},\n  "fields": ["id", "fen", "moves", "rating", "themes"],\n  "puzzles": [\n${rows.join(',\n')}\n  ]\n}\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
  const opt = (name, def) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : def;
  };
  if (!file) {
    console.error('Uso: node scripts/build-puzzles.mjs <lichess_db_puzzle.csv[.zst]> [--per-bucket 92] [--out data/puzzles]');
    process.exit(1);
  }
  const perBucket = Number(opt('per-bucket', 92));
  const outDir = opt('out', 'data/puzzles');

  const families = openingTagsByFamily();
  const lines = createInterface({ input: openInput(file), crlfDelay: Infinity });
  const { buckets, openings, total, invalid } = await selectPuzzles(lines, perBucket, families);

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const index = {
    source: 'Lichess Puzzle Database — https://database.lichess.org/#puzzles',
    license: 'CC0 1.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    rowsRead: total,
    invalidSkipped: invalid,
    levels: LEVELS,
    themes: {},
    openings: {},
  };
  let unique = 0;
  for (const th of THEMES) {
    await mkdir(join(outDir, th.id), { recursive: true });
    index.themes[th.id] = {};
    for (const l of LEVELS) {
      const list = buckets.get(`${th.id}|${l.id}`);
      unique += list.length;
      index.themes[th.id][l.id] = list.length;
      await writeFile(join(outDir, th.id, `${l.id}.json`), serializeTheme(th.id, l.id, list));
    }
  }
  const op = {};
  for (const [id, list] of [...openings].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!list.length) continue;
    op[id] = list;
    index.openings[id] = list.length;
  }
  const opRows = Object.entries(op).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((p) => '    ' + row(p)).join(',\n')}\n  ]`);
  await writeFile(join(outDir, 'aberturas.json'), `{\n${opRows.join(',\n')}\n}\n`);
  index.uniquePuzzles = unique;
  await writeFile(join(outDir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log(`Lidas ${total} linhas (${invalid} inválidas). ${unique} puzzles únicos em ${THEMES.length} temas, ${Object.keys(op).length} aberturas → ${outDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
