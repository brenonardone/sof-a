import { describe, expect, it } from 'vitest';
import { adaptiveOrder, expected, updateRating } from '../src/core/rating';

describe('rating adaptativo', () => {
  it('expectativa é 50% contra puzzle de mesmo rating', () => {
    expect(expected(1500, 1500)).toBeCloseTo(0.5);
    expect(expected(1500, 1900)).toBeLessThan(0.1);
  });

  it('sobe ao acertar e desce ao errar', () => {
    const r = { value: 1200, games: 0 };
    expect(updateRating(r, 1200, true).value).toBe(1220);
    expect(updateRating(r, 1200, false).value).toBe(1180);
    expect(updateRating(r, 1200, true).games).toBe(1);
  });

  it('ajuste menor depois de 20 partidas e limites', () => {
    expect(updateRating({ value: 1200, games: 30 }, 1200, true).value).toBe(1210);
    expect(updateRating({ value: 400, games: 30 }, 1600, false).value).toBe(400);
  });

  it('acertar puzzle difícil vale mais do que fácil', () => {
    const r = { value: 1200, games: 5 };
    expect(updateRating(r, 1600, true).value - 1200).toBeGreaterThan(updateRating(r, 900, true).value - 1200);
  });

  it('ordena pelo rating, não resolvidos primeiro', () => {
    const list = [
      { id: 'a', rating: 900 },
      { id: 'b', rating: 1260 },
      { id: 'c', rating: 1500 },
      { id: 'd', rating: 1240 },
    ];
    expect(adaptiveOrder(list, 1200, (id) => id === 'b').map((p) => p.id)).toEqual(['d', 'c', 'a', 'b']);
  });
});
