import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { parsePgn } from '../src/core/openings';
import { filterGames, gamesOfMaster, guessPercent, guessPlies, guessPoints, matchesGame, type GameSummary, type StudyGame } from '../src/core/games';
import { allEndgames, outcome, userEval, userSide, type Endgame } from '../src/core/endgames';

const dir = new URL('../data/games/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json');
const games = files.map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as StudyGame);
const index = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')) as GameSummary[];
const masters = new Set(readdirSync(new URL('../data/masters/', import.meta.url)).map((f) => f.replace('.json', '')));

describe('partidas comentadas (data/games)', () => {
  it('tem pelo menos 150 partidas, com ids únicos e índice em dia', () => {
    expect(games.length).toBeGreaterThanOrEqual(150);
    expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
    expect(index.map((g) => g.id).sort()).toEqual(games.map((g) => g.id).sort());
    for (const g of games) expect(`${g.id}.json`).toBe(files.find((f) => f === `${g.id}.json`));
  });

  it('não repete a mesma partida (mesmos lances)', () => {
    const seen = new Set<string>();
    for (const g of games) {
      const key = parsePgn(g.pgn).map((m) => m.san).join(' ');
      expect(seen.has(key), g.id).toBe(false);
      seen.add(key);
    }
  });

  it.each(games.map((g) => [g.id, g] as const))('%s: lances legais, resultado, quiz e links', (_id, g) => {
    for (const k of ['white', 'black', 'event', 'context', 'why', 'source'] as const) expect(g[k], k).toBeTruthy();
    expect(['1-0', '0-1']).toContain(g.result);
    expect(g.lessons.length).toBeGreaterThanOrEqual(1);
    const moves = parsePgn(g.pgn);
    expect(moves.length).toBe(g.plies);
    const chess = new Chess();
    const fens: string[] = [];
    for (const m of moves) {
      fens.push(chess.fen());
      expect(() => chess.move(m.san), `${g.id}: ${m.san}`).not.toThrow();
    }
    // momentos-chave têm comentário
    for (const k of g.key) expect(moves[k]?.comment, `${g.id} lance ${k}`).toBeTruthy();
    // quiz: 3 perguntas, resposta = lance jogado, opções legais e distintas
    expect(g.quiz.length).toBe(3);
    for (const q of g.quiz) {
      const ply = (q.moveNo - 1) * 2 + (q.color === 'b' ? 1 : 0);
      expect(q.game).toBe(g.id);
      expect(q.options[q.answer]).toBe(moves[ply].san);
      expect(new Set(q.options).size).toBe(q.options.length);
      for (const o of q.options) expect(() => new Chess(fens[ply]).move(o), `${g.id} quiz ${o}`).not.toThrow();
    }
    // adivinhe o lance: lado do vencedor e alternativas legais
    expect(g.guess.side).toBe(g.result === '1-0' ? 'w' : 'b');
    for (const [ply, alts] of Object.entries(g.guess.alts)) for (const a of alts) expect(() => new Chess(fens[Number(ply)]).move(a), `${g.id} alt ${a}`).not.toThrow();
    // links internos
    if (g.opening.id) expect(existsSync(new URL(`../data/openings/${g.opening.id}.json`, import.meta.url)), g.opening.id).toBe(true);
    for (const m of g.masters) expect(masters.has(m), m).toBe(true);
  });
});

describe('lógica das partidas', () => {
  const g = { guess: { side: 'w' as const, alts: { '6': ['Nf3'] } } };
  it('pontua o "Adivinhe o lance"', () => {
    expect(guessPoints(g, 6, 'Bc4', 'Bc4')).toBe(3);
    expect(guessPoints(g, 6, 'Nf3', 'Bc4')).toBe(1);
    expect(guessPoints(g, 6, 'a3', 'Bc4')).toBe(0);
    expect(guessPercent(4, 2)).toBe(67);
    expect(guessPercent(0, 0)).toBe(0);
  });
  it('lista os lances do vencedor a partir do 4º lance', () => {
    const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 1-0';
    expect(guessPlies({ guess: { side: 'w', alts: {} }, pgn })).toEqual([6, 8]);
    expect(guessPlies({ guess: { side: 'b', alts: {} }, pgn })).toEqual([7, 9]);
  });
  it('filtra por mestre, tema, época, nível, abertura, coleção, favoritas e busca', () => {
    expect(filterGames(index, { master: 'tal' }).every((x) => x.masters.includes('tal'))).toBe(true);
    expect(filterGames(index, { theme: 'final' }).length).toBeGreaterThan(5);
    expect(filterGames(index, { era: 'romantica' }).every((x) => x.year < 1886)).toBe(true);
    expect(filterGames(index, { q: 'fischer 1956' }).map((x) => x.id)).toContain('byrne-fischer-1956');
    const first = index[0];
    expect(matchesGame(first, { onlyFavorites: true, favorites: [] })).toBe(false);
    expect(matchesGame(first, { onlyFavorites: true, favorites: [first.id] })).toBe(true);
    const withOpening = index.find((x) => x.opening.id)!;
    expect(filterGames(index, { opening: withOpening.opening.id }).length).toBeGreaterThan(0);
  });
  it('cobre as partidas e coleções pedidas', () => {
    const ids = new Set(index.map((x) => x.id));
    for (const id of ['anderssen-kieseritzky-1851', 'anderssen-dufresne-1852', 'morphy-opera-1858', 'byrne-fischer-1956', 'kasparov-topalov-1999', 'deepblue-kasparov-1997-6', 'mecking-tan-1973'])
      expect(ids.has(id), id).toBe(true);
    for (const grp of ['famosa', 'mundial', 'mulheres', 'brasileiros', 'jovens', 'mestres']) expect(index.some((x) => x.group === grp), grp).toBe(true);
  });
});

describe('partidas de um mestre', () => {
  it('lista as vitórias do mestre primeiro e respeita o limite', () => {
    const list = gamesOfMaster('anderssen', 5, 'Anderssen');
    expect(list.length).toBeGreaterThanOrEqual(3);
    expect(list.length).toBeLessThanOrEqual(5);
    expect(list.every((g) => g.masters.includes('anderssen'))).toBe(true);
    const won = list.map((g) => (g.result === '1-0' && g.white.includes('Anderssen')) || (g.result === '0-1' && g.black.includes('Anderssen')));
    expect(won.indexOf(false) === -1 || won.slice(won.indexOf(false)).every((w) => !w)).toBe(true);
    expect(won[0]).toBe(true);
  });
});

describe('finais essenciais', () => {
  const list = allEndgames();
  it('tem os finais pedidos com FEN válido', () => {
    for (const id of ['lucena', 'philidor', 'oposicao', 'regra-do-quadrado', 'torre-contra-peao', 'bispos-cores-opostas', 'dama-contra-peao']) expect(list.some((e) => e.id === id), id).toBe(true);
    for (const e of list) {
      expect(() => new Chess(e.fen), e.id).not.toThrow();
      expect(e.idea && e.rule && e.hint, e.id).toBeTruthy();
      expect(['mate', 'promote', 'capture', 'stop', 'draw']).toContain(e.goal);
    }
  });
  const e = (over: Partial<Endgame>): Endgame => ({ id: 't', name: 't', fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'mate', maxMoves: 10, idea: '', rule: '', hint: '', ...over });
  it('reconhece mate, empate, vitória perdida e limite de lances', () => {
    const mate = 'k7/1Q6/1K6/8/8/8/8/8 b - - 0 1';
    expect(outcome(e({ goal: 'mate' }), mate, 3, undefined)).toMatchObject({ done: true, ok: true });
    const stalemate = 'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1';
    expect(outcome(e({ goal: 'mate' }), stalemate, 3, undefined)).toMatchObject({ done: true, ok: false });
    const kq = '4k3/8/8/8/8/8/8/3QK3 b - - 0 1';
    expect(outcome(e({ goal: 'mate' }), kq, 3, 0.5)).toMatchObject({ done: true, ok: false });
    expect(outcome(e({ goal: 'mate' }), kq, 3, 50)).toEqual({ done: false });
    expect(outcome(e({ goal: 'mate', maxMoves: 3 }), kq, 3, 50)).toMatchObject({ done: true, ok: false });
  });
  it('defesa: segura N lances ou cai', () => {
    const fen = '4k3/7R/1r6/3KP3/8/8/8/8 w - - 0 1';
    const d = e({ goal: 'draw', side: 'b', maxMoves: 5 });
    expect(userSide(d)).toBe('b');
    expect(outcome(d, fen, 5, 0)).toMatchObject({ done: true, ok: true });
    expect(outcome(d, fen, 2, -5)).toMatchObject({ done: true, ok: false });
    expect(outcome(d, fen, 2, 0)).toEqual({ done: false });
  });
  it('alcançar o peão (regra do quadrado) e capturar peões', () => {
    expect(outcome(e({ goal: 'stop', fen: '' }), '7k/8/8/8/8/8/K7/8 b - - 0 1', 4, 0)).toMatchObject({ done: true, ok: true });
    expect(outcome(e({ goal: 'capture' }), '8/8/8/8/8/2k5/K7/7R b - - 0 1', 4, 20)).toMatchObject({ done: true, ok: true });
    expect(outcome(e({ goal: 'capture' }), '8/8/8/8/8/2k5/Kp6/7R b - - 0 1', 4, 20)).toEqual({ done: false });
  });
  it('converte a avaliação do motor para o lado do usuário', () => {
    expect(userEval({ cp: 1.5 }, 'b')).toBe(-1.5);
    expect(userEval({ mate: 3 }, 'w')).toBe(100);
    expect(userEval({ mate: 3 }, 'b')).toBe(-100);
    expect(userEval(undefined, 'w')).toBe(0);
  });
});
