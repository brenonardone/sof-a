import { addDays, parseDateStr, type DateStr } from './dates';
import type { AppState, DayActivity } from './storage';
import { isDue, newCard, qualityFrom, review } from './srs';

export function emptyDay(): DayActivity {
  return { puzzles: 0, puzzlesOk: 0, moves: 0, movesOk: 0 };
}

function dayTotal(d: DayActivity | undefined): number {
  return d ? d.puzzles + d.moves : 0;
}

/** Dias seguidos com alguma atividade, terminando hoje (ou ontem, se hoje ainda não treinou). */
export function streak(activity: Record<DateStr, DayActivity>, today: DateStr): number {
  let day = dayTotal(activity[today]) > 0 ? today : addDays(today, -1);
  let n = 0;
  while (dayTotal(activity[day]) > 0) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** Percentual de acertos (0–100) somando puzzles e lances de abertura; null sem dados. */
export function accuracy(activity: Record<DateStr, DayActivity>): number | null {
  let total = 0;
  let ok = 0;
  for (const d of Object.values(activity)) {
    total += d.puzzles + d.moves;
    ok += d.puzzlesOk + d.movesOk;
  }
  return total ? Math.round((ok / total) * 100) : null;
}

export function lastDays(activity: Record<DateStr, DayActivity>, today: DateStr, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    const d = activity[date] ?? emptyDay();
    return { date, total: d.puzzles + d.moves, ok: d.puzzlesOk + d.movesOk };
  });
}

export function dueOpeningCards(state: AppState, today: DateStr): string[] {
  return Object.entries(state.openingCards)
    .filter(([, c]) => isDue(c, today))
    .map(([k]) => k);
}

/** Puzzles na lista de erros (com cartão de revisão vencido). */
export function duePuzzleErrors(state: AppState, today: DateStr): string[] {
  return Object.entries(state.puzzles)
    .filter(([, r]) => r.card && isDue(r.card, today))
    .map(([id]) => id);
}

export function puzzleErrors(state: AppState): string[] {
  return Object.entries(state.puzzles)
    .filter(([, r]) => r.card)
    .map(([id]) => id);
}

/** Registra o resultado de um puzzle: atividade do dia, estatística por tema e lista de erros. */
export function recordPuzzle(
  state: AppState,
  today: DateStr,
  id: string,
  themes: string[],
  result: { correct: boolean; firstTry: boolean; usedHint: boolean },
): void {
  const ok = result.correct && result.firstTry && !result.usedHint;
  const day = (state.activity[today] ??= emptyDay());
  day.puzzles++;
  if (ok) day.puzzlesOk++;
  for (const th of themes) {
    const s = (state.themeStats[th] ??= { attempts: 0, correct: 0 });
    s.attempts++;
    if (ok) s.correct++;
  }
  const rec = (state.puzzles[id] ??= { attempts: 0, correct: 0, lastOk: false, themes });
  rec.attempts++;
  if (ok) rec.correct++;
  rec.lastOk = ok;
  if (!ok) {
    // Errou: entra (ou volta) para a revisão.
    rec.card = review(rec.card ?? newCard(today), qualityFrom(result), today);
  } else if (rec.card) {
    const card = review(rec.card, 5, today);
    // Depois de três acertos seguidos na revisão, sai da lista de erros.
    rec.card = card.reps >= 3 ? undefined : card;
  }
}

/** Registra um lance de treino de abertura e atualiza o cartão daquela posição. */
export function recordOpeningMove(state: AppState, today: DateStr, key: string, result: { correct: boolean; firstTry: boolean; usedHint?: boolean }): void {
  const ok = result.correct && result.firstTry && !result.usedHint;
  const day = (state.activity[today] ??= emptyDay());
  day.moves++;
  if (ok) day.movesOk++;
  const opId = key.split('|')[0].split(':')[0];
  const tally = ((state.openingStats ??= {})[opId] ??= { attempts: 0, correct: 0 });
  tally.attempts++;
  if (ok) tally.correct++;
  state.openingCards[key] = review(state.openingCards[key] ?? newCard(today), qualityFrom(result), today);
}

/** Semanas (segunda a domingo) terminando na semana de `today`, da mais antiga à atual. */
export function weekly(activity: Record<DateStr, DayActivity>, today: DateStr, n: number): { start: DateStr; total: number; ok: number; seconds: number; days: number }[] {
  const dow = (parseDateStr(today).getDay() + 6) % 7; // 0 = segunda
  const thisMonday = addDays(today, -dow);
  return Array.from({ length: n }, (_, i) => {
    const start = addDays(thisMonday, (i - n + 1) * 7);
    let total = 0;
    let ok = 0;
    let seconds = 0;
    let days = 0;
    for (let k = 0; k < 7; k++) {
      const d = activity[addDays(start, k)];
      if (!d) continue;
      total += d.puzzles + d.moves;
      ok += d.puzzlesOk + d.movesOk;
      seconds += d.seconds ?? 0;
      if (d.puzzles + d.moves > 0 || (d.seconds ?? 0) >= 60) days++;
    }
    return { start, total, ok, seconds, days };
  });
}

/** Grade do heatmap: `weeks` colunas × 7 dias, com nível 0–3 de intensidade. */
export function heatmap(activity: Record<DateStr, DayActivity>, today: DateStr, weeks: number): { date: DateStr; count: number; level: 0 | 1 | 2 | 3; future: boolean }[][] {
  const dow = (parseDateStr(today).getDay() + 6) % 7;
  const first = addDays(today, -dow - (weeks - 1) * 7);
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(first, w * 7 + d);
      const count = dayTotal(activity[date]);
      const level = (count === 0 ? 0 : count < 10 ? 1 : count < 25 ? 2 : 3) as 0 | 1 | 2 | 3;
      col.push({ date, count, level, future: date > today });
    }
    cols.push(col);
  }
  return cols;
}

export interface WeakPoint {
  kind: 'theme' | 'opening';
  id: string;
  accuracy: number;
  attempts: number;
}

/** Os temas/aberturas com mais erros (mínimo de tentativas para não julgar cedo demais). */
export function weakPoints(state: AppState, n = 3, minAttempts = 5): WeakPoint[] {
  const list: WeakPoint[] = [];
  for (const [id, s] of Object.entries(state.themeStats)) if (s.attempts >= minAttempts) list.push({ kind: 'theme', id, accuracy: Math.round((s.correct / s.attempts) * 100), attempts: s.attempts });
  for (const [id, s] of Object.entries(state.openingStats ?? {}))
    if (s.attempts >= minAttempts) list.push({ kind: 'opening', id, accuracy: Math.round((s.correct / s.attempts) * 100), attempts: s.attempts });
  // Mais erros absolutos pesam junto com a taxa de acerto.
  const errors = (w: WeakPoint) => w.attempts * (1 - w.accuracy / 100);
  return list
    .filter((w) => w.accuracy < 90)
    .sort((a, b) => a.accuracy - b.accuracy || errors(b) - errors(a))
    .slice(0, n);
}
