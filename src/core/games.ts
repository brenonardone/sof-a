import { Chess } from 'chess.js';
import { parsePgn } from './openings';
import { fold } from './openings';
import { ptNotation } from './moves';
import type { QuizItem } from './masters';
import index from '../../data/games/index.json';

/** Formato de data/games/<id>.json (documentado em docs/formato-partidas.md). */
export type GameTheme = 'ataque' | 'sacrificio' | 'combinacao' | 'posicional' | 'final' | 'defesa' | 'miniatura' | 'maquina';
export type GameEra = 'romantica' | 'classica' | 'posguerra' | 'moderna' | 'atual';
export type GameLevel = 'iniciante' | 'intermediario' | 'avancado';
export type GameGroup = 'famosa' | 'mundial' | 'mulheres' | 'brasileiros' | 'jovens' | 'mestres';

export const GAME_THEMES: [GameTheme, string][] = [
  ['ataque', 'Ataque ao rei'],
  ['sacrificio', 'Sacrifício'],
  ['combinacao', 'Combinação'],
  ['posicional', 'Jogo posicional'],
  ['final', 'Final'],
  ['defesa', 'Defesa e contra-ataque'],
  ['miniatura', 'Miniatura'],
  ['maquina', 'Homem x máquina'],
];
export const GAME_ERAS: [GameEra, string][] = [
  ['romantica', 'Romântica (até 1885)'],
  ['classica', 'Clássica (1886–1945)'],
  ['posguerra', 'Pós-guerra (1946–1990)'],
  ['moderna', 'Moderna (1991–2009)'],
  ['atual', 'Atual (2010 em diante)'],
];
export const GAME_LEVELS: [GameLevel, string][] = [
  ['iniciante', 'Iniciante'],
  ['intermediario', 'Intermediário'],
  ['avancado', 'Avançado'],
];
export const GAME_GROUPS: [GameGroup, string][] = [
  ['famosa', 'Partidas famosas'],
  ['mundial', 'Campeonatos mundiais'],
  ['mulheres', 'Mulheres no xadrez'],
  ['brasileiros', 'Brasileiros'],
  ['jovens', 'Nova geração'],
  ['mestres', 'Partidas dos mestres'],
];

export interface GameOpening {
  eco?: string;
  name?: string;
  /** Família do repertório do app (link para #/aberturas/<id>). */
  id?: string;
  family?: string;
  line?: string;
  depth?: number;
}

export interface GameSummary {
  id: string;
  white: string;
  black: string;
  year: number;
  event: string;
  result: string;
  theme: GameTheme;
  era: GameEra;
  level: GameLevel;
  group: GameGroup;
  masters: string[];
  plies: number;
  opening: GameOpening;
  why: string;
}

export interface StudyGame extends GameSummary {
  site: string;
  round: string | null;
  context: string;
  lessons: string[];
  /** Índices (0 = primeiro lance) dos lances comentados: os momentos-chave. */
  key: number[];
  pgn: string;
  /** "Adivinhe o lance": lado do vencedor e lances alternativos aceitos por índice. */
  guess: { side: 'w' | 'b'; alts: Record<string, string[]> };
  quiz: Extract<QuizItem, { type: 'position' }>[];
  source: string;
}

const files = import.meta.glob<StudyGame>(['../../data/games/*.json', '!../../data/games/index.json'], { import: 'default' });

export function gameIndex(): GameSummary[] {
  return index as GameSummary[];
}

const cache = new Map<string, StudyGame>();
const GROUP_RANK: Record<GameGroup, number> = { famosa: 0, mundial: 1, mulheres: 2, brasileiros: 2, jovens: 2, mestres: 3 };

/** Partidas da coleção em que o mestre jogou: as famosas primeiro, depois os mundiais e as demais. */
export function gamesOfMaster(slug: string, limit = 5, surname?: string): GameSummary[] {
  const won = (g: GameSummary) => (surname && ((g.result === '1-0' && g.white.includes(surname)) || (g.result === '0-1' && g.black.includes(surname))) ? 0 : 1);
  return gameIndex()
    .filter((g) => g.masters.includes(slug))
    .sort((a, b) => won(a) - won(b) || GROUP_RANK[a.group] - GROUP_RANK[b.group] || a.year - b.year)
    .slice(0, limit);
}

/** Partidas da coleção que chegaram a uma abertura do repertório (as famosas primeiro). */
export function gamesOfOpening(openingId: string, limit = 6): GameSummary[] {
  return gameIndex()
    .filter((g) => g.opening.id === openingId)
    .sort((a, b) => GROUP_RANK[a.group] - GROUP_RANK[b.group] || a.year - b.year)
    .slice(0, limit);
}

export async function loadGame(id: string): Promise<StudyGame | undefined> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = files[`../../data/games/${id}.json`];
  if (!load) return undefined;
  const g = await load();
  const out: StudyGame = {
    ...g,
    why: ptNotation(g.why),
    context: ptNotation(g.context),
    lessons: g.lessons.map(ptNotation),
    quiz: g.quiz.map((q) => ({ ...q, explain: ptNotation(q.explain) })),
  };
  cache.set(id, out);
  return out;
}

export interface GameFilter {
  q?: string;
  master?: string;
  opening?: string;
  theme?: GameTheme | '';
  era?: GameEra | '';
  level?: GameLevel | '';
  group?: GameGroup | '';
  onlyFavorites?: boolean;
  favorites?: string[];
}

export function matchesGame(g: GameSummary, f: GameFilter): boolean {
  if (f.master && !g.masters.includes(f.master)) return false;
  if (f.opening && g.opening.id !== f.opening) return false;
  if (f.theme && g.theme !== f.theme) return false;
  if (f.era && g.era !== f.era) return false;
  if (f.level && g.level !== f.level) return false;
  if (f.group && g.group !== f.group) return false;
  if (f.onlyFavorites && !(f.favorites ?? []).includes(g.id)) return false;
  if (f.q) {
    const hay = fold(`${g.white} ${g.black} ${g.year} ${g.event} ${g.opening.family ?? ''} ${g.opening.name ?? ''}`);
    if (!fold(f.q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
  return true;
}

export function filterGames(list: GameSummary[], f: GameFilter): GameSummary[] {
  return list.filter((g) => matchesGame(g, f)).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}

/** Pontos de um palpite no "Adivinhe o lance": 3 = lance da partida, 1 = alternativa boa, 0 = outro. */
export function guessPoints(game: Pick<StudyGame, 'guess'>, ply: number, san: string, played: string): number {
  if (san === played) return 3;
  return (game.guess.alts[String(ply)] ?? []).includes(san) ? 1 : 0;
}

/** Índices dos lances que o usuário joga no "Adivinhe o lance" (os do vencedor, a partir do 4º lance). */
export function guessPlies(game: Pick<StudyGame, 'guess' | 'pgn'>): number[] {
  const n = parsePgn(game.pgn).length;
  const first = game.guess.side === 'w' ? 6 : 7;
  const out: number[] = [];
  for (let i = first; i < n; i += 2) out.push(i);
  return out;
}

/** Percentual de acerto (0–100) a partir dos pontos e do número de palpites. */
export function guessPercent(points: number, moves: number): number {
  return moves ? Math.round((points / (3 * moves)) * 100) : 0;
}

/** FEN antes de um lance da partida (índice 0 = posição inicial). */
export function fenAt(game: Pick<StudyGame, 'pgn'>, ply: number): string {
  const chess = new Chess();
  const moves = parsePgn(game.pgn);
  for (let i = 0; i < ply && i < moves.length; i++) chess.move(moves[i].san);
  return chess.fen();
}

export const themeLabel = (t: GameTheme) => GAME_THEMES.find(([k]) => k === t)?.[1] ?? t;
export const eraLabel = (e: GameEra) => GAME_ERAS.find(([k]) => k === e)?.[1] ?? e;
export const levelLabel = (l: GameLevel) => GAME_LEVELS.find(([k]) => k === l)?.[1] ?? l;
export const groupLabel = (g: GameGroup) => GAME_GROUPS.find(([k]) => k === g)?.[1] ?? g;
