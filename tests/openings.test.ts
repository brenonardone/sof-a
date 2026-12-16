import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { buildOpening, cardKey, countCards, isUserMove, OpeningError, parsePgn, pathTo, pendingIn, pickOpponentMove, userPositions, type OpeningData } from '../src/core/openings';
import { newCard, review } from '../src/core/srs';

const T = '2026-02-01';

const mini: OpeningData = {
  id: 'teste',
  name: 'Teste',
  eco: 'C00',
  side: 'black',
  level: 'iniciante',
  description: '',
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
    expect(countCards(op, {}, T)).toEqual({ total: 4, due: 0, fresh: 4 });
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

  it('reconstrói o caminho até um nó', () => {
    const nc6 = op.root.children[0].children[0].children[0].children[0];
    expect(pathTo(nc6).map((n) => n.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  });
});

describe('dados de aberturas', () => {
  const dir = new URL('../data/openings/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

  it('existem as aberturas do repertório básico', () => {
    for (const id of ['italiana', 'siciliana', 'ruy-lopez', 'londres', 'francesa', 'caro-kann', 'gambito-da-dama']) {
      expect(files).toContain(`${id}.json`);
    }
  });

  for (const f of files) {
    it(`${f}: formato válido e todos os lances legais`, () => {
      const data = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as OpeningData;
      expect(data.id).toBe(f.replace('.json', ''));
      expect(['white', 'black']).toContain(data.side);
      expect(data.name && data.description).toBeTruthy();
      expect(data.lines.length).toBeGreaterThan(0);
      const op = buildOpening(data); // lança OpeningError se houver lance ilegal
      expect(userPositions(op).size).toBeGreaterThan(2);
    });
  }
});
