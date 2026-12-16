import { Chess } from 'chess.js';
import { fenKey, moveToUci } from './moves';
import { isDue, type Card } from './srs';
import type { DateStr } from './dates';

/**
 * Formato dos arquivos em data/openings/*.json (documentado em docs/ABERTURAS.md).
 * Cada linha é um PGN curto com comentários entre chaves. As linhas são unidas
 * numa árvore: lances em comum aparecem uma vez só.
 */
export interface OpeningLine {
  name: string;
  pgn: string;
}

export interface OpeningData {
  id: string;
  name: string;
  eco: string;
  side: 'white' | 'black';
  level: 'iniciante' | 'intermediario' | 'avancado';
  description: string;
  lines: OpeningLine[];
}

export interface OpeningNode {
  san: string;
  uci: string;
  comment?: string;
  /** FEN antes deste lance. */
  fenBefore: string;
  fenAfter: string;
  /** 0 = primeiro lance das brancas. */
  ply: number;
  children: OpeningNode[];
  parent?: OpeningNode;
  lines: string[];
}

export interface Opening extends OpeningData {
  root: OpeningNode;
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Separa o PGN em lances SAN e comentários. Aceita números de lance, NAGs e resultado. */
export function parsePgn(pgn: string): { san: string; comment?: string }[] {
  const out: { san: string; comment?: string }[] = [];
  const re = /\{([^}]*)\}|(\d+\.(?:\.\.)?)|(\$\d+)|(1-0|0-1|1\/2-1\/2|\*)|([^\s{}]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pgn))) {
    if (m[1] !== undefined) {
      const last = out[out.length - 1];
      if (last) last.comment = [last.comment, m[1].trim()].filter(Boolean).join(' ');
    } else if (m[5]) {
      out.push({ san: m[5].replace(/[!?]+$/, '') });
    }
  }
  return out;
}

export class OpeningError extends Error {}

export function buildOpening(data: OpeningData): Opening {
  const root: OpeningNode = { san: '', uci: '', fenBefore: START_FEN, fenAfter: START_FEN, ply: -1, children: [], lines: [] };
  for (const line of data.lines) {
    const chess = new Chess();
    let node = root;
    for (const { san, comment } of parsePgn(line.pgn)) {
      const fenBefore = chess.fen();
      let move;
      try {
        move = chess.move(san);
      } catch {
        throw new OpeningError(`${data.id} / "${line.name}": lance ilegal "${san}" na posição ${fenBefore}`);
      }
      let child = node.children.find((c) => c.san === move.san);
      if (!child) {
        child = { san: move.san, uci: moveToUci(move), fenBefore, fenAfter: chess.fen(), ply: node.ply + 1, children: [], parent: node, lines: [] };
        node.children.push(child);
      }
      if (comment && !child.comment) child.comment = comment;
      if (!child.lines.includes(line.name)) child.lines.push(line.name);
      node = child;
    }
  }
  return { ...data, root };
}

export function isUserMove(op: Pick<OpeningData, 'side'>, node: OpeningNode): boolean {
  return (node.ply % 2 === 0) === (op.side === 'white');
}

/** Chave do cartão de repetição espaçada para a posição em que o usuário deve jogar. */
export function cardKey(opId: string, fenBefore: string): string {
  return `${opId}|${fenKey(fenBefore)}`;
}

/** Todas as posições em que o usuário joga (uma por FEN, mesmo com transposições). */
export function userPositions(op: Opening): Map<string, OpeningNode[]> {
  const map = new Map<string, OpeningNode[]>();
  const walk = (n: OpeningNode) => {
    for (const c of n.children) {
      if (isUserMove(op, c)) {
        const k = cardKey(op.id, c.fenBefore);
        const list = map.get(k) ?? [];
        list.push(c);
        map.set(k, list);
      }
      walk(c);
    }
  };
  walk(op.root);
  return map;
}

export function countCards(op: Opening, cards: Record<string, Card>, today: DateStr): { total: number; due: number; fresh: number } {
  let due = 0;
  let fresh = 0;
  const keys = [...userPositions(op).keys()];
  for (const k of keys) {
    const c = cards[k];
    if (!c) fresh++;
    else if (isDue(c, today)) due++;
  }
  return { total: keys.length, due, fresh };
}

/** Quantas posições do usuário, nesta subárvore, estão pendentes (novas ou vencidas). */
export function pendingIn(op: Opening, node: OpeningNode, cards: Record<string, Card>, today: DateStr): number {
  let n = 0;
  const seen = new Set<string>();
  const walk = (x: OpeningNode) => {
    for (const c of x.children) {
      if (isUserMove(op, c)) {
        const k = cardKey(op.id, c.fenBefore);
        if (!seen.has(k)) {
          seen.add(k);
          const card = cards[k];
          if (!card || isDue(card, today)) n++;
        }
      }
      walk(c);
    }
  };
  walk(node);
  return n;
}

/**
 * Escolhe o lance do adversário no treino: prefere ramos com mais posições pendentes,
 * com um pouco de acaso para variar.
 */
export function pickOpponentMove(
  op: Opening,
  node: OpeningNode,
  cards: Record<string, Card>,
  today: DateStr,
  random: () => number = Math.random,
): OpeningNode | undefined {
  const options = node.children;
  if (options.length <= 1) return options[0];
  const weights = options.map((c) => pendingIn(op, c, cards, today) * 4 + 1);
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r < 0) return options[i];
  }
  return options[options.length - 1];
}

/** Caminho da raiz até o nó (sem a raiz). */
export function pathTo(node: OpeningNode): OpeningNode[] {
  const path: OpeningNode[] = [];
  for (let n: OpeningNode | undefined = node; n && n.ply >= 0; n = n.parent) path.unshift(n);
  return path;
}

const files = import.meta.glob<OpeningData>('../../data/openings/*.json', { import: 'default', eager: true });

let all: Opening[] | undefined;
export function allOpenings(): Opening[] {
  all ??= Object.values(files)
    .map(buildOpening)
    .sort((a, b) => (a.side === b.side ? a.name.localeCompare(b.name, 'pt-BR') : a.side === 'white' ? -1 : 1));
  return all;
}

export function findOpening(id: string): Opening | undefined {
  return allOpenings().find((o) => o.id === id);
}
