import type { DateStr } from './dates';
import { daysBetween } from './dates';

export type TaskKind = 'lesson' | 'tactics' | 'learn' | 'train' | 'daily' | 'review' | 'adaptive' | 'endgame' | 'game';
export interface TrailTask {
  kind: TaskKind;
  ref?: string;
  /** Só em "train": a cor do usuário, quando não é a do repertório da abertura. */
  side?: 'white' | 'black';
}
export interface TrailDay {
  title: string;
  tasks: TrailTask[];
}
export interface Trail {
  id: string;
  name: string;
  description: string;
  level: 'iniciante' | 'intermediario' | 'avancado';
  days: TrailDay[];
}
export interface TrailProgress {
  start: DateStr;
  done: number[];
}

/** Link do app para cada tarefa. */
export function taskHref(task: TrailTask, level = 'iniciante'): string {
  switch (task.kind) {
    case 'lesson':
      return `#/taticas/${task.ref}/aula`;
    case 'tactics':
      return `#/taticas/${task.ref}/${level}`;
    case 'learn':
      return `#/aberturas/${task.ref}/aprender`;
    case 'train':
      return `#/aberturas/${task.ref}/treinar${task.side ? `?lado=${task.side === 'white' ? 'brancas' : 'pretas'}` : ''}`;
    case 'daily':
      return '#/taticas/diaria';
    case 'review':
      return '#/aberturas/revisar';
    case 'adaptive':
      return '#/taticas/adaptativo';
    case 'endgame':
      return `#/finais/${task.ref}`;
    case 'game':
      return `#/partidas/${task.ref}`;
  }
}

/** Dia atual da trilha: o primeiro ainda não concluído (ou -1 se acabou). */
export function currentDay(trail: Trail, p: TrailProgress | undefined): number {
  if (!p) return 0;
  for (let i = 0; i < trail.days.length; i++) if (!p.done.includes(i)) return i;
  return -1;
}

export function percent(trail: Trail, p: TrailProgress | undefined): number {
  if (!p) return 0;
  return Math.round((new Set(p.done.filter((d) => d >= 0 && d < trail.days.length)).size / trail.days.length) * 100);
}

/** Dias de calendário desde o início, comparados aos dias concluídos (adiantado/atrasado). */
export function pace(trail: Trail, p: TrailProgress | undefined, today: DateStr): number {
  if (!p) return 0;
  const expectedDays = Math.min(trail.days.length, daysBetween(p.start, today) + 1);
  return p.done.length - expectedDays;
}

export function toggleDay(p: TrailProgress, day: number): TrailProgress {
  return { ...p, done: p.done.includes(day) ? p.done.filter((d) => d !== day) : [...p.done, day].sort((a, b) => a - b) };
}
