import { t } from '../i18n';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { heatmapChart, lineChart, percentBars, stackedBars } from '../ui/charts';
import { toDateStr } from '../core/dates';
import { accuracy, heatmap, lastDays, streak, weakPoints, weekly } from '../core/stats';
import { THEMES } from '../core/puzzles';
import { openingIndex } from '../core/openings';
import { CURRENT_VERSION, Store } from '../core/storage';
import { confirmAction } from '../ui/confirm';
import { toast } from '../ui/toast';
import { accuracyNote, streakText } from './home';
import type { View } from '../router';

const short = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export const progressView: View = (root) => {
  const render = () => {
    root.replaceChildren();
    const st = store.state;
    const today = toDateStr();
    const names = new Map(openingIndex(st.customOpenings).map((o) => [o.id, o.name]));
    const days = lastDays(st.activity, today, 14);
    const weeks = weekly(st.activity, today, 8);
    const acc = accuracy(st.activity);
    const hasData = days.some((d) => d.total) || weeks.some((w) => w.total);
    const themes = THEMES.filter((th) => st.themeStats[th]?.attempts).map((th) => {
      const s = st.themeStats[th];
      return { label: t(`theme.${th}`), value: Math.round((s.correct / s.attempts) * 100), attempts: s.attempts };
    });
    const openings = Object.entries(st.openingStats ?? {})
      .filter(([, s]) => s.attempts)
      .map(([id, s]) => ({ label: names.get(id) ?? id, value: Math.round((s.correct / s.attempts) * 100), attempts: s.attempts }))
      .sort((a, b) => b.attempts - a.attempts)
      .slice(0, 12);
    const weak = weakPoints(st);
    const learned = Object.keys(st.openingCards).length;
    const minutesWeek = Math.round(weeks[weeks.length - 1].seconds / 60);
    const status = h('p', { role: 'status', class: 'muted' });
    const level = st.settings.level;

    append(root, [
      h('h1', {}, t('progress.title')),
      h(
        'dl',
        { class: 'metrics' },
        h('div', { class: 'metric' }, h('dt', {}, t('home.streak')), h('dd', {}, streakText(streak(st.activity, today)))),
        h('div', { class: 'metric' }, h('dt', {}, t('home.accuracy')), h('dd', {}, `${acc ?? 0}%`, h('span', { class: 'note' }, accuracyNote(acc)))),
        h('div', { class: 'metric' }, h('dt', {}, 'Rating tático'), h('dd', {}, String(st.rating.value), h('span', { class: 'note' }, st.rating.games ? `${st.rating.games} puzzles avaliados` : 'Começa em 1200'))),
        h('div', { class: 'metric' }, h('dt', {}, 'Esta semana'), h('dd', {}, `${minutesWeek} min`, h('span', { class: 'note' }, `${Object.keys(st.puzzles).length} puzzles · ${learned} posições`))),
      ),
      !hasData
        ? h(
            'section',
            { class: 'card empty' },
            h('h2', {}, 'Seus gráficos aparecem aqui'),
            h('p', {}, t('progress.noData')),
            h(
              'div',
              { class: 'btn-row' },
              h('a', { class: 'btn', href: '#/taticas/mateIn1/aula' }, icon('sparkles', 18), 'Resolva seu primeiro puzzle'),
              h('a', { class: 'btn btn-ghost', href: '#/aberturas/italiana/aprender' }, icon('openings', 18), 'Aprenda uma abertura'),
            ),
          )
        : null,
      weak.length
        ? h(
            'section',
            { class: 'card', 'aria-labelledby': 'weak-h' },
            h('h2', { id: 'weak-h' }, 'Pontos fracos'),
            h('p', { class: 'muted small' }, 'Onde você mais erra. Um pouco de treino aqui rende muito.'),
            h(
              'ul',
              { class: 'weak-list' },
              ...weak.map((w) => {
                const label = w.kind === 'theme' ? t(`theme.${w.id}`) : (names.get(w.id) ?? w.id);
                const href = w.kind === 'theme' ? `#/taticas/${w.id}/${level}` : `#/aberturas/${w.id}/treinar`;
                return h(
                  'li',
                  {},
                  h('span', {}, h('strong', {}, label), h('span', { class: 'muted' }, ` · ${w.kind === 'theme' ? 'tática' : 'abertura'} · ${w.accuracy}% em ${w.attempts}`)),
                  h('a', { class: 'btn btn-sm', href, 'aria-label': `Treinar agora: ${label}` }, icon('play', 16), 'Treinar agora'),
                );
              }),
            ),
          )
        : null,
      hasData
        ? h(
            'div',
            { class: 'charts-grid' },
            heatmapChart({
              title: 'Dias estudados (12 semanas)',
              description: `${heatmap(st.activity, today, 12)
                .flat()
                .filter((d) => d.count).length} dias com estudo nas últimas 12 semanas.`,
              cols: heatmap(st.activity, today, 12),
              table: {
                headers: ['Dia', 'Exercícios'],
                rows: heatmap(st.activity, today, 12)
                  .flat()
                  .filter((d) => d.count)
                  .map((d) => [short(d.date), d.count]),
              },
            }),
            stackedBars({
              title: 'Evolução semanal',
              description: weeks.map((w) => `Semana de ${short(w.start)}: ${w.total} exercícios, ${w.ok} certos`).join('; '),
              labels: weeks.map((w) => short(w.start)),
              a: weeks.map((w) => w.ok),
              b: weeks.map((w) => w.total - w.ok),
              aLabel: 'Certos',
              bLabel: 'Errados',
              table: { headers: ['Semana de', 'Exercícios', 'Certos', 'Minutos', 'Dias'], rows: weeks.map((w) => [short(w.start), w.total, w.ok, Math.round(w.seconds / 60), w.days]) },
            }),
            lineChart({
              title: `${t('home.accuracy')} por dia (%)`,
              description: days.map((d) => `${short(d.date)}: ${d.total ? Math.round((d.ok / d.total) * 100) + '%' : '—'}`).join('; '),
              labels: days.map((d) => d.date.slice(8)),
              values: days.map((d) => (d.total ? Math.round((d.ok / d.total) * 100) : null)),
              max: 100,
              unit: '%',
              table: { headers: ['Dia', '% de acertos'], rows: days.map((d) => [short(d.date), d.total ? `${Math.round((d.ok / d.total) * 100)}%` : '—']) },
            }),
            themes.length
              ? percentBars({
                  title: t('progress.byTheme'),
                  description: themes.map((x) => `${x.label}: ${x.value}% em ${x.attempts}`).join('; '),
                  items: themes,
                  table: { headers: ['Tema', '% de acertos', 'Puzzles'], rows: themes.map((x) => [x.label, `${x.value}%`, x.attempts]) },
                })
              : null,
            openings.length
              ? percentBars({
                  title: 'Acertos por abertura',
                  description: openings.map((x) => `${x.label}: ${x.value}% em ${x.attempts} lances`).join('; '),
                  items: openings,
                  table: { headers: ['Abertura', '% de acertos', 'Lances'], rows: openings.map((x) => [x.label, `${x.value}%`, x.attempts]) },
                })
              : null,
          )
        : null,
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'data-h' },
        h('h2', { id: 'data-h' }, t('settings.data')),
        h('p', { class: 'muted small' }, `Seu progresso fica só neste aparelho. Exporte um arquivo JSON (formato versão ${CURRENT_VERSION}) para guardar ou levar para outro aparelho.`),
        h(
          'div',
          { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: exportFile }, icon('download', 18), t('progress.export')),
          h('label', { class: 'btn btn-ghost', for: 'import-file' }, icon('upload', 18), t('progress.import')),
          h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'sr-only', onchange: (e: Event) => importFile(e, status) }),
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn-quiet',
              onclick: async () => {
                const ok = await confirmAction({ title: t('progress.resetTitle'), message: t('progress.resetConfirm'), confirm: t('progress.resetDo'), danger: true });
                if (!ok) return;
                store.reset();
                render();
                toast(t('progress.resetDone'), { action: { label: t('common.undo'), run: restore } });
              },
            },
            icon('trash', 18),
            t('progress.reset'),
          ),
        ),
        restoreButton(),
        status,
      ),
    ]);
  };

  function restore(): void {
    try {
      if (store.restoreBackup()) {
        render();
        toast(t('progress.restored'));
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : t('progress.importError'));
    }
  }

  function restoreButton(): HTMLElement | null {
    const info = store.backupInfo();
    if (!info) return null;
    const date = new Date(info.savedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    return h('p', {}, h('button', { type: 'button', class: 'btn btn-quiet', onclick: restore }, icon('retry', 18), t('progress.restore', { date })));
  }

  function exportFile(): void {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `sofia-progresso-${toDateStr()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importFile(e: Event, status: HTMLElement): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    // Permite escolher o mesmo arquivo de novo depois.
    input.value = '';
    if (!file) return;
    status.textContent = '';
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('arquivo grande demais');
      const text = await file.text();
      const { state: next, dropped } = Store.inspectImport(text);
      const ok = await confirmAction({
        title: t('progress.importTitle'),
        message: h(
          'div',
          {},
          h('p', {}, t('progress.importSummary', { puzzles: Object.keys(next.puzzles).length, cards: Object.keys(next.openingCards).length, days: Object.keys(next.activity).length })),
          dropped ? h('p', { class: 'small' }, t('progress.importDropped', { n: dropped })) : null,
          h('p', {}, t('progress.importWarn')),
        ),
        confirm: t('progress.importConfirm'),
      });
      if (!ok) return;
      store.importJson(text);
      render();
      toast(t('progress.imported'), { action: { label: t('common.undo'), run: restore } });
    } catch (err) {
      status.textContent = err instanceof Error && err.message ? `${t('progress.importError')} (${err.message})` : t('progress.importError');
    }
  }

  render();
};
