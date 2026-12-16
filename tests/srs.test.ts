import { describe, expect, it } from 'vitest';
import { isDue, newCard, nextEf, qualityFrom, review, MIN_EF } from '../src/core/srs';
import { addDays, daysBetween } from '../src/core/dates';

const D = '2026-01-10';

describe('SM-2', () => {
  it('cartão novo vence hoje', () => {
    const c = newCard(D);
    expect(c.due).toBe(D);
    expect(isDue(c, D)).toBe(true);
    expect(isDue(c, addDays(D, -1))).toBe(false);
  });

  it('intervalos crescem 1 → 3 → 3×ef', () => {
    let c = newCard(D);
    c = review(c, 5, D);
    expect(c.interval).toBe(1);
    expect(c.due).toBe('2026-01-11');
    c = review(c, 5, c.due);
    expect(c.interval).toBe(3);
    const ef = c.ef;
    c = review(c, 5, c.due);
    expect(c.interval).toBe(Math.round(3 * nextEf(ef, 5)));
    expect(c.reps).toBe(3);
  });

  it('erro zera a sequência, conta lapso e agenda para amanhã', () => {
    let c = review(review(newCard(D), 5, D), 5, D);
    c = review(c, 1, D);
    expect(c.reps).toBe(0);
    expect(c.lapses).toBe(1);
    expect(c.interval).toBe(1);
    expect(daysBetween(D, c.due)).toBe(1);
  });

  it('fator de facilidade nunca fica abaixo do mínimo', () => {
    let c = newCard(D);
    for (let i = 0; i < 20; i++) c = review(c, 0, D);
    expect(c.ef).toBe(MIN_EF);
  });

  it('resposta perfeita aumenta ef; resposta difícil diminui', () => {
    expect(nextEf(2.5, 5)).toBeCloseTo(2.6);
    expect(nextEf(2.5, 3)).toBeLessThan(2.5);
  });

  it('não altera o cartão original', () => {
    const c = newCard(D);
    review(c, 5, D);
    expect(c.reps).toBe(0);
  });

  it('converte resultado em qualidade', () => {
    expect(qualityFrom({ correct: true, firstTry: true })).toBe(5);
    expect(qualityFrom({ correct: true, firstTry: true, usedHint: true })).toBe(3);
    expect(qualityFrom({ correct: true, firstTry: false })).toBe(2);
    expect(qualityFrom({ correct: false, firstTry: false })).toBe(1);
  });

  it('datas atravessam virada de mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
