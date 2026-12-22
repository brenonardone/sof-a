import { h } from './dom';
import { sanToPt } from '../core/moves';

/**
 * Item da lista de lances em notação de livro: duas colunas (brancas | pretas), com o número do lance
 * à esquerda das brancas. O número das pretas fica só para leitores de tela ("1... e5").
 */
export function moveItem(ply: number, san: string, opts: { current?: boolean; onClick?: () => void; commented?: boolean } = {}): HTMLLIElement {
  const black = ply % 2 === 1;
  const n = Math.floor(ply / 2) + 1;
  const num = black ? h('span', { class: 'sr-only' }, `${n}... `) : h('span', { class: 'mv-n' }, `${n}.`);
  const body = [num, h('span', { class: 'mv-san' }, sanToPt(san))];
  const cls = [black ? 'ply-b' : 'ply-w', opts.commented ? 'has-comment' : ''].filter(Boolean).join(' ');
  return h(
    'li',
    { class: cls, 'aria-current': opts.current ? 'step' : null },
    opts.onClick ? h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), opts.onClick!()) }, ...body) : h('span', { class: 'mv' }, ...body),
  );
}
