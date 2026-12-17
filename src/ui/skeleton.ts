import { h } from './dom';
import { t } from '../i18n';

/** Esqueleto de carregamento: um título, linhas de texto e, se pedido, um tabuleiro. */
export function skeleton(opts: { board?: boolean; lines?: number } = {}): HTMLElement {
  const lines = opts.lines ?? 3;
  return h(
    'div',
    { class: 'skeleton', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'sr-only' }, t('common.loading')),
    h('div', { class: 'skeleton-block', style: 'height:2rem;width:min(60%,320px)', 'aria-hidden': 'true' }),
    opts.board ? h('div', { class: 'skeleton-block skeleton-board', 'aria-hidden': 'true' }) : null,
    ...Array.from({ length: lines }, (_, i) => h('div', { class: 'skeleton-block', style: `width:${[92, 78, 64, 85][i % 4]}%`, 'aria-hidden': 'true' })),
  );
}
