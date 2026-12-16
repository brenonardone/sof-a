/**
 * Rating adaptativo de táticas (estilo Elo, simples).
 * Começa em 1200. Nos primeiros 20 puzzles o ajuste é maior (K = 40), depois K = 20.
 */
export interface Rating {
  value: number;
  games: number;
}

export const START_RATING = 1200;
export const MIN_RATING = 400;
export const MAX_RATING = 3000;

export function expected(user: number, puzzle: number): number {
  return 1 / (1 + 10 ** ((puzzle - user) / 400));
}

export function updateRating(r: Rating, puzzleRating: number, ok: boolean): Rating {
  const k = r.games < 20 ? 40 : 20;
  const delta = Math.round(k * ((ok ? 1 : 0) - expected(r.value, puzzleRating)));
  return { value: Math.min(MAX_RATING, Math.max(MIN_RATING, r.value + delta)), games: r.games + 1 };
}

/** Ordena os puzzles do mais próximo ao mais distante do rating, com os não resolvidos primeiro. */
export function adaptiveOrder<T extends { id: string; rating: number }>(list: T[], rating: number, solved: (id: string) => boolean, window = 150): T[] {
  const near = (p: T) => Math.abs(p.rating - rating);
  // Um pouco acima do rating é o ideal para aprender: desloca o alvo em +50.
  const target = (p: T) => Math.abs(p.rating - (rating + 50));
  const fresh = list.filter((p) => !solved(p.id));
  const inWindow = fresh.filter((p) => near(p) <= window).sort((a, b) => target(a) - target(b));
  const rest = fresh.filter((p) => near(p) > window).sort((a, b) => target(a) - target(b));
  const seen = list.filter((p) => solved(p.id)).sort((a, b) => target(a) - target(b));
  return [...inWindow, ...rest, ...seen];
}
