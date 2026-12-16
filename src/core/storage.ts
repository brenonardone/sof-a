import type { Card } from './srs';
import type { DateStr } from './dates';
import type { Level } from './puzzles';

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  contrast: boolean;
  board: 'classic' | 'blue' | 'colorblind' | 'contrast';
  pieces: 'normal' | 'outlined';
  coords: boolean;
  announce: boolean;
  level: Level;
}

export interface PuzzleRecord {
  attempts: number;
  correct: number;
  /** Resultado da última tentativa. */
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
}

export interface AppState {
  version: 1;
  settings: Settings;
  /** Cartões de abertura, chave "idDaAbertura|fen". */
  openingCards: Record<string, Card>;
  puzzles: Record<string, PuzzleRecord>;
  activity: Record<DateStr, DayActivity>;
  themeStats: Record<string, { attempts: number; correct: number }>;
  daily?: { date: DateStr; level: Level; ids: string[]; results: Record<string, boolean> };
}

export const STORAGE_KEY = 'sofia:v1';

export function defaultState(): AppState {
  return {
    version: 1,
    settings: {
      theme: 'auto',
      contrast: false,
      board: 'classic',
      pieces: 'normal',
      coords: true,
      announce: true,
      level: 'iniciante',
    },
    openingCards: {},
    puzzles: {},
    activity: {},
    themeStats: {},
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Valida e completa um estado vindo do localStorage ou de um arquivo importado. */
export function normalizeState(raw: unknown): AppState {
  if (!isObject(raw) || raw.version !== 1) throw new Error('Formato de progresso inválido');
  const base = defaultState();
  const pick = <K extends keyof AppState>(k: K): AppState[K] => (isObject(raw[k]) ? (raw[k] as AppState[K]) : base[k]);
  return {
    version: 1,
    settings: { ...base.settings, ...(isObject(raw.settings) ? (raw.settings as Partial<Settings>) : {}) },
    openingCards: pick('openingCards'),
    puzzles: pick('puzzles'),
    activity: pick('activity'),
    themeStats: pick('themeStats'),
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
    return JSON.stringify({ ...this.state, exportedAt: new Date().toISOString(), app: 'sofia' }, null, 2);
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
