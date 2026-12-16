import { Chess, type Move, type Square } from 'chess.js';
import { t } from '../i18n';

/**
 * Entrada e anúncio de lances em texto.
 *
 * Aceita notação algébrica em português (R=Rei, D=Dama, T=Torre, B=Bispo, C=Cavalo),
 * em inglês (K, Q, R, B, N), roques (O-O, 0-0, "roque pequeno"), e UCI (e2e4, e7e8q).
 * Como "R" é Rei em português e Torre em inglês, o português tem prioridade.
 */

const PT_TO_EN: Record<string, string> = { R: 'K', D: 'Q', T: 'R', B: 'B', C: 'N' };
const EN_TO_PT: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' };
const PROMO_PT: Record<string, string> = { d: 'q', t: 'r', b: 'b', c: 'n', q: 'q', r: 'r', n: 'n' };

const UCI_RE = /^([a-h][1-8])-?([a-h][1-8])=?([qrbndtc])?$/i;

/** Remove anotações e sinais que não mudam o lance. */
function clean(text: string): string {
  return text
    .trim()
    .replace(/[+#!?]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^0-0-0$|^o-o-o$/i, 'O-O-O')
    .replace(/^0-0$|^o-o$/i, 'O-O')
    .replace(/^roque grande$/i, 'O-O-O')
    .replace(/^roque( pequeno)?$/i, 'O-O');
}

/** Forma canônica para comparação: sem "x", "=", "+", "#", "e.p.". */
function canon(san: string): string {
  return san.replace(/[x=+#]/g, '').replace(/\s*e\.?p\.?$/i, '');
}

function ptToEn(text: string): string {
  if (text.startsWith('O-O')) return text;
  let out = text;
  // Peça no início (ex.: Cf3, Dxd8, Rg1)
  if (PT_TO_EN[out[0]]) out = PT_TO_EN[out[0]] + out.slice(1);
  // Promoção (ex.: e8=D, e8D)
  out = out.replace(/([1-8])=?([DTBCdtbc])$/, (_, rank: string, p: string) => `${rank}=${PROMO_PT[p.toLowerCase()].toUpperCase()}`);
  return out;
}

function normalizePromotionEn(text: string): string {
  return text.replace(/([1-8])=?([QRBNqrbn])$/, (_, rank: string, p: string) => `${rank}=${p.toUpperCase()}`);
}

/**
 * Encontra o lance legal correspondente ao texto digitado, ou null.
 * Não altera a posição.
 */
export function parseMoveText(text: string, chess: Chess): Move | null {
  const input = clean(text);
  if (!input) return null;
  const legal = chess.moves({ verbose: true });

  const uci = UCI_RE.exec(input);
  if (uci) {
    const [, from, to, promo] = uci;
    const promotion = promo ? PROMO_PT[promo.toLowerCase()] : undefined;
    const found = legal.find(
      (m) => m.from === from.toLowerCase() && m.to === to.toLowerCase() && (m.promotion ?? undefined) === (m.promotion ? promotion ?? 'q' : undefined),
    );
    if (found) return found;
  }

  const candidates = [ptToEn(input), normalizePromotionEn(input)];
  for (const cand of candidates) {
    const c = canon(cand);
    const found = legal.find((m) => canon(m.san) === c);
    if (found) return found;
  }
  return null;
}

/**
 * Quando o texto não basta para escolher o lance (ex.: "Ta4" com duas torres que vão para a4),
 * devolve os lances possíveis. Lista vazia se não houver ambiguidade.
 */
export function ambiguousMoves(text: string, chess: Chess): Move[] {
  const input = clean(text);
  if (!input) return [];
  const m = /^([NBRQK])x?([a-h][1-8])$/.exec(canon(ptToEn(input)));
  if (!m) return [];
  const piece = m[1].toLowerCase();
  const found = chess.moves({ verbose: true }).filter((mv) => mv.piece === piece && mv.to === m[2]);
  return found.length > 1 ? found : [];
}

export function moveToUci(m: Pick<Move, 'from' | 'to' | 'promotion'>): string {
  return m.from + m.to + (m.promotion ?? '');
}

export function uciToMove(uci: string): { from: Square; to: Square; promotion?: string } {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci.length > 4 ? uci[4] : undefined,
  };
}

/** SAN com letras das peças em português (Nf3 → Cf3, Qxd8 → Dxd8, e8=Q → e8=D). */
export function sanToPt(san: string): string {
  return san.replace(/[KQRBN]/g, (p) => EN_TO_PT[p]);
}

/**
 * Troca lances em notação inglesa dentro de um texto (ex.: "...Nc6", "Qe1-h4", "Nf1-h2-g4")
 * pela notação portuguesa (C, D, T, R). O bispo é B nas duas línguas.
 */
export function ptNotation(text: string): string {
  return text.replace(/(?<![A-Za-zÀ-ÿ])([KQRN])(?=[a-h]?[1-8]?x?[a-h][1-8])/g, (p) => EN_TO_PT[p]);
}

/** Frase em português para leitores de tela, ex.: "Cavalo captura em f3, xeque". */
export function speakMove(m: Move): string {
  let text: string;
  if (m.san.startsWith('O-O-O')) text = t('speak.castleLong');
  else if (m.san.startsWith('O-O')) text = t('speak.castleShort');
  else if (m.piece === 'p' && m.captured) text = t('speak.pawnCapture', { file: m.from[0], square: m.to });
  else if (m.captured) text = t('speak.capture', { piece: t(`piece.${m.piece}`), square: m.to });
  else text = t('speak.move', { piece: t(`piece.${m.piece}`), square: m.to });
  if (m.promotion) text += `, ${t('speak.promotion', { piece: t(`piece.${m.promotion}`) })}`;
  if (m.san.endsWith('#')) text += `, ${t('speak.mate')}`;
  else if (m.san.endsWith('+')) text += `, ${t('speak.check')}`;
  return text;
}

/** Descreve uma casa: "e4, Cavalo branco" ou "e4, vazia". */
export function describeSquare(chess: Chess, square: Square): string {
  const p = chess.get(square);
  if (!p) return `${square}, ${t('board.empty')}`;
  const color = p.color === 'w' ? t('color.whitePiece') : t('color.blackPiece');
  return `${square}, ${t(`piece.${p.type}`)} ${color}`;
}

/** Destinos legais no formato do chessground: Map<origem, destinos[]>. */
export function legalDests(chess: Chess): Map<Square, Square[]> {
  const dests = new Map<Square, Square[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from) ?? [];
    list.push(m.to);
    dests.set(m.from, list);
  }
  return dests;
}

/** Chave de posição para repetição espaçada: só peças, vez, roques e en passant. */
export function fenKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}
