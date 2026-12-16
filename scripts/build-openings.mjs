#!/usr/bin/env node
/**
 * Catálogo e validação das aberturas.
 *
 *   node scripts/build-openings.mjs            # valida data/openings/*.json (sem rede)
 *   node scripts/build-openings.mjs --catalog  # baixa o lichess-org/chess-openings (CC0) e
 *                                              # gera data/eco/catalog.json, depois valida
 *
 * Falha (código 1) se algum lance for ilegal, se houver linhas duplicadas ou campos
 * obrigatórios faltando. Roda no `prebuild` e no CI.
 */
import { Chess } from 'chess.js';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const OPENINGS_DIR = 'data/openings';
const CATALOG = 'data/eco/catalog.json';
const SOURCE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master';

/** Lances SAN de um PGN, ignorando números, comentários {…}, variações (…) e NAGs. */
export function pgnMoves(pgn) {
  let text = pgn.replace(/\{[^}]*\}/g, ' ');
  while (/\([^()]*\)/.test(text)) text = text.replace(/\([^()]*\)/g, ' ');
  return text
    .split(/\s+/)
    .filter((tok) => tok && !/^\d+\.+$/.test(tok) && !/^\$\d+$/.test(tok) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok))
    .map((tok) => tok.replace(/^\d+\.+/, '').replace(/[!?]+$/, ''))
    .filter(Boolean);
}

export function play(moves, fen) {
  const chess = new Chess(fen);
  for (const san of moves) chess.move(san);
  return chess;
}

async function buildCatalog() {
  const rows = [];
  for (const f of ['a', 'b', 'c', 'd', 'e']) {
    const res = await fetch(`${SOURCE}/${f}.tsv`);
    if (!res.ok) throw new Error(`Falha ao baixar ${f}.tsv: ${res.status}`);
    const lines = (await res.text()).trim().split('\n').slice(1);
    for (const line of lines) {
      const [eco, name, pgn] = line.split('\t');
      const moves = pgnMoves(pgn);
      play(moves); // valida
      rows.push([eco, name, moves.join(' ')]);
    }
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]) || a[2].length - b[2].length || a[1].localeCompare(b[1]));
  await mkdir('data/eco', { recursive: true });
  const body = rows.map((r) => '    ' + JSON.stringify(r)).join(',\n');
  await writeFile(
    CATALOG,
    `{\n  "source": "lichess-org/chess-openings",\n  "license": "CC0 1.0",\n  "fields": ["eco", "name", "moves"],\n  "rows": [\n${body}\n  ]\n}\n`,
  );
  console.log(`Catálogo: ${rows.length} aberturas → ${CATALOG}`);
}

const REQUIRED = ['id', 'name', 'eco', 'side', 'level', 'group', 'idea', 'plan', 'mistakes', 'lines'];

export function validateOpening(data, file) {
  const errors = [];
  const where = (s) => `${file}: ${s}`;
  for (const k of REQUIRED) if (data[k] === undefined || data[k] === '' ) errors.push(where(`campo obrigatório "${k}" ausente`));
  if (data.id && file !== `${data.id}.json`) errors.push(where(`"id" (${data.id}) deve ser igual ao nome do arquivo`));
  if (!['white', 'black'].includes(data.side)) errors.push(where('"side" deve ser "white" ou "black"'));
  if (!['iniciante', 'intermediario', 'avancado'].includes(data.level)) errors.push(where('"level" inválido'));
  if (!['e4', 'd4', 'flanco'].includes(data.group)) errors.push(where('"group" deve ser "e4", "d4" ou "flanco"'));
  if (!Array.isArray(data.plan) || !data.plan.length) errors.push(where('"plan" deve ser uma lista não vazia'));
  if (!Array.isArray(data.mistakes) || !data.mistakes.length) errors.push(where('"mistakes" deve ser uma lista não vazia'));
  const lines = Array.isArray(data.lines) ? data.lines : [];
  if (lines.length < 3 || lines.length > 8) errors.push(where(`deve ter de 3 a 8 variantes (tem ${lines.length})`));
  const seen = new Map();
  const names = new Set();
  for (const [kind, list] of [['variante', lines], ['armadilha', data.traps ?? []]]) {
    for (const line of list) {
      if (!line.name || !line.pgn) {
        errors.push(where(`${kind} sem "name" ou "pgn"`));
        continue;
      }
      const moves = pgnMoves(line.pgn);
      try {
        play(moves);
      } catch {
        // Descobre o lance exato que falhou.
        const chess = new Chess();
        for (const san of moves) {
          try {
            chess.move(san);
          } catch {
            errors.push(where(`${kind} "${line.name}": lance ilegal "${san}" em ${chess.fen()}`));
            break;
          }
        }
        continue;
      }
      if (kind === 'variante') {
        if (names.has(line.name)) errors.push(where(`variante com nome repetido "${line.name}"`));
        names.add(line.name);
        const key = moves.join(' ');
        if (seen.has(key)) errors.push(where(`variantes "${seen.get(key)}" e "${line.name}" têm os mesmos lances`));
        seen.set(key, line.name);
        if (moves.length < 6) errors.push(where(`variante "${line.name}" muito curta (${moves.length} lances)`));
      }
    }
  }
  return errors;
}

export async function validateAll(dir = OPENINGS_DIR) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const errors = [];
  const ids = new Set();
  let lines = 0;
  for (const f of files) {
    let data;
    try {
      data = JSON.parse(await readFile(join(dir, f), 'utf8'));
    } catch (e) {
      errors.push(`${f}: JSON inválido (${e.message})`);
      continue;
    }
    if (ids.has(data.id)) errors.push(`${f}: id repetido "${data.id}"`);
    ids.add(data.id);
    lines += data.lines?.length ?? 0;
    errors.push(...validateOpening(data, f));
  }
  return { files: files.length, lines, errors };
}

async function main() {
  if (process.argv.includes('--catalog')) await buildCatalog();
  else if (!existsSync(CATALOG)) console.warn(`Aviso: ${CATALOG} não existe. Rode com --catalog.`);
  const { files, lines, errors } = await validateAll();
  if (errors.length) {
    console.error(`✗ ${errors.length} problema(s) nas aberturas:\n- ` + errors.join('\n- '));
    process.exit(1);
  }
  console.log(`✓ ${files} aberturas, ${lines} variantes: todos os lances são legais.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => (console.error(e), process.exit(1)));
