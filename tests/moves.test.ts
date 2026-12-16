import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { fenKey, legalDests, parseMoveText, sanToPt, speakMove } from '../src/core/moves';

function san(text: string, fen?: string): string | null {
  const chess = new Chess(fen);
  return parseMoveText(text, chess)?.san ?? null;
}

describe('parseMoveText', () => {
  it('aceita lances de peão', () => {
    expect(san('e4')).toBe('e4');
    expect(san(' d4 ')).toBe('d4');
  });

  it('aceita peças em português e em inglês', () => {
    expect(san('Cf3')).toBe('Nf3');
    expect(san('Nf3')).toBe('Nf3');
  });

  it('aceita UCI', () => {
    expect(san('e2e4')).toBe('e4');
    expect(san('g1-f3')).toBe('Nf3');
  });

  it('rejeita lances ilegais ou sem sentido', () => {
    expect(san('e5')).toBeNull();
    expect(san('Cf4')).toBeNull();
    expect(san('xyz')).toBeNull();
    expect(san('')).toBeNull();
  });

  it('aceita captura com ou sem x, e ignora + e #', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(san('exd5', fen)).toBe('exd5');
    expect(san('ed5', fen)).toBe('exd5');
    const mate = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3';
    expect(san('Dxf7#', mate)).toBe('Qxf7#');
    expect(san('Dxf7', mate)).toBe('Qxf7#');
  });

  it('R é Rei em português (prioridade) e Torre em inglês como alternativa', () => {
    const fen = '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1';
    expect(san('Rf1', fen)).toBe('Kf1');
    expect(san('Ta2', fen)).toBe('Ra2');
    expect(san('Ra2', fen)).toBe('Ra2'); // Rei não alcança a2 → cai no inglês
  });

  it('aceita roques em várias formas', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    for (const text of ['O-O', '0-0', 'o-o', 'roque', 'roque pequeno']) expect(san(text, fen)).toBe('O-O');
    for (const text of ['O-O-O', '0-0-0', 'roque grande']) expect(san(text, fen)).toBe('O-O-O');
  });

  it('aceita promoção em português, inglês e UCI', () => {
    const fen = '8/4P3/8/8/8/8/k7/4K3 w - - 0 1';
    expect(san('e8=D', fen)).toBe('e8=Q');
    expect(san('e8D', fen)).toBe('e8=Q');
    expect(san('e8=C', fen)).toBe('e8=N');
    expect(san('e8=N', fen)).toBe('e8=N');
    expect(san('e7e8c', fen)).toBe('e8=N');
    expect(san('e7e8', fen)).toBe('e8=Q');
  });
});

describe('anúncios e utilidades', () => {
  it('traduz SAN para letras em português', () => {
    expect(sanToPt('Nf3')).toBe('Cf3');
    expect(sanToPt('Qxd8+')).toBe('Dxd8+');
    expect(sanToPt('Rae1')).toBe('Tae1');
    expect(sanToPt('Kg1')).toBe('Rg1');
    expect(sanToPt('e8=Q')).toBe('e8=D');
    expect(sanToPt('O-O')).toBe('O-O');
  });

  it('fala o lance em português', () => {
    const chess = new Chess('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3');
    expect(speakMove(chess.move('Qxf7#'))).toBe('Dama captura em f7, xeque-mate');
    const c2 = new Chess();
    expect(speakMove(c2.move('Nf3'))).toBe('Cavalo f3');
  });

  it('gera destinos legais por casa de origem', () => {
    const dests = legalDests(new Chess());
    expect(dests.get('g1')?.sort()).toEqual(['f3', 'h3']);
    expect(dests.size).toBe(10);
  });

  it('chave de posição ignora contadores de lances', () => {
    expect(fenKey('8/8/8/8/8/8/8/K6k w - - 5 40')).toBe('8/8/8/8/8/8/8/K6k w - -');
  });
});
