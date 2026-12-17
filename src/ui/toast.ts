import { t } from '../i18n';
import { h } from './dom';
import { announce } from './announce';

/** Aviso flutuante discreto. Some sozinho após `ms` (0 = só fecha no botão). */
export function toast(text: string, opts: { ms?: number; action?: { label: string; run: () => void }; id?: string } = {}): HTMLElement {
  if (opts.id) document.querySelector(`.toast[data-id="${opts.id}"]`)?.remove();
  const el = h(
    'div',
    { class: 'toast', role: 'status', 'data-id': opts.id ?? null },
    h('span', {}, text),
    opts.action ? h('button', { type: 'button', class: 'btn', onclick: () => (el.remove(), opts.action!.run()) }, opts.action.label) : null,
    h('button', { type: 'button', class: 'btn btn-quiet', 'aria-label': t('common.close'), onclick: () => el.remove() }, '×'),
  );
  document.body.append(el);
  announce(text);
  const ms = opts.ms ?? 6000;
  if (ms > 0) window.setTimeout(() => el.remove(), ms);
  return el;
}
