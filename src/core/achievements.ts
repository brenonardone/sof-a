/**
 * Conquistas e meta semanal: poucas, ligadas a hábitos de estudo (sem pontos nem ranking).
 * Funções puras: recebem o estado e devolvem o que mudou.
 */
import type { AppState } from './storage';
import type { DateStr } from './dates';
import { streak, weekly } from './stats';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  /** Progresso atual e alvo, para mostrar uma barra. */
  progress: (s: AppState, today: DateStr) => { value: number; target: number };
}

const solved = (s: AppState) => Object.values(s.puzzles).filter((p) => p.correct > 0).length;
const learned = (s: AppState) => Object.values(s.openingCards).filter((c) => c.reps >= 2).length;
const studyDays = (s: AppState) => Object.values(s.activity).filter((d) => d.puzzles + d.moves > 0).length;
const trailDays = (s: AppState) => Math.max(0, ...Object.values(s.trails).map((t) => t.done.length));

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primeiro-puzzle', title: 'Primeiro puzzle', description: 'Resolva seu primeiro puzzle.', progress: (s) => ({ value: Math.min(solved(s), 1), target: 1 }) },
  { id: 'puzzles-50', title: '50 puzzles', description: 'Resolva 50 puzzles diferentes.', progress: (s) => ({ value: Math.min(solved(s), 50), target: 50 }) },
  { id: 'puzzles-250', title: '250 puzzles', description: 'Resolva 250 puzzles diferentes.', progress: (s) => ({ value: Math.min(solved(s), 250), target: 250 }) },
  { id: 'repertorio-10', title: 'Repertório começando', description: 'Aprenda 10 posições de abertura (acertadas em duas revisões).', progress: (s) => ({ value: Math.min(learned(s), 10), target: 10 }) },
  { id: 'repertorio-100', title: 'Repertório sólido', description: 'Aprenda 100 posições de abertura.', progress: (s) => ({ value: Math.min(learned(s), 100), target: 100 }) },
  { id: 'sequencia-3', title: 'Três dias seguidos', description: 'Estude 3 dias seguidos.', progress: (s, d) => ({ value: Math.min(streak(s.activity, d), 3), target: 3 }) },
  { id: 'sequencia-7', title: 'Uma semana seguida', description: 'Estude 7 dias seguidos.', progress: (s, d) => ({ value: Math.min(streak(s.activity, d), 7), target: 7 }) },
  { id: 'dias-30', title: '30 dias de estudo', description: 'Some 30 dias com estudo (não precisam ser seguidos).', progress: (s) => ({ value: Math.min(studyDays(s), 30), target: 30 }) },
  { id: 'estilo', title: 'Conheça seu estilo', description: 'Faça o quiz "Descubra seu estilo".', progress: (s) => ({ value: s.masters.style ? 1 : 0, target: 1 }) },
  { id: 'trilha-7', title: 'Uma semana de trilha', description: 'Conclua 7 dias de uma trilha guiada.', progress: (s) => ({ value: Math.min(trailDays(s), 7), target: 7 }) },
];

/** Conquistas recém-alcançadas (ainda não registradas no estado). */
export function newlyUnlocked(s: AppState, today: DateStr): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !s.achievements[a.id]).filter((a) => {
    const p = a.progress(s, today);
    return p.value >= p.target;
  });
}

/** Meta semanal: dias com estudo nesta semana (segunda a domingo) contra a meta. */
export function weeklyGoal(s: AppState, today: DateStr): { days: number; target: number; done: boolean } {
  const [week] = weekly(s.activity, today, 1);
  const target = s.settings.weeklyDays;
  return { days: week.days, target, done: week.days >= target };
}
