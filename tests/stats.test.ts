import { describe, expect, it } from 'vitest';
import { defaultState, normalizeState, Store, type KeyValueStore } from '../src/core/storage';
import { accuracy, dueOpeningCards, duePuzzleErrors, lastDays, puzzleErrors, recordOpeningMove, recordPuzzle, streak } from '../src/core/stats';

const T = '2026-03-10';

describe('estatísticas', () => {
  it('conta a sequência de dias', () => {
    const a = {
      '2026-03-08': { puzzles: 1, puzzlesOk: 1, moves: 0, movesOk: 0 },
      '2026-03-09': { puzzles: 0, puzzlesOk: 0, moves: 3, movesOk: 2 },
    };
    expect(streak(a, T)).toBe(2); // hoje ainda sem treino: conta até ontem
    expect(streak({ ...a, [T]: { puzzles: 1, puzzlesOk: 0, moves: 0, movesOk: 0 } }, T)).toBe(3);
    expect(streak({ '2026-03-07': a['2026-03-08'] }, T)).toBe(0);
  });

  it('calcula acertos e últimos dias', () => {
    const a = { [T]: { puzzles: 4, puzzlesOk: 3, moves: 6, movesOk: 4 } };
    expect(accuracy(a)).toBe(70);
    expect(accuracy({})).toBeNull();
    const days = lastDays(a, T, 3);
    expect(days.map((d) => d.date)).toEqual(['2026-03-08', '2026-03-09', T]);
    expect(days[2]).toMatchObject({ total: 10, ok: 7 });
  });

  it('puzzle errado entra na revisão e sai após 3 acertos', () => {
    const s = defaultState();
    recordPuzzle(s, T, 'p1', ['fork'], { correct: true, firstTry: false, usedHint: false });
    expect(puzzleErrors(s)).toEqual(['p1']);
    expect(duePuzzleErrors(s, T)).toEqual([]);
    expect(duePuzzleErrors(s, '2026-03-11')).toEqual(['p1']);
    expect(s.themeStats.fork).toEqual({ attempts: 1, correct: 0 });
    for (let i = 0; i < 3; i++) recordPuzzle(s, T, 'p1', ['fork'], { correct: true, firstTry: true, usedHint: false });
    expect(puzzleErrors(s)).toEqual([]);
    expect(s.activity[T]).toMatchObject({ puzzles: 4, puzzlesOk: 3 });
  });

  it('lance de abertura cria cartão agendado', () => {
    const s = defaultState();
    recordOpeningMove(s, T, 'italiana|fen', { correct: true, firstTry: true });
    expect(s.openingCards['italiana|fen'].due).toBe('2026-03-11');
    expect(dueOpeningCards(s, T)).toEqual([]);
    expect(dueOpeningCards(s, '2026-03-11')).toEqual(['italiana|fen']);
  });
});

describe('armazenamento', () => {
  function memory(): KeyValueStore & { data: Map<string, string> } {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  }

  it('salva, recarrega, exporta e importa', () => {
    const mem = memory();
    const a = new Store(mem);
    a.update((s) => (s.settings.theme = 'dark'));
    expect(new Store(mem).state.settings.theme).toBe('dark');
    const json = a.exportJson();
    const b = new Store(memory());
    b.importJson(json);
    expect(b.state.settings.theme).toBe('dark');
  });

  it('rejeita arquivo inválido e completa campos faltando', () => {
    expect(() => normalizeState({ foo: 1 })).toThrow();
    expect(() => new Store(memory()).importJson('não é json')).toThrow();
    const s = normalizeState({ version: 1, settings: { theme: 'light' } });
    expect(s.settings.level).toBe('iniciante');
    expect(s.puzzles).toEqual({});
  });

  it('recupera de dados corrompidos', () => {
    const mem = memory();
    mem.setItem('sofia:v1', '{quebrado');
    expect(new Store(mem).state).toEqual(defaultState());
  });
});

import { heatmap, weakPoints, weekly } from '../src/core/stats';

describe('progresso v2', () => {
  const act = {
    '2026-03-02': { puzzles: 4, puzzlesOk: 2, moves: 0, movesOk: 0, seconds: 300 }, // segunda
    '2026-03-08': { puzzles: 30, puzzlesOk: 20, moves: 0, movesOk: 0 }, // domingo
    '2026-03-10': { puzzles: 1, puzzlesOk: 1, moves: 2, movesOk: 2 },
  };

  it('agrupa por semana (segunda a domingo)', () => {
    const w = weekly(act, '2026-03-11', 3);
    expect(w.map((x) => x.start)).toEqual(['2026-02-23', '2026-03-02', '2026-03-09']);
    expect(w[1]).toMatchObject({ total: 34, ok: 22, seconds: 300, days: 2 });
    expect(w[2]).toMatchObject({ total: 3, ok: 3, days: 1 });
  });

  it('monta o heatmap com níveis de intensidade', () => {
    const cols = heatmap(act, '2026-03-11', 2);
    expect(cols).toHaveLength(2);
    expect(cols[0][0]).toMatchObject({ date: '2026-03-02', level: 1 });
    expect(cols[0][6]).toMatchObject({ date: '2026-03-08', level: 3 });
    expect(cols[1][3].future).toBe(true);
  });

  it('lista os pontos fracos, piores primeiro', () => {
    const st = {
      themeStats: { fork: { attempts: 10, correct: 3 }, pin: { attempts: 10, correct: 9 }, skewer: { attempts: 2, correct: 0 }, mateIn1: { attempts: 8, correct: 6 } },
      openingStats: { siciliana: { attempts: 20, correct: 10 } },
    } as never;
    expect(weakPoints(st).map((w) => w.id)).toEqual(['fork', 'siciliana', 'mateIn1']);
  });
});
