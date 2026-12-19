/**
 * Validação de TODOS os dados estáticos em data/: formato (schema), ids únicos e links internos.
 * Qualquer inconsistência falha o CI (o deploy também roda os testes).
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import { LEVELS, THEMES } from '../src/core/puzzles';

const root = new URL('../data/', import.meta.url);
const read = (p: string): unknown => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const files = (dir: string) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.json'));

const text = z.string().trim().min(1);
const level = z.enum(['iniciante', 'intermediario', 'avancado']);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const openingSchema = z
  .object({
    id: slug,
    name: text,
    eco: text,
    side: z.enum(['white', 'black']),
    level,
    group: z.enum(['e4', 'd4', 'flanco']),
    idea: text,
    plan: z.array(text).min(1),
    mistakes: z.array(text).min(1),
    structure: z.optional(text),
    planOther: z.optional(z.array(text)),
    catalog: z.optional(z.array(text)),
    lines: z.array(z.object({ name: text, pgn: text }).strict()).min(3).max(8),
    traps: z.optional(z.array(z.object({ name: text, side: z.enum(['white', 'black']), summary: text, pgn: text }).strict())),
  })
  .strict();

const openingIds = new Set(files('openings/').map((f) => f.replace(/\.json$/, '')));

describe('data/openings', () => {
  for (const f of files('openings/')) {
    it(f, () => {
      const op = openingSchema.parse(read(`openings/${f}`));
      expect(op.id).toBe(f.replace(/\.json$/, ''));
      const names = op.lines.map((l) => l.name);
      expect(new Set(names).size, 'nomes de variantes repetidos').toBe(names.length);
    });
  }
});

describe('data/glossary.json', () => {
  it('formato e termos únicos', () => {
    const list = z.array(z.object({ term: text, def: text }).strict()).parse(read('glossary.json'));
    const terms = list.map((x) => x.term.toLowerCase());
    expect(new Set(terms).size).toBe(terms.length);
    expect(list.length).toBeGreaterThanOrEqual(120);
  });
});

describe('data/lessons.json', () => {
  it('uma mini-aula para cada tema de puzzle', () => {
    const lessons = z.record(z.string(), z.object({ pattern: text, rule: text, lookFor: z.array(text).min(2) }).strict()).parse(read('lessons.json'));
    for (const th of THEMES) expect(lessons[th], `falta a aula de ${th}`).toBeDefined();
  });
});

describe('data/trails.json', () => {
  const task = z.object({ kind: z.enum(['lesson', 'tactics', 'learn', 'train', 'daily', 'adaptive', 'review', 'endgame', 'game']), ref: z.optional(z.string()), side: z.optional(z.enum(['white', 'black'])) }).strict();
  const schema = z.object({
    trails: z.array(
      z.object({ id: slug, name: text, description: text, level, days: z.array(z.object({ title: text, tasks: z.array(task).min(1) }).strict()).min(1) }).strict(),
    ),
  });
  const data = schema.parse(read('trails.json'));
  it('ids únicos', () => {
    const ids = data.trails.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('links das tarefas apontam para temas e aberturas que existem', () => {
    for (const tr of data.trails)
      for (const day of tr.days)
        for (const tk of day.tasks) {
          if (tk.kind === 'lesson' || tk.kind === 'tactics') expect(THEMES as readonly string[], `${tr.id}: tema ${tk.ref}`).toContain(tk.ref);
          if (tk.kind === 'learn' || tk.kind === 'train') expect(openingIds.has(tk.ref ?? ''), `${tr.id}: abertura ${tk.ref}`).toBe(true);
        }
  });
});

describe('data/style-quiz.json', () => {
  it('perguntas com opções pontuadas nas 4 dimensões', () => {
    const dim = z.enum(['tatico', 'posicional', 'dinamico', 'pratico']);
    const q = z.object({ q: text, options: z.array(z.object({ text, score: z.partialRecord(dim, z.number().min(0)) }).strict()).min(2) }).strict();
    const data = z.object({ dimensions: z.array(dim), questions: z.array(q).min(8) }).strict().parse(read('style-quiz.json'));
    expect(data.dimensions).toHaveLength(4);
  });
});

describe('data/puzzles', () => {
  const row = z.tuple([z.string().regex(/^\w+$/), text, z.string().regex(/^([a-h][1-8]){2}[qrbn]?( ([a-h][1-8]){2}[qrbn]?)+$/), z.number().int().min(100).max(3500), text]);
  const file = z.object({ theme: z.string(), level: z.enum(LEVELS as [string, ...string[]]), fields: z.array(z.string()), puzzles: z.array(row) }).strict();
  it('um arquivo por tema e nível, com o tema certo e ids únicos', () => {
    for (const th of THEMES) {
      let n = 0;
      for (const l of LEVELS) {
        const data = file.parse(read(`puzzles/${th}/${l}.json`));
        expect(data.theme).toBe(th);
        expect(data.level).toBe(l);
        const ids = data.puzzles.map((p) => p[0]);
        expect(new Set(ids).size, `${th}/${l}: ids repetidos`).toBe(ids.length);
        n += ids.length;
      }
      expect(n, `${th}: poucos puzzles`).toBeGreaterThanOrEqual(150);
    }
  });
});
