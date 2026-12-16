import { t } from '../i18n';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { toDateStr } from '../core/dates';
import { accuracy, dueOpeningCards, duePuzzleErrors, streak } from '../core/stats';
import type { View } from '../router';

export function accuracyNote(acc: number | null): string {
  if (acc === null) return t('home.accuracyEmpty');
  if (acc < 50) return t('home.accuracyLow');
  if (acc < 80) return t('home.accuracyMid');
  return t('home.accuracyHigh');
}

export const homeView: View = (root) => {
  const today = toDateStr();
  const st = store.state;
  const acc = accuracy(st.activity);
  const due = dueOpeningCards(st, today).length;
  const errorsDue = duePuzzleErrors(st, today).length;
  const minutes = Math.floor((st.activity[today]?.seconds ?? 0) / 60);
  const goal = st.settings.goalMinutes;

  // O botão principal leva ao que é mais útil agora.
  let href = '#/taticas/diaria';
  let label = t('home.continueDaily');
  if (due) {
    href = '#/aberturas/revisar';
    label = t('home.continueDue', { n: due });
  } else if (st.last) {
    href = `#/aberturas/${st.last.openingId}/${st.last.mode === 'learn' ? 'aprender' : 'treinar'}`;
    label = t('home.continueLast', { name: st.last.openingId.replace(/-/g, ' ') });
  }
  const noActivity = !Object.keys(st.activity).length;

  const stat = (ic: Parameters<typeof icon>[0], label: string, value: string, note?: string) =>
    h('div', { class: ic === 'flame' ? 'stat stat-streak' : 'stat' }, h('dt', {}, icon(ic, 16), label), h('dd', {}, value, note ? h('span', { class: 'note' }, note) : null));

  append(root, [
    h(
      'section',
      { class: 'hero' },
      h('h1', {}, t('home.title')),
      h('p', {}, t('home.lead')),
      h(
        'div',
        { class: 'actions' },
        h('a', { class: 'btn btn-lg', href: noActivity ? '#/taticas/mateIn1/iniciante' : href }, icon('play', 20), noActivity ? t('home.firstPuzzle') : label),
      ),
    ),
    h(
      'dl',
      { class: 'stats' },
      stat('flame', t('home.streak'), streakText(streak(st.activity, today))),
      stat('target', t('home.accuracy'), `${acc ?? 0}%`, accuracyNote(acc)),
      stat('retry', t('home.dueToday'), String(due + errorsDue)),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'goal-h' },
      h('div', { class: 'progress-line' }, h('h2', { id: 'goal-h', class: 'small', style: 'margin:0' }, t('home.goal')), h('span', {}, t('home.goalText', { done: Math.min(minutes, goal), goal }))),
      h(
        'div',
        { class: 'meter', role: 'progressbar', 'aria-labelledby': 'goal-h', 'aria-valuemin': 0, 'aria-valuemax': goal, 'aria-valuenow': Math.min(minutes, goal) },
        h('span', { style: `width:${Math.min(100, Math.round((minutes / goal) * 100))}%` }),
      ),
    ),
    h('h2', { class: 'section-title', style: 'margin-top:32px' }, t('home.more')),
    h(
      'ul',
      { class: 'grid grid-sm' },
      ...([
        ['#/taticas/diaria', 'tactics', t('home.daily'), t('home.dailyDesc')],
        ['#/aberturas', 'openings', t('nav.openings'), t('openings.intro')],
        ['#/trilhas', 'trail', 'Trilhas guiadas', 'Um plano de estudo dia a dia com meta diária.'],
        ['#/estilo', 'sparkles', 'Descubra seu estilo', 'Responda a 10 perguntas e veja qual mestre joga como você.'],
      ] as const).map(([href2, ic, title, desc]) =>
        h('li', { class: 'card card-link' }, h('span', { class: 'tag tag-accent', style: 'align-self:flex-start;margin-bottom:12px' }, icon(ic, 18)), h('h3', {}, h('a', { href: href2 }, title)), h('p', { class: 'muted small' }, desc)),
      ),
    ),
  ]);
};

/** "1 dia" ou "N dias". */
export function streakText(n: number): string {
  return n === 1 ? t('home.streakOne') : t('home.streakDays', { n });
}
