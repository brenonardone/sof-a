import { t } from '../i18n';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { toDateStr } from '../core/dates';
import { accuracy, dueOpeningCards, duePuzzleErrors, streak } from '../core/stats';
import { nextAction } from '../core/recommend';
import { ACHIEVEMENTS, weeklyGoal } from '../core/achievements';
import { openingIndex } from '../core/openings';
import { render, type View } from '../router';

export function accuracyNote(acc: number | null): string {
  if (acc === null) return t('home.accuracyEmpty');
  if (acc < 50) return t('home.accuracyLow');
  if (acc < 80) return t('home.accuracyMid');
  return t('home.accuracyHigh');
}

/** Nome legível de uma abertura (com o id como reserva). */
export function openingName(id: string): string {
  return openingIndex(store.state.customOpenings).find((o) => o.id === id)?.name ?? id.replace(/-/g, ' ');
}

const meter = (labelId: string, value: number, max: number) =>
  h(
    'div',
    { class: 'meter', role: 'progressbar', 'aria-labelledby': labelId, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': Math.min(value, max) },
    h('span', { style: `width:${Math.min(100, Math.round((value / Math.max(1, max)) * 100))}%` }),
  );

export const homeView: View = (root) => {
  const today = toDateStr();
  const st = store.state;
  const acc = accuracy(st.activity);
  const due = dueOpeningCards(st, today).length;
  const errorsDue = duePuzzleErrors(st, today).length;
  const minutes = Math.floor((st.activity[today]?.seconds ?? 0) / 60);
  const goal = st.settings.goalMinutes;
  const rec = nextAction(st, today, { theme: (id) => t(`theme.${id}`), opening: openingName });
  const week = weeklyGoal(st, today);
  // Conta também o que já foi alcançado mas ainda não registrado (o registro roda em segundo plano).
  const progress = ACHIEVEMENTS.map((a) => ({ a, p: a.progress(st, today) }));
  const done = (x: (typeof progress)[number]) => !!st.achievements[x.a.id] || x.p.value >= x.p.target;
  const unlocked = progress.filter(done).map((x) => x.a);
  const nextAch = progress.filter((x) => !done(x)).sort((x, y) => y.p.value / y.p.target - x.p.value / x.p.target)[0];

  const stat = (ic: Parameters<typeof icon>[0], label: string, value: string, note?: string) =>
    h('div', { class: ic === 'flame' ? 'stat stat-streak' : 'stat' }, h('dt', {}, icon(ic, 16), label), h('dd', {}, value, note ? h('span', { class: 'note' }, note) : null));

  // "Continuar de onde parei" só aparece quando não é já a ação recomendada.
  const cont =
    st.last && rec.kind !== 'continue'
      ? h(
          'a',
          { class: 'resume', href: `#/aberturas/${st.last.openingId}/${st.last.mode === 'learn' ? 'aprender' : 'treinar'}` },
          icon('retry', 18),
          h('span', {}, h('span', { class: 'muted small' }, t('home.resume')), h('strong', {}, `${openingName(st.last.openingId)} · ${t(st.last.mode === 'learn' ? 'openings.learn' : 'openings.train')}`)),
        )
      : null;

  append(root, [
    h(
      'section',
      { class: 'hero' },
      h('h1', {}, t('home.title')),
      h('p', {}, t('home.lead')),
      h(
        'div',
        { class: 'next-action' },
        h('p', { class: 'muted small', id: 'next-h' }, t('home.next')),
        h('a', { class: 'btn btn-lg', href: rec.href, 'aria-describedby': 'next-why' }, icon('play', 20), rec.title),
        h('p', { class: 'muted small', id: 'next-why' }, rec.reason),
      ),
      cont,
    ),
    h(
      'dl',
      { class: 'stats' },
      stat('flame', t('home.streak'), streakText(streak(st.activity, today))),
      stat('target', t('home.accuracy'), `${acc ?? 0}%`, accuracyNote(acc)),
      stat('retry', t('home.dueToday'), String(due + errorsDue)),
    ),
    h(
      'div',
      { class: 'grid grid-2 goals' },
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'goal-h' },
        h('div', { class: 'progress-line' }, h('h2', { id: 'goal-h', class: 'small' }, t('home.goal')), h('span', {}, t('home.goalText', { done: Math.min(minutes, goal), goal }))),
        meter('goal-h', minutes, goal),
        h('p', { class: 'muted small' }, minutes >= goal ? t('home.goalDone') : t('home.goalLeft', { n: goal - minutes })),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'week-h' },
        h('div', { class: 'progress-line' }, h('h2', { id: 'week-h', class: 'small' }, t('home.week')), h('span', {}, t('home.weekText', { done: Math.min(week.days, week.target), goal: week.target }))),
        meter('week-h', week.days, week.target),
        h('p', { class: 'muted small' }, week.done ? t('home.weekDone') : t('home.weekLeft', { n: week.target - week.days })),
      ),
    ),
    h(
      'section',
      { class: 'card achievements-card', 'aria-labelledby': 'ach-h' },
      h('div', { class: 'progress-line' }, h('h2', { id: 'ach-h', class: 'small' }, icon('trophy', 16), t('home.achievements')), h('span', {}, t('home.achievementsCount', { n: unlocked.length, total: ACHIEVEMENTS.length }))),
      nextAch
        ? h('p', { class: 'small' }, t('home.achievementNext'), ' ', h('strong', {}, nextAch.a.title), ` — ${nextAch.a.description} (${nextAch.p.value}/${nextAch.p.target})`)
        : h('p', { class: 'small' }, t('home.achievementsAll')),
      unlocked.length ? h('ul', { class: 'chips', 'aria-label': t('home.achievementsUnlocked') }, ...unlocked.map((a) => h('li', { class: 'tag', title: a.description }, icon('check', 14), a.title))) : null,
    ),
    h('h2', { class: 'section-title' }, t('home.more')),
    h(
      'ul',
      { class: 'grid grid-sm' },
      ...([
        ['#/taticas/diaria', 'tactics', t('home.daily'), t('home.dailyDesc')],
        ['#/aberturas', 'openings', t('nav.openings'), t('openings.intro')],
        ['#/trilhas', 'trail', t('home.trails'), t('home.trailsDesc')],
        ['#/estilo', 'sparkles', t('home.style'), t('home.styleDesc')],
      ] as const).map(([href2, ic, title, desc]) =>
        h('li', { class: 'card card-link' }, h('span', { class: 'tag tag-accent card-icon' }, icon(ic, 18)), h('h3', {}, h('a', { href: href2 }, title)), h('p', { class: 'muted small' }, desc)),
      ),
    ),
  ]);

  if (!st.profile) void import('./onboarding').then((m) => m.showOnboarding(() => void render()));
};

/** "1 dia" ou "N dias". */
export function streakText(n: number): string {
  return n === 1 ? t('home.streakOne') : t('home.streakDays', { n });
}
