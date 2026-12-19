/**
 * Consistência entre os dados: ids únicos e ligações internas que apontam para algo que existe.
 * Roda no CI (npm test): qualquer link quebrado ou id repetido derruba o build.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { THEMES } from '../src/core/puzzles';
import { taskHref, type Trail } from '../src/core/trails';
import { suggestTrail, STYLES } from '../src/core/masters';

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8')) as T;
const list = (dir: string) => readdirSync(new URL(`../data/${dir}/`, import.meta.url)).filter((f) => f.endsWith('.json'));

const openings = list('openings').map((f) => ({ f, d: read<{ id: string; lines: { name: string }[]; traps?: { name: string }[] }>(`openings/${f}`) }));
const openingIds = new Set(openings.map((o) => o.d.id));
const masters = list('masters').map((f) => read<{ slug: string; openings: { id: string }[]; themes: string[]; games: { id: string }[] }>(`masters/${f}`));
const masterIds = new Set(masters.map((m) => m.slug));
const gameFiles = list('games').filter((f) => f !== 'index.json');
const gameIndex = read<{ id: string; masters: string[]; opening: { id?: string } }[]>('games/index.json');
const gameIds = new Set(gameIndex.map((g) => g.id));
const endgames = read<{ endgames: { id: string }[] }>('endgames.json').endgames;
const trails = read<{ trails: Trail[] }>('trails.json').trails;
const lessons = read<Record<string, unknown>>('lessons.json');
const glossary = read<{ term: string }[]>('glossary.json');

const dupes = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

describe('ids únicos', () => {
  it('aberturas: id = nome do arquivo, sem repetição; variantes sem nome repetido', () => {
    for (const { f, d } of openings) {
      expect(d.id).toBe(f.replace('.json', ''));
      expect(dupes(d.lines.map((l) => l.name)), d.id).toEqual([]);
    }
  });
  it('mestres, partidas, finais, trilhas e glossário', () => {
    expect(dupes(masters.map((m) => m.slug))).toEqual([]);
    expect(dupes(gameIndex.map((g) => g.id))).toEqual([]);
    expect(dupes(endgames.map((e) => e.id))).toEqual([]);
    expect(dupes(trails.map((t) => t.id))).toEqual([]);
    expect(dupes(glossary.map((g) => g.term.toLowerCase()))).toEqual([]);
  });
  it('o índice de partidas e os arquivos batem', () => {
    expect(new Set(gameFiles.map((f) => f.replace('.json', '')))).toEqual(gameIds);
  });
});

describe('ligações internas', () => {
  it('mestre → aberturas, temas de puzzle e partidas', () => {
    for (const m of masters) {
      for (const o of m.openings) expect(openingIds.has(o.id), `${m.slug} → ${o.id}`).toBe(true);
      for (const th of m.themes) expect(THEMES as readonly string[], `${m.slug} → ${th}`).toContain(th);
    }
  });
  it('partida → abertura e mestres', () => {
    for (const g of gameIndex) {
      if (g.opening.id) expect(openingIds.has(g.opening.id), `${g.id} → ${g.opening.id}`).toBe(true);
      for (const s of g.masters) expect(masterIds.has(s), `${g.id} → ${s}`).toBe(true);
    }
  });
  it('tema de puzzle → mini-aula', () => {
    for (const th of THEMES) expect(lessons[th], th).toBeTruthy();
    for (const k of Object.keys(lessons)) expect(THEMES as readonly string[]).toContain(k);
  });
  it('trilhas → aberturas, temas, finais e partidas', () => {
    for (const tr of trails)
      for (const d of tr.days)
        for (const task of d.tasks) {
          const href = taskHref(task);
          const ref = task.ref ?? '';
          if (task.kind === 'learn' || task.kind === 'train') expect(openingIds.has(ref), `${tr.id}: ${href}`).toBe(true);
          if (task.kind === 'lesson' || task.kind === 'tactics') expect(THEMES as readonly string[], `${tr.id}: ${href}`).toContain(ref);
          if (task.kind === 'endgame') expect(endgames.some((e) => e.id === ref), `${tr.id}: ${href}`).toBe(true);
          if (task.kind === 'game') expect(gameIds.has(ref), `${tr.id}: ${href}`).toBe(true);
        }
  });
  it('trilha sugerida pelo quiz de estilo existe', () => {
    for (const st of STYLES) for (const lv of ['iniciante', 'intermediario', 'avancado', 'mestre']) expect(trails.some((t) => t.id === suggestTrail(st, lv).id)).toBe(true);
  });
  it('puzzles de abertura apontam para aberturas que existem', () => {
    for (const id of Object.keys(read<Record<string, unknown>>('puzzles/aberturas.json'))) expect(openingIds.has(id), id).toBe(true);
  });
});
