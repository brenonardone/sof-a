import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, normalizeState, Store, type KeyValueStore } from '../src/core/storage';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('armazenamento e versões', () => {
  it('migra a versão 1 (ajustes antigos e campos novos)', () => {
    const s = normalizeState({ version: 1, settings: { board: 'colorblind', theme: 'dark' }, openingCards: {}, puzzles: {}, activity: {} });
    expect(s.version).toBe(CURRENT_VERSION);
    expect(s.settings.board).toBe('slate');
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
