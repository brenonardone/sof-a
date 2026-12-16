import { t } from '../i18n';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { announce } from '../ui/announce';
import { lineChart, percentBars, stackedBars } from '../ui/charts';
import { toDateStr } from '../core/dates';
import { accuracy, lastDays, streak } from '../core/stats';
import { THEMES } from '../core/puzzles';
import type { View } from '../router';

export const progressView: View = (root) => {
  const render = () => {
    root.replaceChildren();
    const st = store.state;
    const today = toDateStr();
    const days = lastDays(st.activity, today, 14);
    const short = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
    const acc = accuracy(st.activity);
    const themes = THEMES.filter((th) => st.themeStats[th]?.attempts).map((th) => {
      const s = st.themeStats[th];
      return { label: t(`theme.${th}`), value: Math.round((s.correct / s.attempts) * 100), attempts: s.attempts };
    });
    const status = h('p', { role: 'status', class: 'muted' });

    append(root, [
      h('h1', {}, t('progress.title')),
      h(
        'dl',
        { class: 'stats' },
        h('div', { class: 'stat' }, h('dt', {}, t('home.streak')), h('dd', {}, t('home.streakDays', { n: streak(st.activity, today) }))),
        h('div', { class: 'stat' }, h('dt', {}, t('home.accuracy')), h('dd', {}, acc === null ? '—' : `${acc}%`)),
        h('div', { class: 'stat' }, h('dt', {}, t('progress.puzzles')), h('dd', {}, String(Object.keys(st.puzzles).length))),
        h('div', { class: 'stat' }, h('dt', {}, t('progress.openingCards')), h('dd', {}, String(Object.keys(st.openingCards).length))),
      ),
      days.some((d) => d.total)
        ? [
            stackedBars({
              title: t('progress.last14'),
              description: days.map((d) => t('progress.chartTotal', { date: short(d.date), n: d.total, ok: d.ok })).join('; '),
              labels: days.map((d) => d.date.slice(8)),
              a: days.map((d) => d.ok),
              b: days.map((d) => d.total - d.ok),
              aLabel: 'Certos',
              bLabel: 'Errados',
              table: { headers: ['Dia', 'Exercícios', 'Certos'], rows: days.map((d) => [short(d.date), d.total, d.ok]) },
            }),
            lineChart({
              title: `${t('home.accuracy')} (%)`,
              description: days.map((d) => `${short(d.date)}: ${d.total ? Math.round((d.ok / d.total) * 100) + '%' : '—'}`).join('; '),
              labels: days.map((d) => d.date.slice(8)),
              values: days.map((d) => (d.total ? Math.round((d.ok / d.total) * 100) : null)),
              max: 100,
              unit: '%',
              table: { headers: ['Dia', '% de acertos'], rows: days.map((d) => [short(d.date), d.total ? `${Math.round((d.ok / d.total) * 100)}%` : '—']) },
            }),
          ]
        : h('p', { class: 'card' }, t('progress.noData')),
      themes.length
        ? percentBars({
            title: t('progress.byTheme'),
            description: themes.map((x) => `${x.label}: ${x.value}% em ${x.attempts}`).join('; '),
            items: themes,
            table: { headers: ['Tema', '% de acertos', 'Puzzles'], rows: themes.map((x) => [x.label, `${x.value}%`, x.attempts]) },
          })
        : null,
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'data-h' },
        h('h2', { id: 'data-h' }, t('settings.data')),
        h(
          'div',
          { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn', onclick: exportFile }, t('progress.export')),
          h('label', { class: 'btn btn-ghost', for: 'import-file' }, t('progress.import')),
          h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'sr-only', onchange: (e: Event) => importFile(e, status) }),
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn-ghost',
              onclick: () => {
                if (confirm(t('progress.resetConfirm'))) {
                  store.reset();
                  render();
                  announce(t('progress.resetDone'));
                }
              },
            },
            t('progress.reset'),
          ),
        ),
        status,
      ),
    ]);
  };

  function exportFile(): void {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `sofia-progresso-${toDateStr()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importFile(e: Event, status: HTMLElement): Promise<void> {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      store.importJson(await file.text());
      render();
      announce(t('progress.imported'));
    } catch {
      status.textContent = t('progress.importError');
    }
  }

  render();
};
