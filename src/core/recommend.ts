/**
 * Próxima ação recomendada na tela inicial, em ordem de utilidade:
 * revisões pendentes > erros para revisar > sequência diária > ponto fraco > continuar > primeiro passo.
 */
import type { AppState } from './storage';
import type { DateStr } from './dates';
import { dueOpeningCards, duePuzzleErrors, weakPoints } from './stats';

export interface Recommendation {
  kind: 'first' | 'reviewOpenings' | 'reviewErrors' | 'daily' | 'weak' | 'continue' | 'explore';
  href: string;
  title: string;
  reason: string;
}

export function nextAction(s: AppState, today: DateStr, names: { theme: (id: string) => string; opening: (id: string) => string }): Recommendation {
  if (!Object.keys(s.activity).length && !Object.keys(s.puzzles).length) {
    const goal = s.profile?.goal;
    if (goal === 'aberturas') return { kind: 'first', href: '#/aberturas', title: 'Escolha sua primeira abertura', reason: 'Comece pelo modo Aprender: lance a lance, com o porquê de cada um.' };
    return { kind: 'first', href: '#/taticas/mateIn1/aula', title: 'Resolva seu primeiro puzzle', reason: 'Uma aula rápida de mate em 1 e depois a prática.' };
  }
  const due = dueOpeningCards(s, today).length;
  if (due) return { kind: 'reviewOpenings', href: '#/aberturas/revisar', title: `Revisar ${due} ${due === 1 ? 'posição' : 'posições'} de abertura`, reason: 'A repetição espaçada marcou estas posições para hoje. Revisar no dia certo fixa a memória.' };
  const errors = duePuzzleErrors(s, today).length;
  if (errors) return { kind: 'reviewErrors', href: '#/taticas/erros', title: `Revisar ${errors} ${errors === 1 ? 'puzzle errado' : 'puzzles errados'}`, reason: 'Refazer o que você errou é o treino que mais rende.' };
  const daily = s.daily && s.daily.date === today ? s.daily : undefined;
  if (!daily || Object.keys(daily.results).length < daily.ids.length)
    return { kind: 'daily', href: '#/taticas/diaria', title: daily ? 'Terminar a sequência diária' : 'Sequência diária de táticas', reason: '10 puzzles escolhidos para hoje no seu nível.' };
  const [weak] = weakPoints(s, 1);
  if (weak) {
    const href = weak.kind === 'theme' ? `#/taticas/${weak.id}/${s.settings.level}` : `#/aberturas/${weak.id}/treinar`;
    const name = weak.kind === 'theme' ? names.theme(weak.id) : names.opening(weak.id);
    return { kind: 'weak', href, title: `Treinar: ${name}`, reason: `Seu ponto mais fraco agora: ${weak.accuracy}% de acertos.` };
  }
  if (s.last)
    return { kind: 'continue', href: `#/aberturas/${s.last.openingId}/${s.last.mode === 'learn' ? 'aprender' : 'treinar'}`, title: `Continuar: ${names.opening(s.last.openingId)}`, reason: 'Do ponto em que você parou.' };
  return { kind: 'explore', href: '#/trilhas', title: 'Escolha uma trilha guiada', reason: 'Um plano dia a dia para manter o ritmo.' };
}
