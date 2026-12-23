import { t } from '../i18n';
import { store } from '../state';
import { h } from '../ui/dom';
import { icon } from '../ui/icons';
import { announce } from '../ui/announce';
import { playSound } from '../ui/sound';
import { LEVELS } from '../core/puzzles';
import type { Settings, StudyGoal } from '../core/storage';
import type { View } from '../router';
import { syncSection } from './sync-settings';

/** Tira acentos e caixa, para a busca achar "animacao" em "Reduzir animações". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export const settingsView: View = (root) => {
  const s = store.state.settings;
  const save = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    store.update((st) => (st.settings[key] = value));
    announce(t('settings.saved'));
  };

  /** Grupo de opções exclusivas com aparência de "pílulas" (radio nativo por baixo). */
  const segmented = <K extends keyof Settings>(key: K, legend: string, options: [Settings[K], string][]) =>
    h(
      'fieldset',
      { class: 'setting' },
      h('legend', {}, legend),
      h(
        'div',
        { class: 'segmented' },
        ...options.flatMap(([value, label]) => {
          const id = `${key}-${value}`;
          return [
            h('input', { type: 'radio', id, name: key, value: String(value), checked: s[key] === value, onchange: () => save(key, value) }),
            h('label', { for: id }, label),
          ];
        }),
      ),
    );

  const checkbox = (key: 'contrast' | 'coords' | 'announce' | 'cvd' | 'reduceMotion' | 'adaptive' | 'sound', label: string, onchange?: (v: boolean) => void) =>
    h(
      'div',
      { class: 'check setting' },
      h('input', {
        type: 'checkbox',
        id: `set-${key}`,
        checked: s[key],
        onchange: (e: Event) => {
          const v = (e.target as HTMLInputElement).checked;
          save(key, v);
          onchange?.(v);
        },
      }),
      h('label', { for: `set-${key}` }, label),
    );

  const goal = store.state.profile?.goal ?? 'tudo';
  const volumeOut = h('output', { for: 'set-volume', id: 'volume-out' }, `${Math.round(s.volume * 100)}%`);
  const volume = h('input', {
    type: 'range',
    id: 'set-volume',
    min: 0,
    max: 100,
    step: 10,
    value: Math.round(s.volume * 100),
    disabled: !s.sound,
    oninput: (e: Event) => (volumeOut.textContent = `${(e.target as HTMLInputElement).value}%`),
    onchange: (e: Event) => {
      save('volume', Number((e.target as HTMLInputElement).value) / 100);
      playSound('move');
    },
  });
  const testBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', disabled: !s.sound, onclick: () => playSound('correct', true) }, icon('volume', 18), t('settings.soundTest'));

  // Motor offline: confere se já está guardado e oferece o download.
  const engineStatus = h('span', { class: 'muted small', role: 'status' });
  const engineBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-ghost',
      onclick: async () => {
        engineBtn.disabled = true;
        engineStatus.textContent = t('engine.downloading');
        const { cacheEngine } = await import('../engine/stockfish');
        try {
          await cacheEngine();
          engineStatus.textContent = t('engine.cached');
          engineBtn.hidden = true;
        } catch (err) {
          console.error(err);
          engineStatus.textContent = t('engine.downloadFailed');
          engineBtn.disabled = false;
        }
      },
    },
    icon('download', 18),
    t('engine.download'),
  );
  void import('../engine/stockfish').then(async ({ isEngineCached }) => {
    if (await isEngineCached()) {
      engineStatus.textContent = t('engine.cached');
      engineBtn.hidden = true;
    }
  });

  const section = (id: string, title: string, ...children: (Node | null)[]) =>
    h('section', { class: 'card settings-section', 'aria-labelledby': `sec-${id}`, 'data-section': id }, h('h2', { id: `sec-${id}` }, title), ...children);

  const sync = syncSection();
  const sections = [
    section(
      'aparencia',
      t('settings.appearance'),
      segmented('theme', t('settings.theme'), [
        ['auto', t('settings.theme.auto')],
        ['light', t('settings.theme.light')],
        ['dark', t('settings.theme.dark')],
      ]),
      segmented('fontSize', t('settings.font'), [
        ['normal', t('settings.font.normal')],
        ['large', t('settings.font.large')],
        ['xlarge', t('settings.font.xlarge')],
      ]),
    ),
    section(
      'tabuleiro',
      t('settings.board'),
      segmented('board', t('settings.boardColors'), [
        ['moss', t('settings.board.moss')],
        ['sand', t('settings.board.sand')],
        ['graphite', t('settings.board.graphite')],
      ]),
      segmented('pieces', t('settings.pieces'), [
        ['normal', t('settings.pieces.normal')],
        ['outlined', t('settings.pieces.outlined')],
      ]),
      checkbox('coords', t('settings.coords')),
    ),
    section(
      'som',
      t('settings.sound'),
      h('p', { class: 'muted small' }, t('settings.soundHint')),
      checkbox('sound', t('settings.soundOn'), (on) => {
        volume.disabled = !on;
        testBtn.disabled = !on;
        if (on) playSound('correct');
      }),
      h('div', { class: 'setting range-row' }, h('label', { for: 'set-volume' }, t('settings.volume')), volume, volumeOut),
      h('div', { class: 'setting' }, testBtn),
    ),
    section(
      'acessibilidade',
      t('settings.a11y'),
      checkbox('contrast', t('settings.contrast')),
      checkbox('cvd', t('settings.cvd')),
      checkbox('reduceMotion', t('settings.motion')),
      checkbox('announce', t('settings.announce')),
      h('p', { class: 'muted small setting' }, t('settings.shortcutsHint')),
    ),
    section(
      'estudo',
      t('settings.study'),
      segmented(
        'level',
        t('settings.level'),
        LEVELS.map((l) => [l, t(`level.${l}`)]),
      ),
      h(
        'fieldset',
        { class: 'setting' },
        h('legend', {}, t('onboarding.goal')),
        h(
          'div',
          { class: 'segmented' },
          ...(['aberturas', 'taticas', 'tudo'] as StudyGoal[]).flatMap((g) => [
            h('input', {
              type: 'radio',
              id: `goal-${g}`,
              name: 'study-goal',
              checked: goal === g,
              onchange: () => {
                store.update((st) => (st.profile = { goal: g, at: st.profile?.at ?? new Date().toISOString().slice(0, 10) }));
                announce(t('settings.saved'));
              },
            }),
            h('label', { for: `goal-${g}` }, t(`onboarding.goal.${g}`)),
          ]),
        ),
      ),
      segmented('goalMinutes', t('settings.goal'), [5, 10, 20].map((n) => [n as Settings['goalMinutes'], t('settings.goalMin', { n })])),
      segmented('weeklyDays', t('settings.weeklyDays'), [3, 5, 7].map((n) => [n as Settings['weeklyDays'], t('settings.weeklyDaysN', { n })])),
      segmented('timer', t('settings.timer'), [
        [0, t('settings.timerOff')],
        ...[30, 60, 120].map((n) => [n as Settings['timer'], t('settings.timerSec', { n })] as [Settings['timer'], string]),
      ]),
      checkbox('adaptive', t('settings.adaptive')),
    ),
    section(
      'offline',
      t('settings.offline'),
      h('p', { class: 'setting small' }, t('engine.offlineText')),
      h('div', { class: 'setting btn-row' }, engineBtn, engineStatus),
    ),
    section('sincronizacao', 'Sincronização', sync.el),
    section(
      'dados',
      t('settings.data'),
      h('p', { class: 'setting' }, t('settings.dataText')),
      h('p', { class: 'setting' }, h('a', { class: 'btn btn-ghost', href: '#/progresso' }, icon('download', 18), t('settings.dataLink'))),
    ),
    section(
      'sobre',
      t('settings.about'),
      h('dl', { class: 'about setting' }, h('dt', {}, t('settings.version')), h('dd', { 'data-version': '' }, __APP_VERSION__), h('dt', {}, t('settings.buildDate')), h('dd', {}, __BUILD_DATE__)),
      h('p', { class: 'small setting' }, t('settings.aboutText')),
      h('p', { class: 'small muted setting' }, t('settings.credits')),
      h('p', { class: 'setting' }, h('a', { href: 'https://github.com/brenonardone/sof-a', rel: 'noopener' }, t('settings.source'))),
    ),
  ];

  // Busca: esconde as opções que não combinam; mostra a seção inteira se o título combinar.
  const empty = h('p', { class: 'empty', hidden: true, role: 'status' }, t('settings.searchEmpty'));
  const search = h('input', {
    type: 'search',
    id: 'settings-search',
    placeholder: t('settings.searchPlaceholder'),
    autocomplete: 'off',
    oninput: () => {
      const q = normalize(search.value.trim());
      let shown = 0;
      for (const sec of sections) {
        const titleHit = !q || normalize(sec.querySelector('h2')?.textContent ?? '').includes(q);
        let any = false;
        sec.querySelectorAll<HTMLElement>('.setting').forEach((el) => {
          const hit = titleHit || normalize(el.textContent ?? '').includes(q);
          el.hidden = !hit;
          any ||= hit;
        });
        sec.hidden = !any;
        if (any) shown++;
      }
      empty.hidden = shown > 0;
    },
  });

  root.append(
    h('div', { class: 'page-head' }, h('h1', {}, t('settings.title'))),
    h('div', { class: 'search settings-search', role: 'search' }, h('label', { for: 'settings-search', class: 'sr-only' }, t('settings.search')), icon('search', 18), search),
    h(
      'nav',
      { class: 'settings-toc', 'aria-label': t('settings.sections') },
      ...sections.map((sec) => h('a', { href: `#sec-${sec.dataset.section}`, onclick: (e: Event) => (e.preventDefault(), sec.scrollIntoView({ block: 'start' }), sec.querySelector<HTMLElement>('input, a, button')?.focus()) }, sec.querySelector('h2')?.textContent ?? '')),
    ),
    h('form', { class: 'settings-form', onsubmit: (e: Event) => e.preventDefault() }, ...sections),
    empty,
  );
  return () => sync.destroy();
};
