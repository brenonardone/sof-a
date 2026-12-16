import { addDays, type DateStr } from './dates';

/**
 * Repetição espaçada no estilo SM-2 (SuperMemo 2), simplificada.
 *
 * Cada cartão guarda o fator de facilidade (ef), o intervalo em dias, quantas
 * revisões seguidas deram certo (reps), quantas vezes foi esquecido (lapses)
 * e a data da próxima revisão (due).
 */
export interface Card {
  ef: number;
  interval: number;
  reps: number;
  lapses: number;
  due: DateStr;
  last?: DateStr;
}

/** Qualidade da resposta, de 0 (branco total) a 5 (perfeito). Abaixo de 3 é erro. */
export type Quality = 0 | 1 | 2 | 3 | 4 | 5;

export const MIN_EF = 1.3;
export const INITIAL_EF = 2.5;

export function newCard(today: DateStr): Card {
  return { ef: INITIAL_EF, interval: 0, reps: 0, lapses: 0, due: today };
}

export function nextEf(ef: number, q: Quality): number {
  const updated = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return Math.max(MIN_EF, Math.round(updated * 100) / 100);
}

/** Aplica uma revisão e devolve um novo cartão (não altera o original). */
export function review(card: Card, q: Quality, today: DateStr): Card {
  const ef = nextEf(card.ef, q);
  if (q < 3) {
    // Errou: recomeça a sequência e revisa amanhã.
    return { ef, interval: 1, reps: 0, lapses: card.lapses + 1, due: addDays(today, 1), last: today };
  }
  const reps = card.reps + 1;
  let interval: number;
  if (reps === 1) interval = 1;
  else if (reps === 2) interval = 3;
  else interval = Math.round(card.interval * ef);
  return { ef, interval, reps, lapses: card.lapses, due: addDays(today, interval), last: today };
}

export function isDue(card: Card | undefined, today: DateStr): boolean {
  return card !== undefined && card.due <= today;
}

/**
 * Converte o resultado de um exercício em qualidade SM-2:
 * acertou de primeira → 5 (ou 4 se demorou/usou dica), acertou após erro → 2, errou → 1.
 */
export function qualityFrom(result: { correct: boolean; firstTry: boolean; usedHint?: boolean }): Quality {
  if (!result.correct) return 1;
  if (!result.firstTry) return 2;
  return result.usedHint ? 3 : 5;
}
