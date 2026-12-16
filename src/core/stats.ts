import { addDays, type DateStr } from './dates';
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
