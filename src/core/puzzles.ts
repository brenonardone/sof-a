import { Chess, type Move } from 'chess.js';
import type { DateStr } from './dates';
import { moveToUci, uciToMove } from './moves';

export type Level = 'iniciante' | 'intermediario' | 'avancado' | 'mestre';
export const LEVELS: Level[] = ['iniciante', 'intermediario', 'avancado', 'mestre'];

export const THEMES = [
  // Mates
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'mateIn4',
  'backRankMate',
  'smotheredMate',
  'anastasiaMate',
  'arabianMate',
  'bodenMate',
  'doubleBishopMate',
  'dovetailMate',
  'hookMate',
  // Táticas
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'discoveredCheck',
  'doubleCheck',
  'deflection',
  'attraction',
  'interference',
  'clearance',
  'xRayAttack',
  'intermezzo',
  'hangingPiece',
  'trappedPiece',
  'capturingDefender',
  'sacrifice',
  'quietMove',
  'defensiveMove',
  'zugzwang',
  'kingsideAttack',
  'exposedKing',
  'attackingF2F7',
  'promotion',
  // Fases e avaliação
  'opening',
  'middlegame',
  'crushing',
  'equality',
  // Finais
  'pawnEndgame',
  'rookEndgame',
  'bishopEndgame',
  'knightEndgame',
  'queenEndgame',
] as const;
export type Theme = (typeof THEMES)[number];

/**
 * Puzzle no formato do Lichess: `fen` é a posição ANTES do lance do adversário;
 * `moves[0]` é o lance do adversário e o resto é a solução, alternando lados.
 */
export interface Puzzle {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  themes: string[];
}

export type PuzzleRow = [string, string, string, number, string];
export interface PuzzleFile {
  theme: string;
  fields: string[];
  puzzles: PuzzleRow[];
}

export function fromRow([id, fen, moves, rating, themes]: PuzzleRow): Puzzle {
  return { id, fen, moves: moves.split(' '), rating, themes: themes.split(' ') };
}

export function levelOf(rating: number): Level {
  if (rating < 1400) return 'iniciante';
  if (rating < 1900) return 'intermediario';
  if (rating < 2300) return 'avancado';
  return 'mestre';
}

// Cada tema × nível vira um arquivo separado, carregado só quando necessário.
const files = import.meta.glob<PuzzleFile>('../../data/puzzles/*/*.json', { import: 'default' });
const cache = new Map<string, Puzzle[]>();

/** Puzzles de um tema num nível (um arquivo pequeno). */
export async function loadLevel(theme: string, level: Level): Promise<Puzzle[]> {
  const key = `${theme}/${level}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const loader = files[`../../data/puzzles/${key}.json`];
  if (!loader) return [];
  const data = await loader();
  const list = data.puzzles.map(fromRow);
  cache.set(key, list);
  return list;
}

/** Todos os níveis de um tema. */
export async function loadTheme(theme: string, levels: readonly Level[] = LEVELS): Promise<Puzzle[]> {
  return (await Promise.all(levels.map((l) => loadLevel(theme, l)))).flat();
}

/** Procura puzzles pelo id, olhando primeiro nos temas indicados e só depois em todos. */
export async function loadByIds(ids: string[], hintThemes: readonly string[] = []): Promise<Map<string, Puzzle>> {
  const want = new Set(ids);
  const found = new Map<string, Puzzle>();
  const take = (list: Puzzle[]) => list.forEach((p) => want.has(p.id) && found.set(p.id, p));
  const hints = [...new Set(hintThemes)].filter((th) => (THEMES as readonly string[]).includes(th));
  (await Promise.all(hints.map((th) => loadTheme(th)))).forEach(take);
  if (found.size < want.size) (await Promise.all(THEMES.filter((th) => !hints.includes(th)).map((th) => loadTheme(th)))).forEach(take);
  return found;
}

export async function loadAll(): Promise<Map<string, Puzzle>> {
  const all = new Map<string, Puzzle>();
  const lists = await Promise.all(THEMES.map((theme) => loadTheme(theme)));
  for (const list of lists) for (const p of list) all.set(p.id, p);
  return all;
}

type OpeningPuzzles = Record<string, PuzzleRow[]>;
let openingPuzzles: Promise<OpeningPuzzles> | undefined;
/** Puzzles saídos de partidas de uma abertura do repertório (OpeningTags do Lichess). */
export async function loadOpeningPuzzles(id: string): Promise<Puzzle[]> {
  openingPuzzles ??= import('../../data/puzzles/aberturas.json').then((m) => m.default as unknown as OpeningPuzzles);
  return ((await openingPuzzles)[id] ?? []).map(fromRow);
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFrom(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export function shuffle<T>(list: T[], random: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Sequência diária: `count` puzzles do nível, variando os temas, sempre os mesmos
 * para a mesma data. Evita puzzles já resolvidos quando possível.
 */
export function dailySet(
  date: DateStr,
  level: Level,
  byTheme: Record<string, Puzzle[]>,
  solved: Set<string> = new Set(),
  count = 10,
  allThemes: readonly string[] = Object.keys(byTheme),
): Puzzle[] {
  const random = rng(seedFrom(`${date}|${level}`));
  const themes = shuffle([...allThemes].sort(), random);
  const chosen: Puzzle[] = [];
  const used = new Set<string>();
  // Os temas são sorteados primeiro; cada "pool" só consome o sorteio depois dos anteriores.
  // Por isso basta ter carregado os primeiros temas da ordem: o resultado é o mesmo.
  const pools: Puzzle[][] = [];
  for (const th of themes) {
    const list = byTheme[th];
    if (!list) break;
    const atLevel = list.filter((p) => levelOf(p.rating) === level);
    const fresh = atLevel.filter((p) => !solved.has(p.id));
    pools.push(shuffle(fresh.length ? fresh : atLevel, random));
  }
  let round = 0;
  while (chosen.length < count && pools.some((p) => p.length > round)) {
    for (const pool of pools) {
      const p = pool[round];
      if (p && !used.has(p.id)) {
        chosen.push(p);
        used.add(p.id);
        if (chosen.length === count) break;
      }
    }
    round++;
  }
  return chosen.sort((a, b) => a.rating - b.rating);
}

/** Ordem dos temas da sequência diária (os primeiros são os que entram). */
export function dailyThemes(date: DateStr, level: Level, themes: readonly string[] = THEMES): string[] {
  return shuffle([...themes].sort(), rng(seedFrom(`${date}|${level}`)));
}

export type TryResult = 'correct' | 'solved' | 'wrong';

/**
 * Estado de um puzzle em andamento. Independente de interface: recebe lances UCI
 * e diz se estão certos. Como no Lichess, qualquer lance que dê mate é aceito.
 */
export class PuzzleSession {
  readonly chess: Chess;
  /** Índice do próximo lance esperado em `puzzle.moves`. */
  index = 0;
  mistakes = 0;
  usedHint = false;
  lastMove?: Move;

  constructor(readonly puzzle: Puzzle) {
    this.chess = new Chess(puzzle.fen);
  }

  /** Lado que o usuário joga (o oposto de quem faz o primeiro lance). */
  get userColor(): 'white' | 'black' {
    return new Chess(this.puzzle.fen).turn() === 'w' ? 'black' : 'white';
  }

  get done(): boolean {
    return this.index >= this.puzzle.moves.length;
  }

  get expected(): string | undefined {
    return this.puzzle.moves[this.index];
  }

  /** Joga o próximo lance da solução (do adversário ou da resposta). */
  playNext(): Move | undefined {
    const uci = this.expected;
    if (!uci) return undefined;
    this.lastMove = this.chess.move(uciToMove(uci));
    this.index++;
    return this.lastMove;
  }

  /** Avalia o lance do usuário; se certo, aplica-o (a resposta do adversário fica para playNext). */
  tryMove(uci: string): TryResult {
    const expected = this.expected;
    if (!expected || this.done) return 'wrong';
    let ok = uci === expected;
    if (!ok) {
      // Aceita lance alternativo que dê xeque-mate.
      const probe = new Chess(this.chess.fen());
      try {
        probe.move(uciToMove(uci));
        ok = probe.isCheckmate();
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      this.mistakes++;
      return 'wrong';
    }
    this.lastMove = this.chess.move(uciToMove(uci));
    this.index++;
    if (this.chess.isCheckmate()) this.index = this.puzzle.moves.length;
    return this.done ? 'solved' : 'correct';
  }

  hintSquare(): string | undefined {
    this.usedHint = true;
    return this.expected?.slice(0, 2);
  }

  /** Lances restantes da solução, em SAN, a partir da posição atual. */
  solutionSan(): string[] {
    const probe = new Chess(this.chess.fen());
    return this.puzzle.moves.slice(this.index).map((u) => probe.move(uciToMove(u)).san);
  }

  get firstTry(): boolean {
    return this.mistakes === 0;
  }
}

export { moveToUci };
