import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { currentDay, pace, percent, taskHref, toggleDay, type Trail } from '../src/core/trails';

const data = JSON.parse(readFileSync(new URL('../data/trails.json', import.meta.url), 'utf8')) as { trails: Trail[] };
const endgames = (JSON.parse(readFileSync(new URL('../data/endgames.json', import.meta.url), 'utf8')) as { endgames: { id: string }[] }).endgames;
const lessons = JSON.parse(readFileSync(new URL('../data/lessons.json', import.meta.url), 'utf8')) as Record<string, unknown>;

describe('trilhas', () => {
  it('tem as trilhas pedidas, com 30 e 20 dias', () => {
    const ids = data.trails.map((t) => t.id);
    expect(ids).toEqual(['iniciante-30', 'repertorio-e4', 'finais-essenciais', 'intermediario-60', 'repertorio-d4', 'contra-e4-pretas', 'taticas-por-tema']);
    expect(data.trails.find((t) => t.id === 'intermediario-60')!.days).toHaveLength(60);
    expect(data.trails[0].days).toHaveLength(30);
  });

  it('todas as referências existem (aberturas e temas)', () => {
    for (const tr of data.trails)
      for (const d of tr.days)
        for (const task of d.tasks) {
          if (task.kind === 'learn' || task.kind === 'train') expect(existsSync(new URL(`../data/openings/${task.ref}.json`, import.meta.url)), task.ref).toBe(true);
          if (task.kind === 'lesson' || task.kind === 'tactics') expect(lessons[task.ref!], task.ref).toBeTruthy();
          if (task.kind === 'endgame') expect(endgames.some((e) => e.id === task.ref), task.ref).toBe(true);
          if (task.kind === 'game') expect(existsSync(new URL(`../data/games/${task.ref}.json`, import.meta.url)), task.ref).toBe(true);
          expect(taskHref(task)).toMatch(/^#\//);
        }
  });

  it('treino com a outra cor leva o lado no link', () => {
    expect(taskHref({ kind: 'train', ref: 'eslava', side: 'white' })).toBe('#/aberturas/eslava/treinar?lado=brancas');
    expect(taskHref({ kind: 'train', ref: 'eslava' })).toBe('#/aberturas/eslava/treinar');
    const d4 = data.trails.find((t) => t.id === 'repertorio-d4')!;
    for (const d of d4.days) for (const task of d.tasks) if (task.kind === 'train') expect(taskHref(task)).toMatch(/lado=brancas$/);
  });

  it('dia atual, percentual e ritmo', () => {
    const tr = data.trails[0];
    let p = { start: '2026-01-01', done: [] as number[] };
    expect(currentDay(tr, p)).toBe(0);
    p = toggleDay(p, 0);
    p = toggleDay(p, 1);
    expect(currentDay(tr, p)).toBe(2);
    expect(percent(tr, p)).toBe(7);
    expect(pace(tr, p, '2026-01-02')).toBe(0);
    expect(pace(tr, p, '2026-01-05')).toBe(-3);
    expect(toggleDay(p, 1).done).toEqual([0]);
  });
});
