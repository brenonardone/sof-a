import { describe, expect, it } from 'vitest';
import * as zm from 'zod/mini';
import * as g from '../src/core/guard';
import { cardSchema, customOpeningSchema, dailySchema, puzzleRecordSchema } from '../src/core/schema';

/** Monta o mesmo schema com o zod/mini e com o guard, para comparar os resultados. */
function both<T>(build: (z: typeof g) => g.Schema<T>) {
  return { mine: build(g), ref: build(zm as unknown as typeof g) };
}

const SAMPLES: unknown[] = [
  undefined, null, 0, -1, 1.5, NaN, Infinity, '', 'a', 'abc-1', '2026-12-17', '2026-1-1', true, false, [], [1], ['x'], {}, { a: 1 },
  { ef: 2.5, interval: 0, reps: 0, lapses: 0, due: '2026-12-17' },
  { ef: 2.5, interval: 1, reps: 1, lapses: 0, due: '2026-12-17', last: '2026-12-16', extra: 'x' },
  { ef: 'x', interval: 0, reps: 0, lapses: 0, due: '2026-12-17' },
  { ef: 2.5, interval: -1, reps: 0, lapses: 0, due: '2026-12-17' },
  { ef: 2.5, interval: 0, reps: 1.5, lapses: 0, due: '2026-12-17' },
  { ef: Infinity, interval: 0, reps: 0, lapses: 0, due: '2026-12-17' },
  { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] },
  { attempts: 1, correct: 1, lastOk: 'sim', themes: ['fork'] },
  { attempts: 1, correct: 0, lastOk: false, themes: [], card: { ef: 2.5, interval: 0, reps: 0, lapses: 0, due: 'ontem' } },
  { date: '2026-12-17', level: 'iniciante', ids: ['a', 'b'], results: { a: true } },
  { date: '2026-12-17', level: 'iniciante', ids: ['a'], results: { a: 'sim' } },
  { id: 'meu-1', name: 'X', eco: '', side: 'white', level: 'iniciante', group: 'e4', idea: '', plan: [], mistakes: [], lines: [{ name: 'L', pgn: '1. e4' }] },
  { id: 'Meu', name: 'X', eco: '', side: 'white', level: 'iniciante', group: 'e4', idea: '', plan: [], mistakes: [], lines: [{ name: 'L', pgn: '1. e4' }] },
  { id: 'meu-2', name: '', eco: '', side: 'white', level: 'iniciante', group: 'e4', idea: '', plan: [], mistakes: [], lines: [{ name: 'L', pgn: '1. e4' }] },
  { id: 'meu-3', name: 'X', eco: '', side: 'red', level: 'iniciante', group: 'e4', idea: '', plan: [], mistakes: [], lines: [] },
];

function same<T>(pair: { mine: g.Schema<T>; ref: g.Schema<T> }) {
  for (const s of SAMPLES) {
    const a = pair.mine.safeParse(s);
    const b = pair.ref.safeParse(s);
    expect(a.success, JSON.stringify(s)).toBe(b.success);
    if (a.success && b.success) expect(a.data).toEqual(b.data);
  }
}

describe('guard (validador mínimo) se comporta como o zod/mini', () => {
  it('tipos simples', () => {
    same(both((z) => z.string()));
    same(both((z) => z.number()));
    same(both((z) => z.boolean()));
    same(both((z) => z.literal(5)));
    same(both((z) => z.enum(['a', 'abc-1'])));
    same(both((z) => z.union([z.literal(0), z.literal(1)])));
    same(both((z) => z.optional(z.string())));
    same(both((z) => z.array(z.string())));
    same(both((z) => z.record(z.string(), z.number())));
  });
  it('checks', () => {
    same(both((z) => z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/))));
    same(both((z) => z.number().check(z.int(), z.gte(0))));
    same(both((z) => z.number().check(z.gte(0), z.lte(1))));
    same(both((z) => z.number().check(z.refine(Number.isFinite))));
    same(both((z) => z.string().check(z.minLength(1), z.maxLength(2))));
    same(both((z) => z.array(z.string()).check(z.minLength(1))));
  });
  it('objetos descartam chaves desconhecidas e conferem as opcionais', () => {
    same(both((z) => z.object({ ef: z.number(), last: z.optional(z.string()) })));
    const r = g.object({ a: g.number() }).safeParse({ a: 1, b: 2 });
    expect(r).toEqual({ success: true, data: { a: 1 } });
  });
  it('schemas reais do progresso', () => {
    // Recria com o zod/mini os schemas de src/core/schema.ts e compara amostra a amostra.
    const dateStr = (z: typeof g) => z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));
    const nonNegInt = (z: typeof g) => z.number().check(z.int(), z.gte(0));
    const card = (z: typeof g) =>
      z.object({ ef: z.number().check(z.refine(Number.isFinite)), interval: z.number().check(z.gte(0)), reps: nonNegInt(z), lapses: nonNegInt(z), due: dateStr(z), last: z.optional(dateStr(z)) });
    const Z = zm as unknown as typeof g;
    const refCard = card(Z);
    const refPuzzle = Z.object({ attempts: nonNegInt(Z), correct: nonNegInt(Z), lastOk: Z.boolean(), themes: Z.array(Z.string()), card: Z.optional(refCard) });
    same({ mine: cardSchema as g.Schema<unknown>, ref: refCard as g.Schema<unknown> });
    same({ mine: puzzleRecordSchema as g.Schema<unknown>, ref: refPuzzle as g.Schema<unknown> });
    const find = (pred: (s: Record<string, unknown>) => boolean) => SAMPLES.filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null && !Array.isArray(s)).filter(pred);
    expect(find((s) => s.date !== undefined).map((s) => dailySchema.safeParse(s).success)).toEqual([true, false]);
    expect(find((s) => s.lines !== undefined).map((s) => customOpeningSchema.safeParse(s).success)).toEqual([true, false, false, false]);
  });
});
