import { Chess } from 'chess.js';
import { fenKey, moveToUci, ptNotation } from './moves';
import { isDue, type Card } from './srs';
import type { DateStr } from './dates';

/**
 * Formato dos arquivos em data/openings/*.json (documentado em docs/formato-aberturas.md).
 * Cada linha é um PGN curto com comentários entre chaves. Dentro dos comentários,
 * `[%cal Gc4f7]` desenha setas e `[%csl Rf7]` destaca casas (G verde, R vermelho,
 * B azul, Y amarelo). As linhas são unidas numa árvore: lances em comum aparecem uma vez.
 */
export interface OpeningLine {
  name: string;
  pgn: string;
}

export interface OpeningTrap {
  name: string;
  /** Lado que aplica a armadilha. */
  side: 'white' | 'black';
  summary: string;
  pgn: string;
}

export type Side = 'white' | 'black';
export type OpeningLevel = 'iniciante' | 'intermediario' | 'avancado';
export type OpeningGroup = 'e4' | 'd4' | 'flanco';

export interface OpeningData {
  id: string;
  name: string;
  eco: string;
  side: Side;
  level: OpeningLevel;
  group: OpeningGroup;
  /** Ideia central em até duas frases. */
  idea: string;
  plan: string[];
  mistakes: string[];
  /** Estruturas de peões típicas da família. */
  structure?: string;
  /** Plano do outro lado (o adversário de quem treina). */
  planOther?: string[];
  /** Prefixos de nomes do catálogo Lichess que pertencem a esta família. */
  catalog?: string[];
  lines: OpeningLine[];
  traps?: OpeningTrap[];
  /** Linhas importadas pelo usuário (PGN próprio). */
  custom?: boolean;
}

export type Brush = 'green' | 'red' | 'blue' | 'yellow';
export interface Shape {
  orig: string;
  dest?: string;
  brush: Brush;
}

export interface OpeningNode {
  san: string;
  uci: string;
  comment?: string;
  shapes?: Shape[];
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

const BRUSH: Record<string, Brush> = { G: 'green', R: 'red', B: 'blue', Y: 'yellow' };

/** Extrai `[%cal …]` e `[%csl …]` de um comentário. Devolve o texto limpo e as formas. */
export function parseComment(raw: string): { text: string; shapes: Shape[] } {
  const shapes: Shape[] = [];
  const text = raw
    .replace(/\[%(cal|csl)\s+([^\]]*)\]/g, (_, kind: string, list: string) => {
      for (const item of list.split(',').map((x) => x.trim()).filter(Boolean)) {
        const m = /^([GRBY])([a-h][1-8])([a-h][1-8])?$/.exec(item);
        if (!m) continue;
        if (kind === 'cal' && m[3]) shapes.push({ orig: m[2], dest: m[3], brush: BRUSH[m[1]] });
        else if (kind === 'csl') shapes.push({ orig: m[2], brush: BRUSH[m[1]] });
      }
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { text: ptNotation(text), shapes };
}

export interface PgnMove {
  san: string;
  comment?: string;
  shapes?: Shape[];
}

/** Remove variações entre parênteses (aninhadas ou não), preservando comentários. */
function stripVariations(pgn: string): string {
  let out = '';
  let depth = 0;
  let inComment = false;
  for (const ch of pgn) {
    if (inComment) {
      if (depth === 0) out += ch;
      if (ch === '}') inComment = false;
    } else if (ch === '{') {
      inComment = true;
      if (depth === 0) out += ch;
    } else if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) out += ch;
  }
  return out;
}

/** Separa o PGN em lances SAN, comentários e formas. Aceita números, NAGs, variações e resultado. */
export function parsePgn(pgn: string): PgnMove[] {
  const out: PgnMove[] = [];
  const re = /\{([^}]*)\}|(\d+\.(?:\.\.)?)|(\$\d+)|(1-0|0-1|1\/2-1\/2|\*)|(\[[^\]]*\])|([^\s{}]+)/g;
  const src = stripVariations(pgn);
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) {
      const last = out[out.length - 1];
      if (!last) continue;
      const { text, shapes } = parseComment(m[1]);
      if (text) last.comment = [last.comment, text].filter(Boolean).join(' ');
      if (shapes.length) last.shapes = [...(last.shapes ?? []), ...shapes];
    } else if (m[6]) {
      const san = m[6].replace(/^\d+\.+/, '').replace(/[!?]+$/, '');
      if (san) out.push({ san });
    }
  }
  return out;
}

export class OpeningError extends Error {}

/** Lance a lance de um PGN, com FEN antes e depois. Lança OpeningError se houver lance ilegal. */
export interface LineStep extends PgnMove {
  uci: string;
  fenBefore: string;
  fenAfter: string;
  ply: number;
}

export function playLine(pgn: string, label = 'linha', fen = START_FEN): LineStep[] {
  return playMoves(parsePgn(pgn), label, fen, 0);
}

/** Joga os lances a partir de `fen`; `firstPly` é o número do primeiro meio-lance (para a mensagem de erro). */
function playMoves(moves: PgnMove[], label: string, fen: string, firstPly: number): LineStep[] {
  const chess = new Chess(fen);
  const steps: LineStep[] = [];
  for (const mv of moves) {
    const fenBefore = chess.fen();
    let move;
    try {
      move = chess.move(mv.san);
    } catch {
      const n = Math.floor((firstPly + steps.length) / 2) + 1;
      const who = chess.turn() === 'w' ? `${n}.` : `${n}...`;
      throw new OpeningError(`${label}: o lance ${who} ${mv.san} é ilegal nesta posição (${fenBefore})`);
    }
    steps.push({ ...mv, san: move.san, uci: moveToUci(move), fenBefore, fenAfter: chess.fen(), ply: steps.length });
  }
  return steps;
}

const bare = (san: string) => san.replace(/[+#]/g, '');

export function buildOpening(data: OpeningData): Opening {
  const root: OpeningNode = { san: '', uci: '', fenBefore: START_FEN, fenAfter: START_FEN, ply: -1, children: [], lines: [] };
  for (const line of data.lines) {
    const label = `${data.id} / "${line.name}"`;
    const moves = parsePgn(line.pgn);
    let node = root;
    let i = 0;
    // As variantes repetem o começo umas das outras: o prefixo já montado é reaproveitado
    // sem passar pelo chess.js de novo (antes era o que mais pesava ao abrir uma abertura).
    for (; i < moves.length; i++) {
      const child = node.children.find((c) => bare(c.san) === bare(moves[i].san));
      if (!child) break;
      attach(child, moves[i], line.name);
      node = child;
    }
    if (i < moves.length) {
      const rest = moves.slice(i);
      const steps = playMoves(rest, label, node.fenAfter, node.ply + 1);
      for (const step of steps) {
        let child = node.children.find((c) => c.san === step.san);
        if (!child) {
          child = { san: step.san, uci: step.uci, fenBefore: step.fenBefore, fenAfter: step.fenAfter, ply: node.ply + 1, children: [], parent: node, lines: [] };
          node.children.push(child);
        }
        attach(child, step, line.name);
        node = child;
      }
    }
  }
  return { ...data, root };
}

function attach(child: OpeningNode, mv: PgnMove, lineName: string): void {
  if (mv.comment && !child.comment) child.comment = mv.comment;
  if (mv.shapes && !child.shapes) child.shapes = mv.shapes;
  if (!child.lines.includes(lineName)) child.lines.push(lineName);
}

export function isUserMove(op: Pick<OpeningData, 'side'>, node: OpeningNode): boolean {
  return (node.ply % 2 === 0) === (op.side === 'white');
}

/** Chave do cartão de repetição espaçada para a posição em que o usuário deve jogar. */
export function cardKey(opId: string, fenBefore: string): string {
  return `${opId}|${fenKey(fenBefore)}`;
}

function walkAll(node: OpeningNode, fn: (n: OpeningNode) => void): void {
  for (const c of node.children) {
    fn(c);
    walkAll(c, fn);
  }
}

/** Todas as posições em que o usuário joga (uma por FEN, mesmo com transposições). */
export function userPositions(op: Opening, from: OpeningNode = op.root): Map<string, OpeningNode[]> {
  const map = new Map<string, OpeningNode[]>();
  walkAll(from, (c) => {
    if (!isUserMove(op, c)) return;
    const k = cardKey(op.id, c.fenBefore);
    const list = map.get(k) ?? [];
    list.push(c);
    map.set(k, list);
  });
  return map;
}

export function countCards(op: Opening, cards: Record<string, Card>, today: DateStr): { total: number; due: number; fresh: number; learned: number } {
  let due = 0;
  let fresh = 0;
  const keys = [...userPositions(op).keys()];
  for (const k of keys) {
    const c = cards[k];
    if (!c) fresh++;
    else if (isDue(c, today)) due++;
  }
  return { total: keys.length, due, fresh, learned: keys.length - fresh };
}

/** Quantas posições do usuário, nesta subárvore, estão pendentes (novas ou vencidas). */
export function pendingIn(op: Opening, node: OpeningNode, cards: Record<string, Card>, today: DateStr): number {
  let n = 0;
  for (const [k] of userPositions(op, node)) {
    const card = cards[k];
    if (!card || isDue(card, today)) n++;
  }
  return n;
}

/** Posições do usuário em que ele já errou alguma vez (para o modo relâmpago). */
export function hasErrorIn(op: Opening, node: OpeningNode, cards: Record<string, Card>): boolean {
  for (const [k] of userPositions(op, node)) if ((cards[k]?.lapses ?? 0) > 0) return true;
  return false;
}

export type TrainMode = 'all' | 'line' | 'errors';

/**
 * Escolhe o lance do adversário no treino.
 * - `all`: prefere ramos com mais posições pendentes, com um pouco de acaso;
 * - `line`: segue só a linha escolhida;
 * - `errors`: só ramos com posições em que o usuário já errou.
 */
export function pickOpponentMove(
  op: Opening,
  node: OpeningNode,
  cards: Record<string, Card>,
  today: DateStr,
  random: () => number = Math.random,
  mode: TrainMode = 'all',
  lineName?: string,
): OpeningNode | undefined {
  let options = node.children;
  if (mode === 'line' && lineName) options = options.filter((c) => c.lines.includes(lineName));
  if (mode === 'errors') {
    const withErrors = options.filter((c) => hasErrorIn(op, c, cards));
    if (withErrors.length) options = withErrors;
  }
  if (options.length <= 1) return options[0];
  const weights = options.map((c) => pendingIn(op, c, cards, today) * 4 + 1);
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r < 0) return options[i];
  }
  return options[options.length - 1];
}

/** Respostas aceitas para o usuário num nó, respeitando o modo de treino. */
export function expectedMoves(node: OpeningNode, mode: TrainMode = 'all', lineName?: string): OpeningNode[] {
  if (mode === 'line' && lineName) {
    const inLine = node.children.filter((c) => c.lines.includes(lineName));
    if (inLine.length) return inLine;
  }
  return node.children;
}

/**
 * Lance alternativo: se o lance jogado leva a uma posição que já existe no repertório
 * (por transposição), devolve esse nó.
 */
export function findTransposition(op: Opening, fenAfter: string): OpeningNode | undefined {
  const key = fenKey(fenAfter);
  let found: OpeningNode | undefined;
  walkAll(op.root, (n) => {
    if (!found && fenKey(n.fenAfter) === key) found = n;
  });
  return found;
}

/** Caminho da raiz até o nó (sem a raiz). */
export function pathTo(node: OpeningNode): OpeningNode[] {
  const path: OpeningNode[] = [];
  for (let n: OpeningNode | undefined = node; n && n.ply >= 0; n = n.parent) path.unshift(n);
  return path;
}

/** Nós da linha com esse nome, do primeiro ao último lance. */
export function linePath(op: Opening, lineName: string): OpeningNode[] {
  const path: OpeningNode[] = [];
  let node = op.root;
  for (;;) {
    const next = node.children.find((c) => c.lines.includes(lineName));
    if (!next) return path;
    path.push(next);
    node = next;
  }
}

/** Primeiro lance em que a linha se separa das outras (útil para "ir direto à variante"). */
export function lineStart(op: Opening, lineName: string): OpeningNode | undefined {
  const path = linePath(op, lineName);
  return path.find((n) => n.lines.length === 1) ?? path[path.length - 1];
}

// ——— Filtros da biblioteca ———

export interface OpeningFilter {
  query?: string;
  side?: Side | '';
  level?: OpeningLevel | '';
  group?: OpeningGroup | '';
  favorites?: string[];
  onlyFavorites?: boolean;
}

/** Normaliza texto para busca: minúsculas e sem acentos. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export function matchesFilter(op: OpeningData, f: OpeningFilter): boolean {
  if (f.side && op.side !== f.side) return false;
  if (f.level && op.level !== f.level) return false;
  if (f.group && op.group !== f.group) return false;
  if (f.onlyFavorites && !(f.favorites ?? []).includes(op.id)) return false;
  const q = fold(f.query?.trim() ?? '');
  if (!q) return true;
  const hay = fold([op.name, op.eco, op.idea, ...op.lines.map((l) => l.name), ...(op.catalog ?? [])].join(' '));
  return q.split(/\s+/).every((w) => hay.includes(w));
}

export function filterOpenings<T extends OpeningData>(ops: T[], f: OpeningFilter): T[] {
  return ops.filter((op) => matchesFilter(op, f));
}

// ——— Catálogo ECO (Lichess, CC0), carregado sob demanda ———

type CatalogRow = [string, string, string];
let catalog: Map<string, { eco: string; name: string }> | undefined;

export async function loadCatalog(): Promise<Map<string, { eco: string; name: string }>> {
  if (catalog) return catalog;
  // Baixado como JSON puro (não como módulo JS): JSON.parse é bem mais rápido de avaliar.
  const { default: url } = await import('../../data/eco/catalog.json?url');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`catálogo ECO: ${res.status}`);
  const data = (await res.json()) as { rows: CatalogRow[] };
  catalog = new Map(data.rows.map(([eco, name, moves]) => [moves, { eco, name }]));
  return catalog;
}

/** Nome do catálogo para a sequência de lances (o prefixo mais longo conhecido). */
export function catalogName(map: Map<string, { eco: string; name: string }>, sans: string[]): { eco: string; name: string } | undefined {
  for (let i = sans.length; i > 0; i--) {
    const hit = map.get(sans.slice(0, i).join(' '));
    if (hit) return hit;
  }
  return undefined;
}

// ——— Carregamento ———

const files = import.meta.glob<OpeningData>('../../data/openings/*.json', { import: 'default', eager: true });
const built = new Map<string, Opening>();

const ORDER: Record<OpeningGroup, number> = { e4: 0, d4: 1, flanco: 2 };
const byOrder = (a: OpeningData, b: OpeningData) => ORDER[a.group] - ORDER[b.group] || (a.side === b.side ? 0 : a.side === 'white' ? -1 : 1) || a.name.localeCompare(b.name, 'pt-BR');

/** Dados brutos (sem construir a árvore): rápido, para listas e filtros. */
let builtin: OpeningData[] | undefined;
/** Textos com a notação em português (C, D, T, R). */
function localize(d: OpeningData): OpeningData {
  return {
    ...d,
    idea: ptNotation(d.idea),
    plan: d.plan.map(ptNotation),
    mistakes: d.mistakes.map(ptNotation),
    structure: d.structure === undefined ? undefined : ptNotation(d.structure),
    planOther: d.planOther?.map(ptNotation),
    traps: d.traps?.map((tr) => ({ ...tr, summary: ptNotation(tr.summary) })),
  };
}

export function openingIndex(custom: OpeningData[] = []): OpeningData[] {
  builtin ??= Object.values(files).map(localize);
  return [...builtin, ...custom.map((c) => ({ ...c, custom: true }))].sort(byOrder);
}

export function getOpening(data: OpeningData): Opening {
  const key = data.custom ? `custom:${data.id}:${data.lines.map((l) => l.pgn).join('|')}` : data.id;
  let op = built.get(key);
  if (!op) {
    op = buildOpening(data);
    built.set(key, op);
  }
  return op;
}

export function allOpenings(custom: OpeningData[] = []): Opening[] {
  return openingIndex(custom).map(getOpening);
}

export function findOpening(id: string, custom: OpeningData[] = []): Opening | undefined {
  const data = openingIndex(custom).find((o) => o.id === id);
  return data ? getOpening(data) : undefined;
}

/** Cria uma abertura do usuário a partir de um PGN colado (valida os lances). */
export const MAX_PGN = 20000;

export function customFromPgn(name: string, pgn: string, side: Side): OpeningData {
  if (pgn.length > MAX_PGN) throw new OpeningError(`O PGN é grande demais (máximo de ${MAX_PGN} caracteres). Cole só a linha que quer treinar.`);
  if (name.length > 200) throw new OpeningError('O nome é longo demais (máximo de 200 caracteres).');
  if (/\[FEN /i.test(pgn)) throw new OpeningError('O PGN começa de uma posição especial (tag FEN). Use uma linha que comece da posição inicial.');
  const clean = pgn.replace(/^\s*\[[^\]]*\]\s*$/gm, '').trim();
  if (!clean) throw new OpeningError('Cole os lances da linha (ex.: 1. e4 e5 2. Cf3).');
  const steps = playLine(clean, 'PGN');
  if (steps.length < 2) throw new OpeningError('O PGN precisa ter pelo menos 2 lances.');
  const id = `meu-${fold(name || 'linha')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30) || 'linha'}-${Date.now().toString(36)}`;
  return {
    id,
    name: name || 'Minha linha',
    eco: '—',
    side,
    level: 'intermediario',
    group: steps[0].san === 'e4' ? 'e4' : steps[0].san === 'd4' ? 'd4' : 'flanco',
    idea: 'Linha importada por você.',
    plan: [],
    mistakes: [],
    lines: [{ name: name || 'Minha linha', pgn: clean }],
    custom: true,
  };
}
