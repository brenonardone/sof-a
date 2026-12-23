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
    h('div', { class: ic === 'flame' ? 'metric metric-streak' : 'metric' }, h('dt', {}, label), h('dd', {}, h('span', { class: 'num' }, value), note ? h('span', { class: 'note' }, note) : null));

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

  const banner = syncBanner();
  append(root, [
    banner.el,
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
      { class: 'metrics metrics-3' },
      stat('flame', t('home.streak'), streakText(streak(st.activity, today))),
      stat('target', t('home.accuracy'), `${acc ?? 0}%`, accuracyNote(acc)),
      stat('retry', t('home.dueToday'), String(due + errorsDue)),
    ),
    h(
      'ul',
      { class: 'rows today', 'aria-label': t('home.today') },
      h(
        'li',
        { class: 'row' },
        h('div', { class: 'row-main' }, h('h2', { id: 'goal-h', class: 'row-title' }, t('home.goal')), h('p', { class: 'muted small' }, minutes >= goal ? t('home.goalDone') : t('home.goalLeft', { n: goal - minutes }))),
        h('div', { class: 'row-side' }, h('span', { class: 'num small' }, t('home.goalText', { done: Math.min(minutes, goal), goal })), meter('goal-h', minutes, goal)),
      ),
      h(
        'li',
        { class: 'row' },
        h('div', { class: 'row-main' }, h('h2', { id: 'week-h', class: 'row-title' }, t('home.week')), h('p', { class: 'muted small' }, week.done ? t('home.weekDone') : t('home.weekLeft', { n: week.target - week.days }))),
        h('div', { class: 'row-side' }, h('span', { class: 'num small' }, t('home.weekText', { done: Math.min(week.days, week.target), goal: week.target })), meter('week-h', week.days, week.target)),
      ),
      h(
        'li',
        { class: 'row achievements-row' },
        h(
          'div',
          { class: 'row-main' },
          h('h2', { id: 'ach-h', class: 'row-title' }, t('home.achievements')),
          nextAch
            ? h('p', { class: 'muted small' }, t('home.achievementNext'), ' ', h('strong', {}, nextAch.a.title), ` — ${nextAch.a.description} (${nextAch.p.value}/${nextAch.p.target})`)
            : h('p', { class: 'muted small' }, t('home.achievementsAll')),
          unlocked.length ? h('ul', { class: 'chips', 'aria-label': t('home.achievementsUnlocked') }, ...unlocked.map((a) => h('li', { class: 'tag tag-gold', title: a.description }, icon('trophy', 14), a.title))) : null,
        ),
        h('div', { class: 'row-side' }, h('span', { class: 'num small' }, t('home.achievementsCount', { n: unlocked.length, total: ACHIEVEMENTS.length }))),
      ),
    ),
    h('h2', { class: 'section-title' }, t('home.more')),
    h(
      'ul',
      { class: 'link-list' },
      ...([
        ['#/taticas/diaria', t('home.daily'), t('home.dailyDesc')],
        ['#/aberturas', t('nav.openings'), t('openings.intro')],
        ['#/trilhas', t('home.trails'), t('home.trailsDesc')],
        ['#/estilo', t('home.style'), t('home.styleDesc')],
      ] as const).map(([href2, title, desc]) =>
        h('li', {}, h('a', { href: href2 }, h('span', { class: 'link-text' }, h('strong', {}, title), h('span', { class: 'muted small' }, desc)), icon('next', 18))),
      ),
    ),
  ]);

  if (!st.profile) void import('./onboarding').then((m) => m.showOnboarding(() => void render()));
  return banner.destroy;
};

/**
 * Faixa discreta quando a sincronização com o GitHub falha. Lê o estado salvo (sem carregar o
 * módulo de sincronização) e acompanha as mudanças pelo evento "sofia-sync".
 */
function syncBanner(): { el: HTMLElement; destroy: () => void } {
  const text = h('span', {});
  const el = h('p', { class: 'sync-banner', role: 'status', hidden: true }, icon('retry', 16), text, ' ', h('a', { href: '#/ajustes' }, 'Ver nos Ajustes'));
  const show = (message?: string) => {
    el.hidden = !message;
    text.textContent = message ? `Sincronização com o GitHub: ${message}` : '';
  };
  try {
    if (localStorage.getItem('sofia:sync:config')) show((JSON.parse(localStorage.getItem('sofia:sync:meta') ?? '{}') as { lastError?: string }).lastError);
  } catch {
    /* sem armazenamento: sem faixa */
  }
  const onSync = (e: Event) => {
    const s = (e as CustomEvent<{ kind: string; message?: string }>).detail;
    if (s.kind === 'error') show(s.message);
    else if (s.kind === 'idle' || s.kind === 'off') show(undefined);
  };
  window.addEventListener('sofia-sync', onSync);
  return { el, destroy: () => window.removeEventListener('sofia-sync', onSync) };
}

/** "1 dia" ou "N dias". */
export function streakText(n: number): string {
  return n === 1 ? t('home.streakOne') : t('home.streakDays', { n });
}
