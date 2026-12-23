import type { Card } from './srs';
import type { DateStr } from './dates';
import type { Level } from './puzzles';
import type { OpeningData } from './openings';
import {
  cardSchema,
  customOpeningSchema,
  dailySchema,
  dateStr,
  dayActivitySchema,
  gameProgressSchema,
  lastSchema,
  puzzleRecordSchema,
  ratingSchema,
  tallySchema,
  trailProgressSchema,
  validList,
  validOr,
  validRecord,
  z,
} from './schema';

export interface GameProgress {
  seen?: boolean;
  quiz?: number;
  guess?: number;
}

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
  /** Sons de lance, captura, xeque, acerto e erro. Desligados por padrão. */
  sound: boolean;
  /** Volume dos sons, de 0 a 1. */
  volume: number;
  /** Meta semanal: dias de estudo por semana. */
  weeklyDays: 3 | 5 | 7;
}

export type StudyGoal = 'aberturas' | 'taticas' | 'tudo';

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
  version: 3;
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
  /** Seção Partidas: favoritas e progresso (vista, acertos no quiz, % no "Adivinhe o lance"). */
  games: { favorites: string[]; progress: Record<string, GameProgress> };
  /** Finais essenciais concluídos (id → data). */
  endgames: Record<string, DateStr>;
  daily?: { date: DateStr; level: Level; ids: string[]; results: Record<string, boolean> };
  /** Respostas do primeiro acesso. Ausente = mostrar a apresentação. */
  profile?: { goal: StudyGoal; at: DateStr };
  /** Conquistas desbloqueadas (id → data). */
  achievements: Record<string, DateStr>;
}

export const STORAGE_KEY = 'sofia:v1';
/** Cópia do progresso anterior, feita antes de importar ou apagar (permite desfazer). */
export const BACKUP_KEY = 'sofia:backup';
/** Conteúdo ilegível encontrado no armazenamento, guardado em vez de ser apagado. */
export const CORRUPT_KEY = 'sofia:corrompido';

export type StoreProblem = 'save-failed' | 'recovered-corrupt';
export const CURRENT_VERSION = 3;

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
    sound: false,
    volume: 0.6,
    weeklyDays: 5,
  };
}

export function defaultState(): AppState {
  return {
    version: 3,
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
    games: { favorites: [], progress: {} },
    endgames: {},
    achievements: {},
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Converte nomes antigos de tabuleiro (v1: classic/blue/colorblind; v2.0: sage/slate/contrast). */
function migrateBoard(settings: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...settings };
  const board = settings.board;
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
  return out;
}

/**
 * Migrações em cadeia: cada uma leva da versão N para N+1, sem apagar nada.
 * Para mudar o formato, aumente CURRENT_VERSION e acrescente a migração aqui.
 */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 → v2: tabuleiros novos; campos novos ganham valor padrão na validação.
  1: (raw) => ({ ...raw, version: 2 }),
  // v2 → v3: apresentação inicial. Quem já usava o app não precisa vê-la.
  2: (raw) => {
    const used = isObject(raw.activity) && Object.keys(raw.activity).length > 0;
    return { ...raw, version: 3, profile: raw.profile ?? (used ? { goal: 'tudo', at: Object.keys(raw.activity as object).sort()[0] } : undefined) };
  },
};

export function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  let cur = raw;
  let v = Number(cur.version);
  while (v < CURRENT_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`não sei converter a versão ${v}`);
    cur = step(cur);
    v = Number(cur.version);
  }
  return cur;
}

const settingsSchemas: { [K in keyof Settings]: z.ZodMiniType<Settings[K]> } = {
  theme: z.enum(['auto', 'light', 'dark']),
  contrast: z.boolean(),
  board: z.enum(['moss', 'sand', 'graphite']),
  cvd: z.boolean(),
  pieces: z.enum(['normal', 'outlined']),
  fontSize: z.enum(['normal', 'large', 'xlarge']),
  reduceMotion: z.boolean(),
  coords: z.boolean(),
  announce: z.boolean(),
  level: z.enum(['iniciante', 'intermediario', 'avancado', 'mestre']) as z.ZodMiniType<Level>,
  goalMinutes: z.union([z.literal(5), z.literal(10), z.literal(20)]),
  timer: z.union([z.literal(0), z.literal(30), z.literal(60), z.literal(120)]),
  adaptive: z.boolean(),
  sound: z.boolean(),
  volume: z.number().check(z.gte(0), z.lte(1)),
  weeklyDays: z.union([z.literal(3), z.literal(5), z.literal(7)]),
};

/** Cada ajuste é conferido sozinho: um valor inválido volta ao padrão sem afetar os outros. */
function validSettings(raw: unknown): { value: Settings; dropped: number } {
  const value = defaultSettings();
  let dropped = 0;
  if (!isObject(raw)) return { value, dropped: raw === undefined ? 0 : 1 };
  const src = migrateBoard(raw);
  for (const key of Object.keys(settingsSchemas) as (keyof Settings)[]) {
    if (!(key in src)) continue;
    const r = settingsSchemas[key].safeParse(src[key]);
    if (r.success) (value as unknown as Record<string, unknown>)[key] = r.data;
    else dropped++;
  }
  return { value, dropped };
}

export interface Inspected {
  state: AppState;
  /** Quantos itens inválidos foram descartados (o resto foi mantido). */
  dropped: number;
}

/** Valida, migra e completa um estado vindo do localStorage ou de um arquivo importado. */
export function inspectState(raw: unknown): Inspected {
  if (!isObject(raw)) throw new Error('arquivo não é um progresso do Sofía');
  if (raw.app !== undefined && raw.app !== 'sofia') throw new Error('arquivo não é um progresso do Sofía');
  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version)) throw new Error('formato de progresso desconhecido');
  if (version > CURRENT_VERSION) throw new Error(`arquivo da versão ${version}, mais nova que este app (${CURRENT_VERSION}): atualize o app`);
  if (version < 1) throw new Error('formato de progresso desconhecido');
  const m = migrate(raw);
  let dropped = 0;
  const take = <T>(c: { value: T; dropped: number }): T => {
    dropped += c.dropped;
    return c.value;
  };
  const base = defaultState();
  const masters = isObject(m.masters) ? m.masters : {};
  const games = isObject(m.games) ? m.games : {};
  const state: AppState = {
    version: 3,
    settings: take(validSettings(m.settings)),
    openingCards: take(validRecord(m.openingCards, cardSchema)),
    puzzles: take(validRecord(m.puzzles, puzzleRecordSchema)),
    activity: take(validRecord(m.activity, dayActivitySchema)),
    themeStats: take(validRecord(m.themeStats, tallySchema)),
    openingStats: take(validRecord(m.openingStats, tallySchema)),
    rating: take(validOr(m.rating, ratingSchema, base.rating)),
    favorites: take(validList(m.favorites, z.string())),
    last: take(validOr(m.last, z.optional(lastSchema), undefined)),
    customOpenings: take(validList(m.customOpenings, customOpeningSchema)) as OpeningData[],
    trails: take(validRecord(m.trails, trailProgressSchema)),
    masters: {
      quiz: take(validRecord(masters.quiz, z.number())),
      style: take(validOr(masters.style, z.optional(z.string()), undefined)),
    },
    games: {
      favorites: take(validList(games.favorites, z.string())),
      progress: take(validRecord(games.progress, gameProgressSchema)),
    },
    endgames: take(validRecord(m.endgames, dateStr)),
    daily: take(validOr(m.daily, z.optional(dailySchema), undefined)) as AppState['daily'],
    profile: take(validOr(m.profile, z.optional(z.object({ goal: z.enum(['aberturas', 'taticas', 'tudo']), at: dateStr })), undefined)),
    achievements: take(validRecord(m.achievements, dateStr)),
  };
  if (state.masters.style === undefined) delete state.masters.style;
  for (const k of ['last', 'daily', 'profile'] as const) if (state[k] === undefined) delete state[k];
  return { state, dropped };
}

export function normalizeState(raw: unknown): AppState {
  return inspectState(raw).state;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Acessa o localStorage sem quebrar quando ele está bloqueado (alguns modos privados). */
function defaultBackend(): KeyValueStore | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export class Store {
  state: AppState;
  /** Problemas encontrados ao ler ou gravar, para a interface avisar a pessoa. */
  problems: StoreProblem[] = [];
  /** false quando o último salvamento falhou (armazenamento cheio ou indisponível). */
  persisted = true;
  private listeners = new Set<(s: AppState) => void>();
  private problemListeners = new Set<(p: StoreProblem) => void>();

  constructor(private readonly backend: KeyValueStore | undefined = defaultBackend()) {
    this.state = this.load();
  }

  private load(): AppState {
    let text: string | null | undefined;
    try {
      text = this.backend?.getItem(STORAGE_KEY);
    } catch {
      this.persisted = false;
      return defaultState();
    }
    if (!text) return defaultState();
    try {
      return normalizeState(JSON.parse(text));
    } catch {
      // Nunca descartar dados do usuário: guarda o conteúdo ilegível antes de recomeçar.
      try {
        this.backend?.setItem(CORRUPT_KEY, text);
      } catch {
        /* sem espaço: o original continua em STORAGE_KEY até o próximo salvamento */
      }
      this.problems.push('recovered-corrupt');
      return defaultState();
    }
  }

  private report(p: StoreProblem): void {
    this.problems.push(p);
    this.problemListeners.forEach((fn) => fn(p));
  }

  /** Avisa sobre problemas de armazenamento (inclusive os que já aconteceram ao carregar). */
  onProblem(fn: (p: StoreProblem) => void): () => void {
    this.problems.forEach(fn);
    this.problemListeners.add(fn);
    return () => this.problemListeners.delete(fn);
  }

  save(): void {
    try {
      this.backend?.setItem(STORAGE_KEY, JSON.stringify(this.state));
      this.persisted = !!this.backend;
    } catch {
      // Armazenamento cheio ou bloqueado (modo privado): segue em memória e avisa uma vez.
      if (this.persisted) this.report('save-failed');
      this.persisted = false;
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

  /** Conteúdo da exportação (o mesmo formato do arquivo de backup). */
  exportObject(): Record<string, unknown> {
    return { app: 'sofia', format: CURRENT_VERSION, exportedAt: new Date().toISOString(), ...this.state };
  }

  exportJson(): string {
    return JSON.stringify(this.exportObject(), null, 2);
  }

  /** Troca o progresso inteiro (versão sincronizada ou cópia restaurada). */
  replace(next: AppState): void {
    this.state = next;
    this.save();
  }

  /** Lê e valida um arquivo exportado, sem aplicar nada (para conferir antes de sobrescrever). */
  static parseImport(text: string): AppState {
    return Store.inspectImport(text).state;
  }

  /** Como parseImport, mas também diz quantos itens inválidos foram ignorados. */
  static inspectImport(text: string): Inspected {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error('o arquivo não é um JSON válido');
    }
    return inspectState(raw);
  }

  /** Guarda uma cópia do progresso atual (para desfazer uma importação ou exclusão). */
  backup(): boolean {
    try {
      this.backend?.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state: this.state }));
      return true;
    } catch {
      return false;
    }
  }

  /** Data da cópia de segurança, se houver. */
  backupInfo(): { savedAt: string } | undefined {
    try {
      const text = this.backend?.getItem(BACKUP_KEY);
      if (!text) return undefined;
      const data = JSON.parse(text) as { savedAt?: unknown };
      return typeof data.savedAt === 'string' ? { savedAt: data.savedAt } : undefined;
    } catch {
      return undefined;
    }
  }

  /** Volta para a cópia de segurança. A cópia passa a ser o progresso que estava em uso. */
  restoreBackup(): boolean {
    const text = this.backend?.getItem(BACKUP_KEY);
    if (!text) return false;
    const data = JSON.parse(text) as { state?: unknown };
    const previous = normalizeState(data.state);
    this.backup();
    this.state = previous;
    this.save();
    return true;
  }

  importJson(text: string): void {
    const next = Store.parseImport(text);
    this.backup();
    this.state = next;
    this.save();
  }

  reset(): void {
    this.backup();
    this.state = defaultState();
    try {
      this.backend?.removeItem(STORAGE_KEY);
    } catch {
      /* armazenamento indisponível */
    }
    this.save();
  }
}
