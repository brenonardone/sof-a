import { Chess } from 'chess.js';
import { parsePgn } from './openings';
import { ptNotation } from './moves';

/** Formato de data/masters/<slug>.json (documentado em docs/formato-mestres.md). */
export type Dimension = 'tatico' | 'posicional' | 'dinamico' | 'pratico';
export type Profile = Record<Dimension, number>;
export type StyleLabel = 'Tático' | 'Posicional' | 'Universal' | 'Dinâmico' | 'Defensivo/Prático';
export const STYLES: StyleLabel[] = ['Tático', 'Posicional', 'Universal', 'Dinâmico', 'Defensivo/Prático'];
export type Era = 'precursores' | 'classicos' | 'moderna' | 'contemporaneos' | 'mulheres' | 'brasileiros';
export const ERAS: [Era, string][] = [
  ['precursores', 'Precursores'],
  ['classicos', 'Clássicos'],
  ['moderna', 'Era moderna'],
  ['contemporaneos', 'Contemporâneos'],
  ['mulheres', 'Mulheres e referências'],
  ['brasileiros', 'Brasileiros'],
];

export interface MasterGame {
  id: string;
  white: string;
  black: string;
  year: number;
  event: string;
  result: string;
  why: string;
  pgn: string;
}

export type QuizItem =
  | { type: 'text'; q: string; options: string[]; answer: number; explain: string }
  | { type: 'position'; game: string; moveNo: number; color: 'w' | 'b'; q: string; options: string[]; answer: number; explain: string };

export interface Master {
  slug: string;
  name: string;
  born: number;
  died: number | null;
  country: string;
  era: Era;
  title: string;
  summary: string[];
  style: StyleLabel;
  traits: string[];
  profile: Profile;
  openings: { id: string; side: 'white' | 'black' }[];
  /** 'favoritas' = aberturas que o mestre usava; 'estilo' = sugestões no estilo dele(a). */
  openingsNote: 'favoritas' | 'estilo';
  lesson: { title: string; text: string };
  games: MasterGame[];
  famous: string[];
  quiz: QuizItem[];
  /** Temas táticos para "Treinar no estilo de…". */
  themes: string[];
  /** Fatos a conferir (listados em docs/fontes.md). */
  verify: string[];
  photo?: { src: string; credit: string; license: string };
}

const files = import.meta.glob<Master>('../../data/masters/*.json', { import: 'default', eager: true });
const ERA_ORDER = Object.fromEntries(ERAS.map(([e], i) => [e, i]));

let cache: Master[] | undefined;
function localize(m: Master): Master {
  const p = ptNotation;
  return {
    ...m,
    summary: m.summary.map(p),
    lesson: { title: p(m.lesson.title), text: p(m.lesson.text) },
    famous: m.famous.map(p),
    games: m.games.map((g) => ({ ...g, why: p(g.why) })),
    quiz: m.quiz.map((q) => (q.type === 'text' ? { ...q, q: p(q.q), options: q.options.map(p), explain: p(q.explain) } : { ...q, explain: p(q.explain) })),
  };
}

export function allMasters(): Master[] {
  cache ??= Object.values(files)
    .map(localize)
    .sort((a, b) => ERA_ORDER[a.era] - ERA_ORDER[b.era] || a.born - b.born);
  return cache;
}

export function findMaster(slug: string): Master | undefined {
  return allMasters().find((m) => m.slug === slug);
}

export function initials(name: string): string {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function lifespan(m: Pick<Master, 'born' | 'died'>): string {
  return m.died ? `${m.born}–${m.died}` : `nascido(a) em ${m.born}`;
}

/** Posição de uma pergunta "qual lance o mestre jogou?": FEN antes do lance e o lance da partida. */
export function quizPosition(game: MasterGame, moveNo: number, color: 'w' | 'b'): { fen: string; san: string; ply: number } {
  const moves = parsePgn(game.pgn);
  const ply = (moveNo - 1) * 2 + (color === 'b' ? 1 : 0);
  const chess = new Chess();
  for (let i = 0; i < ply; i++) chess.move(moves[i].san);
  const fen = chess.fen();
  const san = chess.move(moves[ply].san).san;
  return { fen, san, ply };
}

// ——— "Descubra seu estilo" ———

export interface StyleQuestion {
  q: string;
  options: { text: string; score: Partial<Profile> }[];
}

export function scoreAnswers(questions: StyleQuestion[], answers: number[]): Profile {
  const p: Profile = { tatico: 0, posicional: 0, dinamico: 0, pratico: 0 };
  answers.forEach((a, i) => {
    const opt = questions[i]?.options[a];
    if (!opt) return;
    for (const [k, v] of Object.entries(opt.score)) p[k as Dimension] += v ?? 0;
  });
  return p;
}

const LABEL: Record<Dimension, StyleLabel> = { tatico: 'Tático', posicional: 'Posicional', dinamico: 'Dinâmico', pratico: 'Defensivo/Prático' };

/** Estilo dominante; se as notas estão equilibradas, "Universal". */
export function styleOf(p: Profile): StyleLabel {
  const entries = Object.entries(p) as [Dimension, number][];
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!total) return 'Universal';
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const [top, second] = sorted;
  const low = sorted[sorted.length - 1][1];
  if (top[1] - low <= total * 0.12 || top[1] - second[1] <= total * 0.03) return 'Universal';
  return LABEL[top[0]];
}

function cosine(a: Profile, b: Profile): number {
  const keys = Object.keys(a) as Dimension[];
  const dot = keys.reduce((s, k) => s + a[k] * b[k], 0);
  const na = Math.sqrt(keys.reduce((s, k) => s + a[k] ** 2, 0));
  const nb = Math.sqrt(keys.reduce((s, k) => s + b[k] ** 2, 0));
  return na && nb ? dot / (na * nb) : 0;
}

/** Mestres mais parecidos com o perfil (similaridade de cosseno). */
export function closestMasters(p: Profile, masters: Master[], n = 3): Master[] {
  return [...masters].sort((a, b) => cosine(p, b.profile) - cosine(p, a.profile) || a.born - b.born).slice(0, n);
}

/** Trilha sugerida no fim do quiz "Descubra seu estilo". */
export function suggestTrail(style: StyleLabel, level: string): { id: string; name: string } {
  if (level === 'iniciante') return { id: 'iniciante-30', name: 'Iniciante 30 dias' };
  if (style === 'Tático') return { id: 'taticas-por-tema', name: 'Táticas por tema' };
  if (style === 'Posicional') return { id: 'repertorio-d4', name: 'Repertório de 1.d4' };
  if (style === 'Defensivo/Prático') return { id: 'finais-essenciais', name: 'Finais essenciais' };
  return { id: 'intermediario-60', name: 'Intermediário 60 dias' };
}

/** Mestres que têm a abertura entre as favoritas ou sugeridas. */
export function mastersOfOpening(openingId: string): Master[] {
  return allMasters().filter((m) => m.openings.some((o) => o.id === openingId));
}
