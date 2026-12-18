import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import {
  buildOpening,
  cardKey,
  catalogName,
  countCards,
  customFromPgn,
  expectedMoves,
  filterOpenings,
  findTransposition,
  isUserMove,
  linePath,
  OpeningError,
  parseComment,
  parsePgn,
  pathTo,
  pendingIn,
  pickOpponentMove,
  playLine,
  userPositions,
  type OpeningData,
} from '../src/core/openings';
import { newCard, review } from '../src/core/srs';

const T = '2026-02-01';

const mini: OpeningData = {
  id: 'teste',
  name: 'Teste',
  eco: 'C00',
  side: 'black',
  level: 'iniciante',
  group: 'e4',
  idea: 'Ideia de teste.',
  plan: ['p'],
  mistakes: ['m'],
  lines: [
    { name: 'A', pgn: '1. e4 {comentário 1} e5 2. Nf3 Nc6' },
    { name: 'B', pgn: '1. e4 e5 2. Bc4 Nf6' },
    { name: 'C', pgn: '1. d4 d5 *' },
  ],
};

describe('parsePgn', () => {
  it('separa lances, números e comentários', () => {
    expect(parsePgn('1. e4 {Centro!} e5 2. Nf3?! Nc6 1-0')).toEqual([
      { san: 'e4', comment: 'Centro!' },
      { san: 'e5' },
      { san: 'Nf3' },
      { san: 'Nc6' },
    ]);
    expect(parsePgn('1... c5 $1')).toEqual([{ san: 'c5' }]);
  });

  it('ignora variações entre parênteses, mesmo aninhadas', () => {
    expect(parsePgn('1. e4 e5 (1... c5 2. Nf3 (2. c3) d6) 2. Nf3').map((m) => m.san)).toEqual(['e4', 'e5', 'Nf3']);
  });

  it('lê setas e casas destacadas dos comentários', () => {
    expect(parseComment('Ataca f7. [%cal Gc4f7,Rd8h4] [%csl Rf7]')).toEqual({
      text: 'Ataca f7.',
      shapes: [
        { orig: 'c4', dest: 'f7', brush: 'green' },
        { orig: 'd8', dest: 'h4', brush: 'red' },
        { orig: 'f7', brush: 'red' },
      ],
    });
    const [e4] = parsePgn('1. e4 {Centro. [%csl Ge4]}');
    expect(e4.comment).toBe('Centro.');
    expect(e4.shapes).toEqual([{ orig: 'e4', brush: 'green' }]);
  });
});

describe('árvore de aberturas', () => {
  const op = buildOpening(mini);

  it('une lances em comum', () => {
    expect(op.root.children.map((c) => c.san)).toEqual(['e4', 'd4']);
    const e5 = op.root.children[0].children[0];
    expect(e5.san).toBe('e5');
    expect(e5.children.map((c) => c.san)).toEqual(['Nf3', 'Bc4']);
    expect(op.root.children[0].comment).toBe('comentário 1');
    expect(e5.lines).toEqual(['A', 'B']);
  });

  it('identifica lances do usuário pelo lado', () => {
    const e4 = op.root.children[0];
    expect(isUserMove(op, e4)).toBe(false);
    expect(isUserMove(op, e4.children[0])).toBe(true);
  });

  it('gera uma posição de treino por FEN do usuário', () => {
    const pos = userPositions(op);
    expect(pos.size).toBe(4); // e5, Nc6, Nf6, d5
    expect(countCards(op, {}, T)).toEqual({ total: 4, due: 0, fresh: 4, learned: 0 });
  });

  it('rejeita lance ilegal com mensagem clara', () => {
    expect(() => buildOpening({ ...mini, lines: [{ name: 'X', pgn: '1. e5' }] })).toThrow(OpeningError);
  });

  it('adversário prefere ramos com posições pendentes', () => {
    const e5 = op.root.children[0].children[0];
    const cards: Record<string, ReturnType<typeof newCard>> = {};
    // Linha A já aprendida (agendada para o futuro).
    const nc6 = e5.children[0].children[0];
    cards[cardKey(op.id, nc6.fenBefore)] = review(newCard(T), 5, T);
    expect(pendingIn(op, e5.children[0], cards, T)).toBe(0);
    expect(pendingIn(op, e5.children[1], cards, T)).toBe(1);
    let bc4 = 0;
    let n = 0;
    const random = () => (n++ % 10) / 10;
    for (let i = 0; i < 100; i++) if (pickOpponentMove(op, e5, cards, T, random)?.san === 'Bc4') bc4++;
    expect(bc4).toBeGreaterThan(70);
  });

  it('modo linha única segue só a linha escolhida', () => {
    const e5 = op.root.children[0].children[0];
    for (let i = 0; i < 20; i++) expect(pickOpponentMove(op, e5, {}, T, Math.random, 'line', 'B')?.san).toBe('Bc4');
    expect(expectedMoves(e5.children[1], 'line', 'B').map((c) => c.san)).toEqual(['Nf6']);
    expect(linePath(op, 'B').map((n) => n.san)).toEqual(['e4', 'e5', 'Bc4', 'Nf6']);
  });

  it('modo relâmpago prefere ramos com erros', () => {
    const e5 = op.root.children[0].children[0];
    const nf6 = e5.children[1].children[0];
    const cards = { [cardKey(op.id, nf6.fenBefore)]: review(newCard(T), 1, T) };
    for (let i = 0; i < 20; i++) expect(pickOpponentMove(op, e5, cards, T, Math.random, 'errors')?.san).toBe('Bc4');
  });

  it('aceita transposições para posições do repertório', () => {
    const chess = new Chess();
    for (const m of ['e4', 'e5', 'Nf3', 'Nc6']) chess.move(m);
    expect(findTransposition(op, chess.fen())?.san).toBe('Nc6');
  });

  it('reconstrói o caminho até um nó', () => {
    const nc6 = op.root.children[0].children[0].children[0].children[0];
    expect(pathTo(nc6).map((n) => n.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  });
});

describe('dados de aberturas', () => {
  const dir = new URL('../data/openings/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

  it('existem as aberturas do repertório básico', () => {
    for (const id of ['italiana', 'siciliana', 'ruy-lopez', 'londres', 'francesa', 'caro-kann', 'gambito-da-dama-recusado', 'inglesa', 'nimzo-india']) {
      expect(files).toContain(`${id}.json`);
    }
    expect(files.length).toBeGreaterThanOrEqual(40);
  });

  it('cobre os três grupos e os dois lados', () => {
    const all = files.map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as OpeningData);
    for (const g of ['e4', 'd4', 'flanco'] as const) expect(filterOpenings(all, { group: g }).length).toBeGreaterThanOrEqual(4);
    expect(filterOpenings(all, { side: 'black' }).length).toBeGreaterThanOrEqual(10);
    expect(filterOpenings(all, { query: 'najdorf' }).map((o) => o.id)).toEqual(expect.arrayContaining(['siciliana', 'siciliana-najdorf']));
    expect(filterOpenings(all, { query: 'GRUNFELD' }).map((o) => o.id)).toContain('grunfeld');
    expect(filterOpenings(all, { onlyFavorites: true, favorites: ['petrov'] }).map((o) => o.id)).toEqual(['petrov']);
  });

  for (const f of files) {
    it(`${f}: formato válido e todos os lances legais`, () => {
      const data = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as OpeningData;
      expect(data.id).toBe(f.replace('.json', ''));
      expect(['white', 'black']).toContain(data.side);
      expect(['e4', 'd4', 'flanco']).toContain(data.group);
      expect(data.name && data.idea && data.eco).toBeTruthy();
      expect(data.plan.length).toBeGreaterThan(0);
      expect(data.mistakes.length).toBeGreaterThan(0);
      expect(data.lines.length).toBeGreaterThanOrEqual(3);
      expect(data.lines.length).toBeLessThanOrEqual(8);
      expect(new Set(data.lines.map((l) => l.name)).size).toBe(data.lines.length);
      const op = buildOpening(data); // lança OpeningError se houver lance ilegal
      expect(userPositions(op).size).toBeGreaterThan(2);
      // Sem variantes duplicadas: cada linha termina num nó diferente.
      const ends = data.lines.map((l) => linePath(op, l.name).map((n) => n.san).join(' '));
      expect(new Set(ends).size).toBe(ends.length);
      for (const trap of data.traps ?? []) {
        const steps = playLine(trap.pgn, `${f} / ${trap.name}`);
        // Se o PGN diz mate (#), tem de ser mate mesmo.
        const written = parsePgn(trap.pgn);
        steps.forEach((st, i) => {
          if (written[i].san.endsWith('#')) expect(st.san, `${trap.name}: ${written[i].san}`).toMatch(/#$/);
        });
        expect(trap.summary.length).toBeGreaterThan(10);
      }
    });
  }
});

describe('catálogo ECO', () => {
  const data = JSON.parse(readFileSync(new URL('../data/eco/catalog.json', import.meta.url), 'utf8')) as { rows: [string, string, string][] };
  const map = new Map(data.rows.map(([eco, name, moves]) => [moves, { eco, name }]));

  it('tem milhares de aberturas e acha o nome pelo prefixo mais longo', () => {
    expect(data.rows.length).toBeGreaterThan(3000);
    expect(catalogName(map, ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'])?.name).toMatch(/Najdorf/);
    expect(catalogName(map, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'h6', 'h3'])?.name).toMatch(/Berlin/);
  });

  it('os lances do catálogo são legais', () => {
    for (const [, , moves] of data.rows.filter((_, i) => i % 7 === 0)) {
      const chess = new Chess();
      for (const m of moves.split(' ')) chess.move(m);
    }
  });
});

describe('PGN próprio', () => {
  it('cria uma linha personalizada e rejeita lances ilegais', () => {
    const op = customFromPgn('Minha Escocesa', '[Event "x"]\n1. e4 e5 2. Nf3 Nc6 3. d4', 'white');
    expect(op.group).toBe('e4');
    expect(op.custom).toBe(true);
    expect(buildOpening(op).root.children[0].san).toBe('e4');
    expect(() => customFromPgn('X', '1. e4 e5 2. Ke3', 'white')).toThrow(OpeningError);
  });
});

import { customOpeningSchema } from '../src/core/schema';
import { inspectState } from '../src/core/storage';

describe('PGN importado: validação', () => {
  it('a linha importada passa no schema e sobrevive a salvar/carregar', () => {
    const op = customFromPgn('Minha Londres', '1. d4 d5 2. Bf4 Nf6 3. e3', 'white');
    expect(customOpeningSchema.safeParse(op).success).toBe(true);
    const back = inspectState({ version: 3, customOpenings: [op] });
    expect(back.dropped).toBe(0);
    expect(back.state.customOpenings[0].id).toBe(op.id);
  });
  it('mensagens claras para PGN vazio, grande demais, com FEN ou ilegal', () => {
    expect(() => customFromPgn('X', '   ', 'white')).toThrow('Cole os lances');
    expect(() => customFromPgn('X', '1. e4 '.repeat(5000), 'white')).toThrow('grande demais');
    expect(() => customFromPgn('X', '[FEN "8/8/8/8/8/8/8/K6k w - - 0 1"]\n1. Ka2', 'white')).toThrow('posição especial');
    expect(() => customFromPgn('X', '1. e4 e5 2. Ke3', 'white')).toThrow('o lance 2. Ke3 é ilegal');
  });
});
