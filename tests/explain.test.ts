import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { hintText, moveIdea, whyWrong } from '../src/core/explain';

const fenAfter = (...moves: string[]) => {
  const c = new Chess();
  for (const m of moves) c.move(m);
  return c.fen();
};
const id = (s: string) => s;

describe('moveIdea', () => {
  it('reconhece centro, desenvolvimento, roque e capturas', () => {
    expect(moveIdea(fenAfter(), 'e4')).toMatch(/centro/);
    expect(moveIdea(fenAfter('e4', 'e5'), 'Nf3')).toMatch(/Desenvolve o cavalo/);
    expect(moveIdea(fenAfter('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'), 'Ng5')).toBeTruthy();
    expect(moveIdea(fenAfter('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'), 'O-O')).toMatch(/Roque/);
    expect(moveIdea(fenAfter('e4', 'd5'), 'exd5')).toMatch(/Captura o peão/);
    expect(moveIdea(fenAfter('d4', 'Nf6'), 'c4')).toMatch(/flanco/);
  });
});

describe('whyWrong', () => {
  it('detecta mate permitido', () => {
    // Depois de 1.f3 e5, o lance 2.g4?? permite Qh4#.
    expect(whyWrong(fenAfter('f3', 'e5'), 'g4')).toMatch(/mate/);
  });

  it('detecta peça pendurada', () => {
    // 1.e4 e5 2.Nf3 Nc6 3.Ng5?? – cavalo atacado pela dama e sem defesa.
    expect(whyWrong(fenAfter('e4', 'e5', 'Nf3', 'Nc6'), 'Ng5')).toMatch(/cavalo em g5 sem defesa/);
    // 2...Qg5?? – a dama pode ser capturada por peça menor (cavalo).
    expect(whyWrong(fenAfter('e4', 'e5', 'Nf3'), 'Qg5')).toMatch(/dama em g5/i);
  });

  it('usa princípios de abertura', () => {
    expect(whyWrong(fenAfter('e4', 'e5'), 'Ke2')).toMatch(/rocar/);
    expect(whyWrong(fenAfter('e4', 'e5'), 'Qf3')).toMatch(/Dama cedo/);
    expect(whyWrong(fenAfter('e4', 'e5'), 'a4')).toMatch(/peão lateral/);
  });
});

describe('hintText', () => {
  it('é progressiva: peça, casa, resposta', () => {
    const fen = fenAfter('e4', 'e5');
    expect(hintText(fen, 'Nf3', 1, id)).toMatch(/cavalo/);
    expect(hintText(fen, 'Nf3', 2, id)).toMatch(/f3/);
    expect(hintText(fen, 'Nf3', 3, id)).toMatch(/Resposta: Nf3/);
  });
});
