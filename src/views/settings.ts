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

  const radios = <K extends keyof Settings>(key: K, legend: string, options: [Settings[K], string][]) =>
    h(
      'fieldset',
      {},
      h('legend', {}, legend),
      ...options.map(([value, label]) => {
        const id = `${key}-${value}`;
        return h(
          'div',
          { class: 'check' },
          h('input', { type: 'radio', id, name: key, value: String(value), checked: s[key] === value, onchange: () => save(key, value) }),
          h('label', { for: id }, label),
        );
      }),
    );

  const checkbox = (key: 'contrast' | 'coords' | 'announce', label: string) =>
    h(
      'div',
      { class: 'check' },
      h('input', { type: 'checkbox', id: `set-${key}`, checked: s[key], onchange: (e: Event) => save(key, (e.target as HTMLInputElement).checked) }),
      h('label', { for: `set-${key}` }, label),
    );

  root.append(
    h('h1', {}, t('settings.title')),
    h(
      'form',
      { onsubmit: (e: Event) => e.preventDefault() },
      radios('theme', t('settings.theme'), [
        ['auto', t('settings.theme.auto')],
        ['light', t('settings.theme.light')],
        ['dark', t('settings.theme.dark')],
      ]),
      h('fieldset', {}, h('legend', {}, t('settings.appearance')), checkbox('contrast', t('settings.contrast')), checkbox('coords', t('settings.coords')), checkbox('announce', t('settings.announce'))),
      radios('board', t('settings.board'), [
        ['classic', t('settings.board.classic')],
        ['blue', t('settings.board.blue')],
        ['colorblind', t('settings.board.colorblind')],
        ['contrast', t('settings.board.contrast')],
      ]),
      radios('pieces', t('settings.pieces'), [
        ['normal', t('settings.pieces.normal')],
        ['outlined', t('settings.pieces.outlined')],
      ]),
      radios(
        'level',
        t('settings.level'),
        LEVELS.map((l) => [l, t(`level.${l}`)]),
      ),
    ),
  );
};
