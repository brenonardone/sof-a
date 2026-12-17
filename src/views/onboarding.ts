/**
 * Apresentação do primeiro acesso: nível, objetivo e meta diária, numa única tela curta.
 * Pode ser pulada; nos dois casos não volta a aparecer.
 */
import { store } from '../state';
import { h } from '../ui/dom';
import { openDialog } from '../ui/dialog';
import { announce } from '../ui/announce';
import { toDateStr } from '../core/dates';
import { LEVELS } from '../core/puzzles';
import { t } from '../i18n';
import type { Settings, StudyGoal } from '../core/storage';

export function showOnboarding(onDone: () => void): void {
  const s = store.state.settings;
  let level = s.level;
  let goal: StudyGoal = 'tudo';
  let minutes = s.goalMinutes;

  const group = <T extends string | number>(name: string, legend: string, options: [T, string, string?][], current: T, set: (v: T) => void) =>
    h(
      'fieldset',
      {},
      h('legend', {}, legend),
      h(
        'div',
        { class: 'choice-list' },
        ...options.map(([value, label, hint]) => {
          const id = `ob-${name}-${value}`;
          return h(
            'div',
            { class: 'choice' },
            h('input', { type: 'radio', id, name: `ob-${name}`, value: String(value), checked: value === current, onchange: () => set(value) }),
            h('label', { for: id }, h('strong', {}, label), hint ? h('span', { class: 'muted small' }, hint) : null),
          );
        }),
      ),
    );

  let finished = false;
  const finish = (save: boolean) => {
    if (finished) return;
    finished = true;
    store.update((st) => {
      if (save) {
        st.settings.level = level;
        st.settings.goalMinutes = minutes;
      }
      st.profile = { goal: save ? goal : 'tudo', at: toDateStr() };
    });
    if (save) announce(t('onboarding.saved'));
    onDone();
  };

  const form = h(
    'form',
    {
      class: 'onboarding',
      onsubmit: (e: Event) => {
        e.preventDefault();
        finish(true);
        dlg.close();
      },
    },
    h('p', { class: 'muted' }, t('onboarding.lead')),
    group('level', t('onboarding.level'), LEVELS.map((l) => [l, t(`level.${l}`), t(`onboarding.level.${l}`)]), level, (v) => (level = v)),
    group<StudyGoal>(
      'goal',
      t('onboarding.goal'),
      [
        ['aberturas', t('onboarding.goal.aberturas'), t('onboarding.goal.aberturasHint')],
        ['taticas', t('onboarding.goal.taticas'), t('onboarding.goal.taticasHint')],
        ['tudo', t('onboarding.goal.tudo'), t('onboarding.goal.tudoHint')],
      ],
      goal,
      (v) => (goal = v),
    ),
    group<Settings['goalMinutes']>('min', t('onboarding.minutes'), ([5, 10, 20] as const).map((n) => [n, t('settings.goalMin', { n })]), minutes, (v) => (minutes = v)),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost',
          // Salva antes de fechar: o evento "close" chega depois, e a página pode recarregar antes dele.
          onclick: () => {
            finish(false);
            dlg.close();
          },
        },
        t('onboarding.skip'),
      ),
      h('button', { type: 'submit', class: 'btn' }, t('onboarding.start')),
    ),
  );
  const dlg = openDialog(t('onboarding.title'), form, () => finish(false));
  form.querySelector<HTMLInputElement>('input:checked')?.focus();
}
