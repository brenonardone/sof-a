/** Casos extras dos módulos de src/core: carregamento de dados, explicações e caminhos de erro. */
import { describe, expect, it } from 'vitest';
import { START_FEN, allOpenings, findOpening, openingIndex } from '../src/core/openings';
import { loadAll, loadLevel, loadTheme, PuzzleSession, fromRow, THEMES } from '../src/core/puzzles';
import { hintSquares, hintText, moveIdea, whyWrong } from '../src/core/explain';
import { allMasters, findMaster, initials, lifespan } from '../src/core/masters';
import { isDue, newCard, nextEf, qualityFrom, review, MIN_EF } from '../src/core/srs';
import { sanToPt } from '../src/core/moves';

describe('dados carregados sob demanda', () => {
  it('cada tema de puzzle carrega e fica em cache', async () => {
    const a = await loadLevel('fork', 'iniciante');
    expect(a.length).toBeGreaterThan(50);
    expect(await loadLevel('fork', 'iniciante')).toBe(a);
    expect((await loadTheme('fork')).length).toBeGreaterThan(300);
    expect(await loadTheme('tema-que-nao-existe')).toEqual([]);
  });
  it('loadAll junta todos os temas sem repetir ids', async () => {
    const all = await loadAll();
    expect(all.size).toBeGreaterThan(THEMES.length * 100);
  });
  it('índice de aberturas: textos em notação portuguesa e linhas próprias marcadas', () => {
    const idx = openingIndex([{ id: 'meu-x', name: 'Minha', eco: '—', side: 'white', level: 'iniciante', group: 'e4', idea: 'Ideia com Nf3.', plan: [], mistakes: [], lines: [{ name: 'L', pgn: '1. e4 e5' }] }]);
    expect(idx.find((o) => o.id === 'meu-x')?.custom).toBe(true);
    expect(idx.find((o) => o.id === 'meu-x')?.idea).toBe('Ideia com Nf3.');
    expect(allOpenings().length).toBe(openingIndex().length);
    expect(findOpening('nao-existe')).toBeUndefined();
    expect(findOpening('italiana')?.name).toBe('Abertura Italiana');
  });
});

describe('PuzzleSession', () => {
  const p = fromRow(['t1', '6k1/p4ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', 'a7a6 d1d8', 1000, 'mateIn1 backRankMate']);
  it('dica, solução e lance errado', () => {
    const s = new PuzzleSession(p);
    s.playNext();
    expect(s.userColor).toBe('white');
    expect(s.hintSquare()).toBe('d1');
    expect(s.usedHint).toBe(true);
    expect(s.solutionSan()).toEqual(['Rd8#']);
    expect(s.tryMove('d1d2')).toBe('wrong');
    expect(s.firstTry).toBe(false);
    expect(s.tryMove('d1d8')).toBe('solved');
    expect(s.tryMove('d1d8')).toBe('wrong');
    expect(s.playNext()).toBeUndefined();
  });
});

describe('explicações', () => {
  it('ideia do lance: roque, desenvolvimento, captura, xeque', () => {
    expect(moveIdea(START_FEN, 'Nf3')).toMatch(/Desenvolve o cavalo/);
    expect(moveIdea('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O')).toMatch(/rei/i);
    expect(moveIdea('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5')).toMatch(/Captura/);
  });
  it('por que o lance falha: rei, dama cedo, peão lateral, mesma peça', () => {
    expect(whyWrong(START_FEN, 'a4')).toMatch(/peão lateral/);
    expect(whyWrong('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Ke2')).toMatch(/rei/);
    expect(whyWrong('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Qh5')).toMatch(/Dama cedo/);
    expect(whyWrong('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'Qg5')).toMatch(/captur|defesa|valor|Dama/);
  });
  it('dicas em 3 níveis e casas destacadas', () => {
    expect(hintText(START_FEN, 'Nf3', 1, sanToPt)).toBe('Dica: mova o cavalo (de g1).');
    expect(hintText(START_FEN, 'Nf3', 2, sanToPt)).toBe('Dica: a casa de destino é f3.');
    expect(hintText(START_FEN, 'Nf3', 3, sanToPt)).toMatch(/^Resposta: Cf3\./);
    expect(hintText('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O', 1, sanToPt)).toMatch(/segurança do rei/);
    expect(hintSquares(START_FEN, 'e4', 1)).toEqual({ from: 'e2' });
    expect(hintSquares(START_FEN, 'e4', 2)).toEqual({ from: 'e2', to: 'e4' });
  });
});

describe('mestres', () => {
  it('lista ordenada, busca, iniciais e datas', () => {
    const all = allMasters();
    expect(all.length).toBeGreaterThanOrEqual(30);
    expect(findMaster('tal')?.name).toBe('Mikhail Tal');
    expect(findMaster('ninguem')).toBeUndefined();
    expect(initials('José Raúl Capablanca')).toBe('JC');
    expect(lifespan({ born: 1936, died: 1992 })).toBe('1936–1992');
    expect(lifespan({ born: 1990, died: null })).toMatch(/1990/);
  });
});

describe('SM-2', () => {
  it('fator de facilidade nunca cai abaixo do mínimo', () => {
    let ef = 2.5;
    for (let i = 0; i < 20; i++) ef = nextEf(ef, 0);
    expect(ef).toBe(MIN_EF);
  });
  it('erro zera repetições e volta amanhã; acertos espaçam', () => {
    const c0 = newCard('2026-01-01');
    expect(isDue(c0, '2026-01-01')).toBe(true);
    const c1 = review(c0, 5, '2026-01-01');
    const c2 = review(c1, 5, c1.due);
    expect(c2.interval).toBeGreaterThan(c1.interval);
    const miss = review(c2, 1, c2.due);
    expect(miss.reps).toBe(0);
    expect(miss.lapses).toBe(1);
    expect(isDue(undefined, '2026-01-01')).toBe(false);
  });
  it('qualidade a partir do resultado', () => {
    expect(qualityFrom({ correct: true, firstTry: true })).toBe(5);
    expect(qualityFrom({ correct: false, firstTry: false })).toBeLessThan(3);
    expect(qualityFrom({ correct: true, firstTry: true, usedHint: true })).toBeLessThan(5);
  });
});
