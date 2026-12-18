/**
 * Schemas (Zod) do progresso salvo e de dados vindos de fora (arquivo importado, PGN).
 * Usa o validador mínimo de guard.ts (mesma interface do zod/mini) para pesar pouco no carregamento inicial.
 *
 * Estratégia: validar cada parte separadamente. Um item inválido é descartado e contado,
 * mas não derruba o resto do progresso (nunca perder dados válidos por causa de um item ruim).
 */
import * as z from './guard';

export const dateStr = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));
const nonNegInt = z.number().check(z.int(), z.gte(0));
const finite = z.number().check(z.refine(Number.isFinite));

export const cardSchema = z.object({
  ef: finite,
  interval: z.number().check(z.gte(0)),
  reps: nonNegInt,
  lapses: nonNegInt,
  due: dateStr,
  last: z.optional(dateStr),
});

export const tallySchema = z.object({ attempts: nonNegInt, correct: nonNegInt });

export const puzzleRecordSchema = z.object({
  attempts: nonNegInt,
  correct: nonNegInt,
  lastOk: z.boolean(),
  themes: z.array(z.string()),
  card: z.optional(cardSchema),
});

export const dayActivitySchema = z.object({
  puzzles: nonNegInt,
  puzzlesOk: nonNegInt,
  moves: nonNegInt,
  movesOk: nonNegInt,
  seconds: z.optional(z.number().check(z.gte(0))),
});

export const ratingSchema = z.object({ value: z.number().check(z.gte(100), z.lte(4000)), games: nonNegInt });

export const lastSchema = z.object({
  openingId: z.string(),
  mode: z.enum(['learn', 'train']),
  line: z.optional(z.string()),
  at: z.string(),
});

/** Progresso por partida comentada (seção Partidas). */
export const gameProgressSchema = z.object({
  seen: z.optional(z.boolean()),
  quiz: z.optional(z.number().check(z.int(), z.gte(0), z.lte(3))),
  guess: z.optional(z.number().check(z.int(), z.gte(0), z.lte(100))),
});

export const trailProgressSchema = z.object({ start: dateStr, done: z.array(nonNegInt) });

export const dailySchema = z.object({
  date: dateStr,
  level: z.string(),
  ids: z.array(z.string()),
  results: z.record(z.string(), z.boolean()),
});

const shortText = z.string().check(z.minLength(1), z.maxLength(200));

/** Abertura importada pelo usuário (PGN próprio). */
export const customOpeningSchema = z.object({
  id: z.string().check(z.regex(/^[a-z0-9][a-z0-9-]*$/), z.maxLength(80)),
  name: shortText,
  eco: z.string(),
  side: z.enum(['white', 'black']),
  level: z.enum(['iniciante', 'intermediario', 'avancado']),
  group: z.enum(['e4', 'd4', 'flanco']),
  idea: z.string(),
  plan: z.array(z.string()),
  mistakes: z.array(z.string()),
  lines: z.array(z.object({ name: shortText, pgn: z.string().check(z.maxLength(20000)) })).check(z.minLength(1)),
  custom: z.optional(z.boolean()),
});

/** Cabeçalho de um arquivo exportado pelo Sofía (campos extras são ignorados). */
export const exportHeaderSchema = z.object({
  app: z.optional(z.literal('sofia')),
  version: z.number(),
});

export interface Checked<T> {
  value: T;
  dropped: number;
}

/** Mantém só as entradas válidas de um dicionário. */
export function validRecord<T>(raw: unknown, schema: z.ZodMiniType<T>): Checked<Record<string, T>> {
  const out: Record<string, T> = {};
  let dropped = 0;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { value: out, dropped: raw === undefined ? 0 : 1 };
  for (const [k, v] of Object.entries(raw)) {
    const r = schema.safeParse(v);
    if (r.success) out[k] = r.data;
    else dropped++;
  }
  return { value: out, dropped };
}

/** Mantém só os itens válidos de uma lista. */
export function validList<T>(raw: unknown, schema: z.ZodMiniType<T>): Checked<T[]> {
  if (!Array.isArray(raw)) return { value: [], dropped: raw === undefined ? 0 : 1 };
  const out: T[] = [];
  let dropped = 0;
  for (const v of raw) {
    const r = schema.safeParse(v);
    if (r.success) out.push(r.data);
    else dropped++;
  }
  return { value: out, dropped };
}

/** Valor único: o próprio valor se válido, senão o padrão. */
export function validOr<T>(raw: unknown, schema: z.ZodMiniType<T>, fallback: T): Checked<T> {
  if (raw === undefined) return { value: fallback, dropped: 0 };
  const r = schema.safeParse(raw);
  return r.success ? { value: r.data, dropped: 0 } : { value: fallback, dropped: 1 };
}

export { z };
