import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, defaultState, normalizeState, Store, type KeyValueStore } from '../src/core/storage';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('armazenamento e versões', () => {
  it('migra a versão 1 (ajustes antigos e campos novos)', () => {
    const s = normalizeState({ version: 1, settings: { board: 'colorblind', theme: 'dark' }, openingCards: {}, puzzles: {}, activity: {} });
    expect(s.version).toBe(CURRENT_VERSION);
    expect(s.settings.board).toBe('graphite');
    expect(s.settings.cvd).toBe(true);
    expect(s.rating.value).toBe(1200);
    expect(s.favorites).toEqual([]);
    expect(s.customOpenings).toEqual([]);
  });

  it('recusa arquivo de versão mais nova ou inválido, com mensagem clara', () => {
    expect(() => normalizeState({ version: 99 })).toThrow(/mais nova/);
    expect(() => normalizeState({ version: 'x' })).toThrow(/desconhecido/);
    expect(() => normalizeState([])).toThrow(/não é um progresso/);
  });

  it('exporta com versão e importa de volta', () => {
    const a = new Store(memory());
    a.update((s) => {
      s.favorites = ['petrov'];
      s.rating = { value: 1333, games: 7 };
    });
    const json = a.exportJson();
    const parsed = JSON.parse(json);
    expect(parsed.format).toBe(CURRENT_VERSION);
    expect(parsed.app).toBe('sofia');
    const b = new Store(memory());
    b.importJson(json);
    expect(b.state.favorites).toEqual(['petrov']);
    expect(b.state.rating.value).toBe(1333);
  });

  it('dados corrompidos no aparelho viram estado inicial (sem quebrar o app)', () => {
    const m = memory();
    m.setItem('sofia:v1', '{nada');
    expect(new Store(m).state.version).toBe(CURRENT_VERSION);
  });
});

describe('tabuleiros da paleta musgo', () => {
  it('converte nomes da versão 2.0 (sage/slate/contrast)', () => {
    expect(normalizeState({ version: 2, settings: { board: 'sage' } }).settings.board).toBe('moss');
    expect(normalizeState({ version: 2, settings: { board: 'slate' } }).settings.board).toBe('graphite');
    const c = normalizeState({ version: 2, settings: { board: 'contrast' } }).settings;
    expect(c.board).toBe('graphite');
    expect(c.contrast).toBe(true);
    expect(normalizeState({ version: 2, settings: { board: 'xyz' } }).settings.board).toBe('moss');
  });
});

import { t } from '../src/i18n';

describe('i18n: plural', () => {
  it('escolhe singular ou plural pelo número', () => {
    expect(t('home.continueDue', { n: 1 })).toBe('Revisar 1 posição de abertura');
    expect(t('home.continueDue', { n: 3 })).toBe('Revisar 3 posições de abertura');
    expect(t('progress.chartTotal', { date: 'seg', n: 1, ok: 0 })).toBe('seg: 1 exercício, 0 certos');
  });
});

import { BACKUP_KEY, CORRUPT_KEY, STORAGE_KEY as KEY } from '../src/core/storage';

function mem2(initial: Record<string, string> = {}, opts: { full?: boolean } = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (opts.full) throw new Error('QuotaExceededError');
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('Store: nunca perder dados', () => {
  it('guarda o conteúdo ilegível antes de recomeçar', () => {
    const mem = mem2({ [KEY]: '{isso não é json' });
    const s = new Store(mem);
    expect(s.state.version).toBe(3);
    expect(mem.data.get(CORRUPT_KEY)).toBe('{isso não é json');
    const seen: string[] = [];
    s.onProblem((p) => seen.push(p));
    expect(seen).toContain('recovered-corrupt');
  });

  it('avisa uma vez quando o armazenamento está cheio e continua em memória', () => {
    const s = new Store(mem2({}, { full: true }));
    const seen: string[] = [];
    s.onProblem((p) => seen.push(p));
    s.update((st) => (st.favorites = ['italiana']));
    s.update((st) => (st.favorites = ['italiana', 'londres']));
    expect(seen).toEqual(['save-failed']);
    expect(s.state.favorites).toEqual(['italiana', 'londres']);
    expect(s.persisted).toBe(false);
  });

  it('funciona sem armazenamento disponível', () => {
    const s = new Store(undefined);
    s.update((st) => (st.favorites = ['x']));
    expect(s.state.favorites).toEqual(['x']);
  });

  it('importar faz cópia de segurança e permite desfazer', () => {
    const mem = mem2();
    const s = new Store(mem);
    s.update((st) => (st.favorites = ['antigo']));
    const other = new Store(mem2());
    other.update((st) => (st.favorites = ['novo']));
    s.importJson(other.exportJson());
    expect(s.state.favorites).toEqual(['novo']);
    expect(mem.data.has(BACKUP_KEY)).toBe(true);
    expect(s.backupInfo()?.savedAt).toBeTruthy();
    expect(s.restoreBackup()).toBe(true);
    expect(s.state.favorites).toEqual(['antigo']);
  });

  it('apagar tudo também guarda cópia', () => {
    const s = new Store(mem2());
    s.update((st) => (st.favorites = ['x']));
    s.reset();
    expect(s.state.favorites).toEqual([]);
    s.restoreBackup();
    expect(s.state.favorites).toEqual(['x']);
  });

  it('rejeita arquivo que não é JSON com mensagem clara', () => {
    expect(() => Store.parseImport('não é json')).toThrow('o arquivo não é um JSON válido');
  });
});

import { inspectState, migrate } from '../src/core/storage';

describe('validação do progresso (schema)', () => {
  it('descarta só os itens inválidos e conta quantos foram', () => {
    const r = inspectState({
      version: 3,
      openingCards: {
        ok: { ef: 2.5, interval: 1, reps: 1, lapses: 0, due: '2026-12-01' },
        ruim: { ef: 'x' },
      },
      activity: { '2026-12-01': { puzzles: 3, puzzlesOk: 2, moves: 0, movesOk: 0 }, '2026-12-02': { puzzles: -1 } },
      favorites: ['italiana', 42],
      settings: { theme: 'dark', goalMinutes: 15, volume: 3 },
      rating: { value: 'muito' },
    });
    expect(Object.keys(r.state.openingCards)).toEqual(['ok']);
    expect(Object.keys(r.state.activity)).toEqual(['2026-12-01']);
    expect(r.state.favorites).toEqual(['italiana']);
    expect(r.state.settings.theme).toBe('dark');
    expect(r.state.settings.goalMinutes).toBe(10);
    expect(r.state.settings.volume).toBe(0.6);
    expect(r.state.rating.value).toBe(1200);
    expect(r.dropped).toBe(6);
  });

  it('recusa arquivos de outro app, sem versão ou de versão futura', () => {
    expect(() => inspectState({ app: 'outro', version: 2 })).toThrow('não é um progresso');
    expect(() => inspectState({ foo: 1 })).toThrow('formato de progresso desconhecido');
    expect(() => inspectState({ version: 99 })).toThrow('mais nova');
    expect(() => inspectState([])).toThrow('não é um progresso');
  });

  it('migra em cadeia v1 → v2 → v3 sem perder dados', () => {
    const v1 = { version: 1, settings: { board: 'blue' }, activity: { '2026-01-05': { puzzles: 1, puzzlesOk: 1, moves: 0, movesOk: 0 } } };
    const m = migrate(v1);
    expect(m.version).toBe(3);
    const s = inspectState(v1).state;
    expect(s.settings.board).toBe('graphite');
    expect(s.activity['2026-01-05'].puzzles).toBe(1);
    // Quem já tinha atividade não vê a apresentação inicial de novo.
    expect(s.profile).toEqual({ goal: 'tudo', at: '2026-01-05' });
  });

  it('estado novo começa sem apresentação feita', () => {
    expect(inspectState({ version: 2 }).state.profile).toBeUndefined();
    expect(inspectState({ version: 3 }).state.achievements).toEqual({});
  });

  it('exportar e importar devolve o mesmo progresso', () => {
    const a = new Store(undefined);
    a.update((st) => {
      st.favorites = ['londres'];
      st.activity['2026-12-10'] = { puzzles: 5, puzzlesOk: 4, moves: 2, movesOk: 1, seconds: 300 };
      st.achievements['primeiro-puzzle'] = '2026-12-10';
    });
    const back = Store.parseImport(a.exportJson());
    expect(back.favorites).toEqual(['londres']);
    expect(back.activity['2026-12-10'].seconds).toBe(300);
    expect(back.achievements['primeiro-puzzle']).toBe('2026-12-10');
  });
});

describe('partidas e finais no progresso', () => {
  it('guarda favoritas, progresso por partida e finais concluídos, e descarta valores inválidos', () => {
    const raw = {
      ...defaultState(),
      games: { favorites: ['tal-larsen-1965', 3], progress: { a: { seen: true, quiz: 2, guess: 55 }, b: { quiz: 9 } } },
      endgames: { lucena: '2026-01-02', ruim: 'ontem' },
    };
    const { state, dropped } = inspectState(raw);
    expect(state.games.favorites).toEqual(['tal-larsen-1965']);
    expect(state.games.progress).toEqual({ a: { seen: true, quiz: 2, guess: 55 } });
    expect(state.endgames).toEqual({ lucena: '2026-01-02' });
    expect(dropped).toBe(3);
  });
  it('progresso antigo, sem esses campos, ganha os valores padrão', () => {
    const old = { ...defaultState() } as Record<string, unknown>;
    delete old.games;
    delete old.endgames;
    const s = normalizeState(old);
    expect(s.games).toEqual({ favorites: [], progress: {} });
    expect(s.endgames).toEqual({});
  });
});
