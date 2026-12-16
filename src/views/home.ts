import { t } from '../i18n';
import { store } from '../state';
import { h } from '../ui/dom';
import { toDateStr } from '../core/dates';
import { accuracy, dueOpeningCards, duePuzzleErrors, puzzleErrors, streak } from '../core/stats';
import type { View } from '../router';

export const homeView: View = (root) => {
  const today = toDateStr();
  const st = store.state;
  const acc = accuracy(st.activity);
  const due = dueOpeningCards(st, today).length;
  const errorsDue = duePuzzleErrors(st, today).length;
  const errors = puzzleErrors(st).length;
  const daily = st.daily?.date === today ? Object.keys(st.daily.results).length : 0;

  const stat = (label: string, value: string) => h('div', { class: 'stat' }, h('dt', {}, label), h('dd', {}, value));

  root.append(
    h('h1', {}, t('home.title')),
    h('p', { class: 'muted' }, t('app.tagline')),
    h(
      'dl',
      { class: 'stats' },
      stat(t('home.streak'), t('home.streakDays', { n: streak(st.activity, today) })),
      stat(t('home.accuracy'), acc === null ? '—' : `${acc}%`),
      stat(t('home.dueToday'), t('home.dueItems', { n: due + errorsDue })),
    ),
    h(
      'div',
      { class: 'grid' },
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'h-daily' },
        h('h2', { id: 'h-daily' }, t('home.daily')),
        h('p', {}, t('home.dailyDesc')),
        h('p', { class: 'muted' }, t('home.dailyDone', { done: daily, total: 10 })),
        h('a', { class: 'btn', href: '#/taticas/diaria' }, t('home.start')),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'h-op' },
        h('h2', { id: 'h-op' }, t('home.reviewOpenings')),
        h('p', {}, t('home.reviewOpeningsDesc')),
        h('p', { class: 'muted' }, t('home.dueItems', { n: due })),
        h('a', { class: 'btn', href: due ? '#/aberturas/revisar' : '#/aberturas' }, due ? t('home.start') : t('nav.openings')),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'h-err' },
        h('h2', { id: 'h-err' }, t('home.reviewErrors')),
        h('p', {}, t('home.reviewErrorsDesc', { n: errors })),
        h('a', { class: errors ? 'btn' : 'btn btn-ghost', href: errors ? '#/taticas/erros' : '#/taticas' }, errors ? t('home.start') : t('nav.tactics')),
      ),
    ),
  );
};
