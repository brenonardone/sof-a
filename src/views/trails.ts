import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { t } from '../i18n';
import { toDateStr } from '../core/dates';
import { currentDay, pace, percent, taskHref, toggleDay, type Trail, type TrailTask } from '../core/trails';
import { openingIndex } from '../core/openings';
import data from '../../data/trails.json';
import { findEndgame } from '../core/endgames';
import { gameIndex } from '../core/games';
import type { View } from '../router';

const TRAILS = (data as { trails: Trail[] }).trails;

function taskLabel(task: TrailTask, names: Map<string, string>): string {
  const th = task.ref ? t(`theme.${task.ref}`) : '';
  const op = task.ref ? (names.get(task.ref) ?? task.ref) : '';
  switch (task.kind) {
    case 'lesson':
      return `Aprenda o padrão: ${th}`;
    case 'tactics':
      return `Puzzles: ${th}`;
    case 'learn':
      return `Aprender: ${op}`;
    case 'train':
      return `Treinar: ${op}`;
    case 'daily':
      return 'Sequência diária (10 puzzles)';
    case 'review':
      return 'Revisar aberturas pendentes';
    case 'adaptive':
      return 'Treino adaptativo';
    case 'endgame':
      return `Final: ${findEndgame(task.ref ?? '')?.name ?? task.ref}`;
    case 'game': {
      const g = gameIndex().find((x) => x.id === task.ref);
      return `Partida: ${g ? `${g.white} x ${g.black} (${g.year})` : task.ref}`;
    }
  }
}

const TASK_ICON = { lesson: 'glossary', tactics: 'tactics', learn: 'openings', train: 'target', daily: 'flame', review: 'refresh', adaptive: 'zap', endgame: 'flag', game: 'games' } as const;

function goalBox(): HTMLElement {
  const today = toDateStr();
  const st = store.state;
  const minutes = Math.floor((st.activity[today]?.seconds ?? 0) / 60);
  const box = h('section', { class: 'panel-card goal-box', 'aria-labelledby': 'goal-h' });
  const paint = () => {
    const goal = store.state.settings.goalMinutes;
    const pct = Math.min(100, Math.round((minutes / goal) * 100));
    box.replaceChildren();
    append(box, [
      h('div', { class: 'progress-line' }, h('h2', { id: 'goal-h', class: 'h3', style: 'margin:0' }, icon('clock', 18), 'Meta de hoje'), h('span', {}, `${Math.min(minutes, goal)} de ${goal} min`)),
      h('div', { class: 'meter', role: 'progressbar', 'aria-labelledby': 'goal-h', 'aria-valuemin': 0, 'aria-valuemax': goal, 'aria-valuenow': Math.min(minutes, goal) }, h('span', { style: `width:${pct}%` })),
      h(
        'fieldset',
        { class: 'field' },
        h('legend', { class: 'small' }, 'Minutos por dia'),
        h(
          'div',
          { class: 'segmented' },
          ...([5, 10, 20] as const).flatMap((m) => [
            h('input', {
              type: 'radio',
              name: 'goal',
              id: `goal-${m}`,
              checked: goal === m,
              onchange: () => {
                store.update((s) => (s.settings.goalMinutes = m));
                paint();
                box.querySelector<HTMLInputElement>(`#goal-${m}`)?.focus();
              },
            }),
            h('label', { for: `goal-${m}` }, `${m} min`),
          ]),
        ),
      ),
      pct >= 100 ? h('p', { class: 'feedback ok' }, 'Meta de hoje cumprida!') : null,
    ]);
  };
  paint();
  return box;
}

export const trailsView: View = (root) => {
  const st = store.state;
  const today = toDateStr();
  root.append(
    h('h1', {}, 'Trilhas guiadas'),
    h('p', { class: 'lead' }, 'Um plano de estudo pronto: um passo por dia, no seu ritmo.'),
    goalBox(),
    h(
      'ul',
      { class: 'grid', role: 'list' },
      ...TRAILS.map((tr) => {
        const p = st.trails[tr.id];
        const pct = percent(tr, p);
        const day = currentDay(tr, p);
        const pc = pace(tr, p, today);
        return h(
          'li',
          { class: 'card' },
          h('h2', { id: `tr-${tr.id}` }, icon('trail', 20), tr.name),
          h('p', { class: 'tags' }, h('span', { class: 'tag' }, `${tr.days.length} dias`), h('span', { class: 'tag' }, t(`level.${tr.level}`))),
          h('p', {}, tr.description),
          p
            ? h('p', { class: 'muted small' }, day < 0 ? 'Trilha concluída!' : `Dia ${day + 1}: ${tr.days[day].title}${pc < 0 ? ` · ${-pc} ${pc === -1 ? 'dia' : 'dias'} atrás do plano` : pc > 0 ? ' · adiantado!' : ''}`)
            : null,
          h('div', { class: 'meter', role: 'progressbar', 'aria-label': `Progresso: ${tr.name}`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('span', { style: `width:${pct}%` })),
          h('div', { class: 'actions' }, h('a', { class: 'btn', href: `#/trilhas/${tr.id}` }, icon('play', 18), p ? 'Continuar' : 'Começar')),
        );
      }),
    ),
  );
};

export const trailView: View = (root, [id]) => {
  const tr = TRAILS.find((x) => x.id === id);
  if (!tr) {
    root.append(h('h1', {}, 'Trilha não encontrada'), h('a', { class: 'btn', href: '#/trilhas' }, 'Voltar'));
    return;
  }
  const names = new Map(openingIndex().map((o) => [o.id, o.name]));
  const level = store.state.settings.level;
  if (!store.state.trails[tr.id]) store.update((s) => (s.trails[tr.id] = { start: toDateStr(), done: [] }));

  const meter = h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Progresso da trilha', 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span'));
  const meterText = h('p', { class: 'muted small', role: 'status' });
  const list = h('ol', { class: 'trail-days' });

  function render(): void {
    const p = store.state.trails[tr!.id];
    const pct = percent(tr!, p);
    const cur = currentDay(tr!, p);
    meter.setAttribute('aria-valuenow', String(pct));
    (meter.firstElementChild as HTMLElement).style.width = `${pct}%`;
    meterText.textContent = `${p.done.length} de ${tr!.days.length} dias concluídos (${pct}%)`;
    list.replaceChildren(
      ...tr!.days.map((d, i) => {
        const done = p.done.includes(i);
        const isCur = i === cur;
        const cb = h('input', {
          type: 'checkbox',
          id: `day-${i}`,
          checked: done,
          onchange: () => {
            store.update((s) => (s.trails[tr!.id] = toggleDay(s.trails[tr!.id], i)));
            render();
            document.getElementById(`day-${i}`)?.focus();
          },
        });
        return h(
          'li',
          { class: `trail-day${done ? ' done' : ''}${isCur ? ' current' : ''}`, 'aria-current': isCur ? 'step' : null },
          h('div', { class: 'trail-day-head' }, h('label', { class: 'check', for: `day-${i}` }, cb, h('span', {}, h('strong', {}, `Dia ${i + 1}`), ` · ${d.title}`))),
          isCur || !done
            ? h(
                'ul',
                { class: 'trail-tasks' },
                ...d.tasks.map((task) => h('li', {}, h('a', { href: taskHref(task, level), class: isCur ? 'btn btn-ghost btn-sm' : '' }, icon(TASK_ICON[task.kind], 16), taskLabel(task, names)))),
              )
            : null,
        );
      }),
    );
  }

  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/trilhas' }, icon('arrowLeft', 16), 'Trilhas')),
    h('h1', {}, tr.name),
    h('p', { class: 'lead' }, tr.description),
    goalBox(),
    h('div', { class: 'trail-progress' }, meterText, meter),
    h('p', { class: 'small muted' }, 'Faça as atividades do dia e marque o dia como concluído.'),
    list,
  );
  render();
};
