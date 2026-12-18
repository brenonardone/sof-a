import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { dailySet, fromRow, LEVELS, levelOf, PuzzleSession, rng, THEMES, type Puzzle, type PuzzleFile, type PuzzleRow } from '../src/core/puzzles';
import { uciToMove } from '../src/core/moves';

// Puzzle real do Lichess (CC0): 0000D — garfo com Dd6.
const sample: Puzzle = fromRow([
  '0000D',
  '5rk1/1p3ppp/pq3b2/8/8/1P1Q1N2/P4PPP/3R2K1 w - - 2 27',
  'd3d6 f8d8 d6d8 f6d8',
  1460,
  'advantage endgame short',
]);

describe('PuzzleSession', () => {
  it('o usuário joga o lado oposto ao primeiro lance', () => {
    const s = new PuzzleSession(sample);
    expect(s.userColor).toBe('black');
    s.playNext();
    expect(s.chess.turn()).toBe('b');
  });

  it('aceita a solução e resolve o puzzle', () => {
    const s = new PuzzleSession(sample);
    s.playNext();
    expect(s.tryMove('f8d8')).toBe('correct');
    s.playNext();
    expect(s.tryMove('f6d8')).toBe('solved');
    expect(s.done).toBe(true);
    expect(s.firstTry).toBe(true);
  });

  it('rejeita lance errado e conta o erro', () => {
    const s = new PuzzleSession(sample);
    s.playNext();
    expect(s.tryMove('b6b3')).toBe('wrong');
    expect(s.mistakes).toBe(1);
    expect(s.firstTry).toBe(false);
    expect(s.hintSquare()).toBe('f8');
    expect(s.usedHint).toBe(true);
    expect(s.solutionSan()).toEqual(['Rd8', 'Qxd8+', 'Bxd8']);
  });

  it('aceita mate alternativo', () => {
    // Dois mates em 1 possíveis: Ta8# e Tb8# (rei em h8 preso pelos próprios peões).
    const p: Puzzle = { id: 'x', fen: '7k/2p3pp/8/8/8/8/R4PPP/1R4K1 b - - 0 1', moves: ['c7c6', 'a2a8'], rating: 600, themes: ['mateIn1'] };
    const s = new PuzzleSession(p);
    s.playNext();
    expect(s.tryMove('b1b8')).toBe('solved');
  });
});

describe('níveis e sequência diária', () => {
  it('classifica rating em níveis', () => {
    expect(levelOf(800)).toBe('iniciante');
    expect(levelOf(1400)).toBe('intermediario');
    expect(levelOf(2299)).toBe('avancado');
    expect(levelOf(2300)).toBe('mestre');
  });

  it('rng é determinístico', () => {
    const a = rng(42);
    const b = rng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  const byTheme: Record<string, Puzzle[]> = {};
  for (const th of ['fork', 'pin', 'mateIn1']) {
    byTheme[th] = Array.from({ length: 30 }, (_, i) => ({ ...sample, id: `${th}${i}`, rating: 800 + i * 50, themes: [th] }));
  }

  it('sequência diária tem 10 puzzles do nível, sem repetir, estável por data', () => {
    const a = dailySet('2026-05-01', 'iniciante', byTheme);
    const b = dailySet('2026-05-01', 'iniciante', byTheme);
    const c = dailySet('2026-05-02', 'iniciante', byTheme);
    expect(a).toHaveLength(10);
    expect(new Set(a.map((p) => p.id)).size).toBe(10);
    expect(a.every((p) => levelOf(p.rating) === 'iniciante')).toBe(true);
    expect(a.map((p) => p.id)).toEqual(b.map((p) => p.id));
    expect(a.map((p) => p.id)).not.toEqual(c.map((p) => p.id));
    expect(new Set(a.flatMap((p) => p.themes)).size).toBe(3);
  });

  it('evita puzzles já resolvidos', () => {
    const solved = new Set(byTheme.fork.slice(0, 5).map((p) => p.id));
    const a = dailySet('2026-05-01', 'iniciante', byTheme, solved);
    expect(a.some((p) => solved.has(p.id))).toBe(false);
  });
});

describe('dados de puzzles gerados', () => {
  const dir = new URL('../data/puzzles/', import.meta.url);
  const read = (f: string) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as PuzzleFile & { level: string };

  it('existe um arquivo por tema e nível, sem puzzles repetidos', () => {
    const ids = new Set<string>();
    let total = 0;
    for (const th of THEMES) {
      expect(readdirSync(new URL(`${th}/`, dir)).sort()).toEqual(LEVELS.map((l) => `${l}.json`).sort());
      for (const l of LEVELS) {
        const data = read(`${th}/${l}.json`);
        expect(data.theme).toBe(th);
        expect(data.level).toBe(l);
        for (const row of data.puzzles) {
          expect(levelOf(row[3])).toBe(l);
          ids.add(row[0]);
          total++;
        }
      }
    }
    expect(ids.size, 'cada puzzle entra em um tema só').toBe(total);
    expect(total).toBeGreaterThanOrEqual(15000);
    expect(THEMES.length).toBeGreaterThanOrEqual(30);
  });

  // Um teste por tema: a validação completa é pesada em runners lentos.
  for (const th of THEMES) {
    it(`${th}: todos os puzzles são legais e o tema confere`, { timeout: 60_000 }, () => {
      for (const l of LEVELS) {
        for (const row of read(`${th}/${l}.json`).puzzles) {
          const p = fromRow(row);
          const chess = new Chess(p.fen);
          for (const uci of p.moves) chess.move(uciToMove(uci)); // lança erro se ilegal
          if (p.themes.includes('mateIn1') || p.themes.includes('mateIn2')) expect(chess.isCheckmate()).toBe(true);
        }
      }
    });
  }

  it('aberturas.json: famílias existentes e todos os lances legais', { timeout: 60_000 }, () => {
    const data = JSON.parse(readFileSync(new URL('aberturas.json', dir), 'utf8')) as Record<string, PuzzleRow[]>;
    const families = new Set(readdirSync(new URL('../data/openings/', import.meta.url)).map((f) => f.replace('.json', '')));
    expect(Object.keys(data).length).toBeGreaterThanOrEqual(50);
    for (const [id, rows] of Object.entries(data)) {
      expect(families.has(id), id).toBe(true);
      for (const row of rows) {
        const chess = new Chess(row[1]);
        for (const uci of row[2].split(' ')) chess.move(uciToMove(uci));
      }
    }
  });
});

describe('sequência diária com temas carregados aos poucos', () => {
  it('carregar só os primeiros temas sorteados dá o mesmo resultado', async () => {
    const { loadTheme, dailyThemes } = await import('../src/core/puzzles');
    const full: Record<string, Puzzle[]> = {};
    for (const th of THEMES) full[th] = await loadTheme(th);
    for (const level of ['iniciante', 'intermediario', 'avancado'] as const) {
      for (const date of ['2026-12-17', '2027-01-01', '2027-03-15']) {
        const order = dailyThemes(date, level).slice(0, 10);
        const partial = Object.fromEntries(order.map((th) => [th, full[th]]));
        const a = dailySet(date, level, full).map((p) => p.id);
        const b = dailySet(date, level, partial, new Set(), 10, THEMES).map((p) => p.id);
        expect(b).toEqual(a);
      }
    }
  });
});
