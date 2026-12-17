import { describe, expect, it } from 'vitest';
import { defaultState, type AppState } from '../src/core/storage';
import { ACHIEVEMENTS, newlyUnlocked, weeklyGoal } from '../src/core/achievements';
import { nextAction } from '../src/core/recommend';
import { newCard } from '../src/core/srs';

const names = { theme: (id: string) => `T:${id}`, opening: (id: string) => `A:${id}` };
const day = (puzzles = 1, puzzlesOk = 1) => ({ puzzles, puzzlesOk, moves: 0, movesOk: 0 });
const TODAY = '2026-12-17'; // quinta-feira

function withSolved(s: AppState, n: number): AppState {
  for (let i = 0; i < n; i++) s.puzzles[`p${i}`] = { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] };
  return s;
}

describe('conquistas', () => {
  it('ids únicos e alvos positivos', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    const s = defaultState();
    for (const a of ACHIEVEMENTS) expect(a.progress(s, TODAY).target).toBeGreaterThan(0);
  });
  it('estado vazio não desbloqueia nada', () => {
    expect(newlyUnlocked(defaultState(), TODAY)).toEqual([]);
  });
  it('primeiro puzzle e 50 puzzles', () => {
    const s = withSolved(defaultState(), 50);
    const ids = newlyUnlocked(s, TODAY).map((a) => a.id);
    expect(ids).toContain('primeiro-puzzle');
    expect(ids).toContain('puzzles-50');
    expect(ids).not.toContain('puzzles-250');
  });
  it('não repete conquistas já registradas', () => {
    const s = withSolved(defaultState(), 1);
    s.achievements['primeiro-puzzle'] = TODAY;
    expect(newlyUnlocked(s, TODAY).map((a) => a.id)).not.toContain('primeiro-puzzle');
  });
  it('sequência de 3 dias', () => {
    const s = defaultState();
    for (const d of ['2026-12-15', '2026-12-16', '2026-12-17']) s.activity[d] = day();
    expect(newlyUnlocked(s, TODAY).map((a) => a.id)).toContain('sequencia-3');
  });
  it('quiz de estilo e trilha', () => {
    const s = defaultState();
    s.masters.style = 'tal';
    s.trails['iniciante-30'] = { start: TODAY, done: [1, 2, 3, 4, 5, 6, 7] };
    const ids = newlyUnlocked(s, TODAY).map((a) => a.id);
    expect(ids).toContain('estilo');
    expect(ids).toContain('trilha-7');
  });
});

describe('meta semanal', () => {
  it('conta dias desta semana (segunda a domingo)', () => {
    const s = defaultState();
    s.settings.weeklyDays = 3;
    s.activity['2026-12-13'] = day(); // domingo da semana passada: não conta
    s.activity['2026-12-14'] = day();
    s.activity['2026-12-16'] = day();
    expect(weeklyGoal(s, TODAY)).toEqual({ days: 2, target: 3, done: false });
    s.activity['2026-12-17'] = day();
    expect(weeklyGoal(s, TODAY).done).toBe(true);
  });
});

describe('próxima ação recomendada', () => {
  it('primeiro acesso: puzzle ou abertura conforme o objetivo', () => {
    const s = defaultState();
    expect(nextAction(s, TODAY, names).kind).toBe('first');
    expect(nextAction(s, TODAY, names).href).toContain('taticas');
    s.profile = { goal: 'aberturas', at: TODAY };
    expect(nextAction(s, TODAY, names).href).toBe('#/aberturas');
  });
  it('revisões de abertura vêm primeiro', () => {
    const s = defaultState();
    s.activity[TODAY] = day();
    s.openingCards['italiana|fen'] = { ...newCard(TODAY), due: '2026-12-10' };
    const r = nextAction(s, TODAY, names);
    expect(r.kind).toBe('reviewOpenings');
    expect(r.title).toContain('1 posição');
  });
  it('depois erros, depois sequência diária', () => {
    const s = defaultState();
    s.activity[TODAY] = day();
    s.puzzles.x = { attempts: 1, correct: 0, lastOk: false, themes: ['fork'], card: { ...newCard(TODAY), due: '2026-12-01' } };
    expect(nextAction(s, TODAY, names).kind).toBe('reviewErrors');
    delete s.puzzles.x.card;
    expect(nextAction(s, TODAY, names).kind).toBe('daily');
  });
  it('com a diária feita, sugere o ponto fraco', () => {
    const s = defaultState();
    s.activity[TODAY] = day();
    s.daily = { date: TODAY, level: 'iniciante', ids: ['a'], results: { a: true } };
    s.themeStats.pin = { attempts: 10, correct: 3 };
    const r = nextAction(s, TODAY, names);
    expect(r.kind).toBe('weak');
    expect(r.title).toBe('Treinar: T:pin');
    expect(r.href).toBe('#/taticas/pin/iniciante');
  });
  it('sem ponto fraco, continua de onde parou', () => {
    const s = defaultState();
    s.activity[TODAY] = day();
    s.daily = { date: TODAY, level: 'iniciante', ids: ['a'], results: { a: true } };
    s.last = { openingId: 'italiana', mode: 'learn', at: TODAY };
    expect(nextAction(s, TODAY, names)).toMatchObject({ kind: 'continue', href: '#/aberturas/italiana/aprender', title: 'Continuar: A:italiana' });
    delete s.last;
    expect(nextAction(s, TODAY, names).kind).toBe('explore');
  });
});
