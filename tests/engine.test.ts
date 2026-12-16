import { describe, expect, it } from 'vitest';
import { formatEval, parseInfo } from '../src/engine/stockfish';

describe('leitura do Stockfish', () => {
  it('converte para o ponto de vista das brancas', () => {
    const l = 'info depth 12 seldepth 15 multipv 1 score cp 35 nodes 1000 pv e2e4 e7e5 g1f3';
    expect(parseInfo(l, true)).toEqual({ depth: 12, cp: 0.35, mate: undefined, pv: ['e2e4', 'e7e5', 'g1f3'] });
    expect(parseInfo(l, false)?.cp).toBe(-0.35);
    expect(parseInfo('info depth 5 score mate 2 pv d1h5', true)?.mate).toBe(2);
    expect(parseInfo('info string NNUE loaded', true)).toBeUndefined();
  });

  it('formata a avaliação em português', () => {
    expect(formatEval({ depth: 10, cp: 0.1, pv: [] })).toBe('+0,10 (equilibrado)');
    expect(formatEval({ depth: 10, cp: -2, pv: [] })).toMatch(/pretas bem melhor/);
    expect(formatEval({ depth: 10, mate: -3, pv: [] })).toBe('Mate em 3 para as pretas');
  });
});
