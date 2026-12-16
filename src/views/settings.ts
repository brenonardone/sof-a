import { t } from '../i18n';
import { store } from '../state';
import { h } from '../ui/dom';
import { announce } from '../ui/announce';
import { LEVELS } from '../core/puzzles';
import type { Settings } from '../core/storage';
import type { View } from '../router';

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
      {},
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

  const checkbox = (key: 'contrast' | 'coords' | 'announce' | 'cvd' | 'reduceMotion' | 'adaptive', label: string) =>
    h(
      'div',
      { class: 'check' },
      h('input', { type: 'checkbox', id: `set-${key}`, checked: s[key], onchange: (e: Event) => save(key, (e.target as HTMLInputElement).checked) }),
      h('label', { for: `set-${key}` }, label),
    );

  root.append(
    h('div', { class: 'page-head' }, h('h1', {}, t('settings.title'))),
    h(
      'form',
      { onsubmit: (e: Event) => e.preventDefault() },
      segmented('theme', t('settings.theme'), [
        ['auto', t('settings.theme.auto')],
        ['light', t('settings.theme.light')],
        ['dark', t('settings.theme.dark')],
      ]),
      segmented('board', t('settings.board'), [
        ['sage', t('settings.board.sage')],
        ['slate', t('settings.board.slate')],
        ['contrast', t('settings.board.contrast')],
      ]),
      segmented('fontSize', t('settings.font'), [
        ['normal', t('settings.font.normal')],
        ['large', t('settings.font.large')],
        ['xlarge', t('settings.font.xlarge')],
      ]),
      segmented('pieces', t('settings.pieces'), [
        ['normal', t('settings.pieces.normal')],
        ['outlined', t('settings.pieces.outlined')],
      ]),
      h(
        'fieldset',
        {},
        h('legend', {}, t('settings.appearance')),
        checkbox('contrast', t('settings.contrast')),
        checkbox('cvd', t('settings.cvd')),
        checkbox('reduceMotion', t('settings.motion')),
        checkbox('coords', t('settings.coords')),
        checkbox('announce', t('settings.announce')),
      ),
      segmented(
        'level',
        t('settings.level'),
        LEVELS.map((l) => [l, t(`level.${l}`)]),
      ),
      h('fieldset', {}, h('legend', {}, t('settings.study')), checkbox('adaptive', t('settings.adaptive'))),
      segmented('goalMinutes', t('settings.goal'), [5, 10, 20].map((n) => [n as Settings['goalMinutes'], t('settings.goalMin', { n })])),
      segmented('timer', t('settings.timer'), [
        [0, t('settings.timerOff')],
        ...[30, 60, 120].map((n) => [n as Settings['timer'], t('settings.timerSec', { n })] as [Settings['timer'], string]),
      ]),
    ),
  );
};
