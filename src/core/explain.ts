import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';

/**
 * Explicações automáticas e curtas (pt-BR) para lances de abertura.
 * São heurísticas simples: complementam os comentários escritos à mão.
 */

export const PIECE_NAME: Record<PieceSymbol, string> = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
const ARTICLE: Record<PieceSymbol, string> = { p: 'o', n: 'o', b: 'o', r: 'a', q: 'a', k: 'o' };
const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTER = new Set(['d4', 'd5', 'e4', 'e5']);

export function pieceWithArticle(p: PieceSymbol): string {
  return `${ARTICLE[p]} ${PIECE_NAME[p]}`;
}

function play(fen: string, san: string): { chess: Chess; move: Move } {
  const chess = new Chess(fen);
  const move = chess.move(san);
  return { chess, move };
}

/** Atacantes de uma casa por um lado (com o lado da vez ajustado no FEN). */
function attackers(chess: Chess, sq: Square, by: 'w' | 'b'): Square[] {
  return chess.attackers(sq, by);
}

/** Ideia conceitual de um lance (para dicas e para explicar a resposta certa). */
export function moveIdea(fen: string, san: string): string {
  const { chess, move } = play(fen, san);
  const ply = Number(fen.split(' ')[5] ?? 1) * 2 - (move.color === 'w' ? 2 : 1);
  if (move.san.startsWith('O-O-O')) return 'Roque grande: tira o rei do centro e leva a torre para a coluna d.';
  if (move.san.startsWith('O-O')) return 'Roque: protege o rei e conecta as torres.';
  if (chess.isCheckmate()) return 'Xeque-mate!';
  if (move.captured) {
    const gain = VALUE[move.captured] - (attackers(chess, move.to, move.color === 'w' ? 'b' : 'w').length ? VALUE[move.piece] : 0);
    if (gain > 0) return `Captura ${pieceWithArticle(move.captured)} e ganha material.`;
    return `Captura ${pieceWithArticle(move.captured)}: troca que muda a estrutura ou recupera material.`;
  }
  if (move.san.includes('+')) return 'Xeque: ganha tempo e obriga o adversário a responder.';
  if (move.piece === 'p') {
    if (CENTER.has(move.to)) return 'Peão no centro: ganha espaço e controla casas importantes.';
    if (move.from[0] === 'c' || move.from[0] === 'f') return 'Peão lateral do centro: ataca ou apoia o centro pelo flanco.';
    if (move.to === 'h3' || move.to === 'h6' || move.to === 'a3' || move.to === 'a6') return 'Lance de peão profilático: tira casas de peças adversárias ou abre uma casa de fuga.';
    if (move.from[0] === 'g' || move.from[0] === 'b') return 'Prepara o fianqueto do bispo na diagonal longa.';
    return 'Lance de peão que muda a estrutura: pense em quais casas ele controla.';
  }
  const fromRank = move.from[1];
  const homeRank = move.color === 'w' ? '1' : '8';
  if ((move.piece === 'n' || move.piece === 'b') && fromRank === homeRank) return `Desenvolve ${pieceWithArticle(move.piece)}: uma peça a mais em jogo, rumo ao centro.`;
  if (move.piece === 'q' && ply < 12) return 'A dama entra no jogo: cuidado para não expô-la a ataques com ganho de tempo.';
  if (move.piece === 'r') return 'A torre vai para uma coluna aberta ou semiaberta.';
  return `Melhora a posição ${ARTICLE[move.piece] === 'a' ? 'da' : 'do'} ${PIECE_NAME[move.piece]}.`;
}

/** Por que um lance (fora do repertório) é ruim ou pior. Sempre devolve um texto curto. */
export function whyWrong(fen: string, san: string): string {
  const { chess, move } = play(fen, san);
  const opp = move.color === 'w' ? 'b' : 'w';
  const ply = Number(fen.split(' ')[5] ?? 1) * 2 - (move.color === 'w' ? 2 : 1);

  // 1. Permite mate em 1?
  for (const reply of chess.moves({ verbose: true })) {
    chess.move(reply.san);
    const mate = chess.isCheckmate();
    chess.undo();
    if (mate) return `Permite mate em um lance: ${reply.san}.`;
  }

  // 2. Deixa a peça movida sem defesa (ou atacada por peça menor)?
  if (move.piece !== 'k' && move.piece !== 'p') {
    const atk = attackers(chess, move.to, opp);
    if (atk.length) {
      const def = attackers(chess, move.to, move.color);
      const cheapest = Math.min(...atk.map((s) => VALUE[chess.get(s)!.type]));
      if (!def.length) return `Deixa ${pieceWithArticle(move.piece)} em ${move.to} sem defesa.`;
      if (cheapest < VALUE[move.piece]) return `${capitalize(pieceWithArticle(move.piece))} em ${move.to} pode ser capturad${ARTICLE[move.piece]} por uma peça de menor valor.`;
    }
  }

  // 3. Peças paradas: alguma peça (não peão) ficou atacada e indefesa depois do lance?
  for (const row of chess.board()) {
    for (const p of row) {
      if (!p || p.color !== move.color || p.type === 'k' || p.type === 'p' || p.square === move.to) continue;
      if (attackers(chess, p.square, opp).length && !attackers(chess, p.square, move.color).length) {
        return `Deixa ${pieceWithArticle(p.type)} em ${p.square} sem defesa.`;
      }
    }
  }

  // 4. Princípios de abertura.
  if (move.piece === 'k' && !move.san.startsWith('O-O')) return 'Mexer o rei perde o direito de rocar e deixa o rei no centro.';
  if (move.piece === 'q' && ply < 10) return 'Dama cedo demais: ela vira alvo e o adversário se desenvolve atacando-a.';
  const homeRank = move.color === 'w' ? '1' : '8';
  const undeveloped = chess
    .board()
    .flat()
    .filter((p) => p && p.color === move.color && (p.type === 'n' || p.type === 'b') && p.square[1] === homeRank).length;
  if (move.piece !== 'p' && move.from[1] !== homeRank && undeveloped >= 2 && ply < 16) return 'Mexe a mesma peça de novo enquanto outras ainda não saíram: atrasa o desenvolvimento.';
  if (move.piece === 'p' && 'agh'.includes(move.from[0]) && ply < 10) return 'Lance de peão lateral cedo: não ajuda o centro nem o desenvolvimento.';

  return 'É um lance possível, mas não é o do repertório: ele perde a ideia principal desta posição.';
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Dicas progressivas: 1) qual peça, 2) qual casa, 3) o lance. */
export function hintText(fen: string, san: string, level: 1 | 2 | 3, sanPt: (s: string) => string): string {
  const { move } = play(fen, san);
  if (level === 1) {
    if (move.san.startsWith('O-O')) return 'Dica: pense na segurança do rei.';
    return `Dica: mova ${pieceWithArticle(move.piece)} (de ${move.from}).`;
  }
  if (level === 2) return `Dica: a casa de destino é ${move.to}.`;
  return `Resposta: ${sanPt(move.san)}. ${moveIdea(fen, san)}`;
}

/** Casas para destacar em cada nível de dica. */
export function hintSquares(fen: string, san: string, level: 1 | 2 | 3): { from: Square; to?: Square } {
  const { move } = play(fen, san);
  return level === 1 ? { from: move.from } : level === 2 ? { from: move.from, to: move.to } : { from: move.from, to: move.to };
}
