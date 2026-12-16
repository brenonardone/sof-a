import { h } from './dom';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, text?: string): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

interface ChartBase {
  title: string;
  description: string;
  /** Tabela alternativa (sempre disponível para leitores de tela e para quem prefere números). */
  table: { headers: string[]; rows: (string | number)[][] };
}

function wrap(base: ChartBase, svg: SVGSVGElement, legend?: HTMLElement): HTMLElement {
  const id = ++uid;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-labelledby', `ct-${id} cd-${id}`);
  svg.prepend(s('title', { id: `ct-${id}` }, base.title), s('desc', { id: `cd-${id}` }, base.description));
  return h(
    'figure',
    { class: 'chart card' },
    h('figcaption', {}, h('h2', {}, base.title)),
    legend ?? null,
    svg,
    h(
      'details',
      {},
      h('summary', {}, 'Ver dados em tabela'),
      h(
        'table',
        { class: 'data' },
        h('thead', {}, h('tr', {}, ...base.table.headers.map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, ...base.table.rows.map((r) => h('tr', {}, ...r.map((c, i) => (i === 0 ? h('th', { scope: 'row' }, String(c)) : h('td', {}, String(c))))))),
      ),
    ),
  );
}

function legendOf(items: [string, string][]): HTMLElement {
  return h('div', { class: 'legend', 'aria-hidden': 'true' }, ...items.map(([cls, label]) => h('span', {}, h('span', { class: `swatch ${cls}`, style: `background: var(--${cls})` }), label)));
}

/** Barras empilhadas verticais (ex.: acertos e erros por dia). */
export function stackedBars(base: ChartBase & { labels: string[]; a: number[]; b: number[]; aLabel: string; bLabel: string }): HTMLElement {
  const W = 640;
  const H = 220;
  const pad = { l: 32, r: 8, t: 10, b: 28 };
  const max = Math.max(1, ...base.a.map((v, i) => v + base.b[i]));
  const n = base.labels.length;
  const bw = (W - pad.l - pad.r) / n;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
  svg.append(s('line', { class: 'axis', x1: pad.l, x2: W - pad.r, y1: y(0), y2: y(0) }));
  svg.append(s('text', { x: pad.l - 6, y: y(max) + 4, 'text-anchor': 'end' }, String(max)));
  svg.append(s('text', { x: pad.l - 6, y: y(0), 'text-anchor': 'end' }, '0'));
  base.labels.forEach((label, i) => {
    const x = pad.l + i * bw + bw * 0.15;
    const w = bw * 0.7;
    const a = base.a[i];
    const b = base.b[i];
    if (a) svg.append(s('rect', { class: 'bar', x, width: w, y: y(a), height: y(0) - y(a) }));
    if (b) svg.append(s('rect', { class: 'bar-2', x, width: w, y: y(a + b), height: y(a) - y(a + b) }));
    if (n <= 16) svg.append(s('text', { x: x + w / 2, y: H - 8, 'text-anchor': 'middle' }, label));
  });
  return wrap(base, svg, legendOf([['chart-1', base.aLabel], ['chart-2', base.bLabel]]));
}

/** Barras horizontais de 0 a 100% (ex.: acertos por tema). */
export function percentBars(base: ChartBase & { items: { label: string; value: number }[] }): HTMLElement {
  const W = 640;
  const row = 30;
  const labelW = 170;
  const H = base.items.length * row + 10;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
  base.items.forEach((it, i) => {
    const y = 5 + i * row;
    const w = ((W - labelW - 50) * it.value) / 100;
    svg.append(s('text', { x: labelW - 8, y: y + row / 2 + 4, 'text-anchor': 'end' }, it.label));
    svg.append(s('rect', { class: 'axis', x: labelW, y: y + 6, width: W - labelW - 50, height: row - 12, fill: 'none' }));
    svg.append(s('rect', { class: 'bar', x: labelW, y: y + 6, width: Math.max(0, w), height: row - 12 }));
    svg.append(s('text', { x: labelW + w + 6, y: y + row / 2 + 4 }, `${it.value}%`));
  });
  return wrap(base, svg);
}

/** Linha simples (ex.: % de acertos por dia). Valores null não são desenhados. */
export function lineChart(base: ChartBase & { labels: string[]; values: (number | null)[]; max: number; unit: string }): HTMLElement {
  const W = 640;
  const H = 200;
  const pad = { l: 40, r: 12, t: 12, b: 28 };
  const n = base.labels.length;
  const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / Math.max(1, n - 1);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / base.max);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
  svg.append(s('line', { class: 'axis', x1: pad.l, x2: W - pad.r, y1: y(0), y2: y(0) }));
  svg.append(s('line', { class: 'axis', x1: pad.l, x2: W - pad.r, y1: y(base.max), y2: y(base.max), 'stroke-dasharray': '4 4' }));
  svg.append(s('text', { x: pad.l - 6, y: y(base.max) + 4, 'text-anchor': 'end' }, `${base.max}${base.unit}`));
  svg.append(s('text', { x: pad.l - 6, y: y(0), 'text-anchor': 'end' }, `0${base.unit}`));
  let d = '';
  base.values.forEach((v, i) => {
    if (v === null) return;
    d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    svg.append(s('circle', { class: 'bar', cx: x(i), cy: y(v), r: 4 }));
  });
  if (d) svg.insertBefore(s('path', { class: 'line', d }), svg.firstChild);
  base.labels.forEach((l, i) => {
    if (i % 2 === 0 || i === n - 1) svg.append(s('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, l));
  });
  return wrap(base, svg);
}

/** Heatmap de dias estudados (colunas = semanas, linhas = dias da semana). */
export function heatmapChart(base: ChartBase & { cols: { date: string; count: number; level: number; future: boolean }[][] }): HTMLElement {
  const cell = 14;
  const gap = 3;
  const left = 28;
  const W = left + base.cols.length * (cell + gap);
  const H = 7 * (cell + gap) + 4;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'heatmap', width: W * 1.6, height: H * 1.6 });
  ['S', '', 'Q', '', 'S', '', 'D'].forEach((d, i) => d && svg.append(s('text', { x: 0, y: i * (cell + gap) + cell - 3, class: 'heat-label' }, d)));
  base.cols.forEach((col, w) =>
    col.forEach((d, i) => {
      if (d.future) return;
      const r = s('rect', { x: left + w * (cell + gap), y: i * (cell + gap), width: cell, height: cell, rx: 3, class: `cell-${d.level}` });
      r.append(s('title', {}, `${d.date.slice(8)}/${d.date.slice(5, 7)}: ${d.count} exercícios`));
      svg.append(r);
    }),
  );
  return wrap(base, svg, legendOf([['chart-empty', 'Nenhum'], ['accent', 'Estudou']]));
}
