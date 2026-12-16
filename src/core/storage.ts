import type { Card } from './srs';
import type { DateStr } from './dates';
import type { Level } from './puzzles';
import type { OpeningData } from './openings';

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  contrast: boolean;
  board: 'moss' | 'sand' | 'graphite';
  /** Destaques do tabuleiro em azul/laranja (daltonismo). */
  cvd: boolean;
  pieces: 'normal' | 'outlined';
  fontSize: 'normal' | 'large' | 'xlarge';
  reduceMotion: boolean;
  coords: boolean;
  announce: boolean;
  level: Level;
  /** Meta diária de estudo em minutos. */
  goalMinutes: 5 | 10 | 20;
  /** Cronômetro dos puzzles em segundos (0 = desligado). */
  timer: 0 | 30 | 60 | 120;
  /** Puzzles no nível adaptativo (pelo rating) em vez do nível fixo. */
  adaptive: boolean;
}

export interface PuzzleRecord {
  attempts: number;
  correct: number;
  lastOk: boolean;
  themes: string[];
  /** Cartão de revisão: existe enquanto o puzzle estiver na lista de erros. */
  card?: Card;
}

export interface DayActivity {
  puzzles: number;
  puzzlesOk: number;
  moves: number;
  movesOk: number;
  /** Segundos de estudo (telas de treino abertas e visíveis). */
  seconds?: number;
}

export interface Tally {
  attempts: number;
  correct: number;
}

export interface AppState {
  version: 2;
  settings: Settings;
  /** Cartões de abertura, chave "idDaAbertura|fen". */
  openingCards: Record<string, Card>;
  puzzles: Record<string, PuzzleRecord>;
  activity: Record<DateStr, DayActivity>;
  themeStats: Record<string, Tally>;
  openingStats: Record<string, Tally>;
  rating: { value: number; games: number };
  favorites: string[];
  last?: { openingId: string; mode: 'learn' | 'train'; line?: string; at: string };
  customOpenings: OpeningData[];
  trails: Record<string, { start: DateStr; done: number[] }>;
  masters: { quiz: Record<string, number>; style?: string };
  daily?: { date: DateStr; level: Level; ids: string[]; results: Record<string, boolean> };
}

export const STORAGE_KEY = 'sofia:v1';
export const CURRENT_VERSION = 2;

export function defaultSettings(): Settings {
  return {
    theme: 'auto',
    contrast: false,
    board: 'moss',
    cvd: false,
    pieces: 'normal',
    fontSize: 'normal',
    reduceMotion: false,
    coords: true,
    announce: true,
    level: 'iniciante',
    goalMinutes: 10,
    timer: 0,
    adaptive: false,
  };
}

export function defaultState(): AppState {
  return {
    version: 2,
    settings: defaultSettings(),
    openingCards: {},
    puzzles: {},
    activity: {},
    themeStats: {},
    openingStats: {},
    rating: { value: 1200, games: 0 },
    favorites: [],
    customOpenings: [],
    trails: {},
    masters: { quiz: {} },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Converte nomes antigos de tabuleiro (v1: classic/blue/colorblind; v2.0: sage/slate/contrast). */
function migrateSettings(raw: Record<string, unknown>): Partial<Settings> {
  const out: Record<string, unknown> = { ...raw };
  const board = raw.board;
  if (board === 'classic' || board === 'sage') out.board = 'moss';
  if (board === 'blue' || board === 'slate') out.board = 'graphite';
  if (board === 'contrast') {
    out.board = 'graphite';
    out.contrast = true;
  }
  if (board === 'colorblind') {
    out.board = 'graphite';
    out.cvd = true;
  }
  return out as Partial<Settings>;
}

/** Valida, migra (v1 → v2) e completa um estado vindo do localStorage ou de um arquivo importado. */
export function normalizeState(raw: unknown): AppState {
  if (!isObject(raw)) throw new Error('arquivo não é um progresso do Sofía');
  if (typeof raw.version === 'number' && raw.version > CURRENT_VERSION) throw new Error(`arquivo da versão ${raw.version}, mais nova que este app (${CURRENT_VERSION}): atualize o app`);
  if (raw.version !== 1 && raw.version !== 2) throw new Error('formato de progresso desconhecido');
  const base = defaultState();
  const obj = <K extends keyof AppState>(k: K): AppState[K] => (isObject(raw[k]) ? (raw[k] as AppState[K]) : base[k]);
  const arr = <K extends keyof AppState>(k: K): AppState[K] => (Array.isArray(raw[k]) ? (raw[k] as AppState[K]) : base[k]);
  const settings = { ...base.settings, ...(isObject(raw.settings) ? migrateSettings(raw.settings) : {}) };
  const valid: Settings['board'][] = ['moss', 'sand', 'graphite'];
  if (!valid.includes(settings.board)) settings.board = 'moss';
  const rating = isObject(raw.rating) && typeof raw.rating.value === 'number' ? (raw.rating as AppState['rating']) : base.rating;
  return {
    version: 2,
    settings,
    openingCards: obj('openingCards'),
    puzzles: obj('puzzles'),
    activity: obj('activity'),
    themeStats: obj('themeStats'),
    openingStats: obj('openingStats'),
    rating,
    favorites: arr('favorites'),
    last: isObject(raw.last) ? (raw.last as AppState['last']) : undefined,
    customOpenings: arr('customOpenings'),
    trails: obj('trails'),
    masters: isObject(raw.masters) ? { ...(raw.masters as AppState['masters']), quiz: isObject(raw.masters.quiz) ? (raw.masters.quiz as Record<string, number>) : {} } : base.masters,
    daily: isObject(raw.daily) ? (raw.daily as AppState['daily']) : undefined,
  };
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class Store {
  state: AppState;
  private listeners = new Set<(s: AppState) => void>();

  constructor(private readonly backend: KeyValueStore | undefined = globalThis.localStorage) {
    this.state = this.load();
  }

  private load(): AppState {
    try {
      const text = this.backend?.getItem(STORAGE_KEY);
      return text ? normalizeState(JSON.parse(text)) : defaultState();
    } catch {
      return defaultState();
    }
  }

  save(): void {
    try {
      this.backend?.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Armazenamento cheio ou bloqueado (modo privado): segue só em memória.
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  update(fn: (s: AppState) => void): void {
    fn(this.state);
    this.save();
  }

  subscribe(fn: (s: AppState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  exportJson(): string {
    return JSON.stringify({ app: 'sofia', format: CURRENT_VERSION, exportedAt: new Date().toISOString(), ...this.state }, null, 2);
  }

  importJson(text: string): void {
    this.state = normalizeState(JSON.parse(text));
    this.save();
  }

  reset(): void {
    this.state = defaultState();
    this.backend?.removeItem(STORAGE_KEY);
    this.save();
  }
}
