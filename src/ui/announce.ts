import { store } from '../state';

let polite: HTMLElement | undefined;
let assertive: HTMLElement | undefined;

function region(kind: 'polite' | 'assertive'): HTMLElement {
  const el = document.createElement('div');
  el.className = 'sr-only';
  el.setAttribute('aria-live', kind);
  el.setAttribute('aria-atomic', 'true');
  if (kind === 'assertive') el.setAttribute('role', 'alert');
  document.body.append(el);
  return el;
}

/**
 * Anuncia um texto para leitores de tela.
 * `kind: 'move'` respeita o ajuste "Anunciar lances"; mensagens de feedback sempre são lidas.
 */
export function announce(text: string, opts: { assertive?: boolean; kind?: 'move' | 'info' } = {}): void {
  if (opts.kind === 'move' && !store.state.settings.announce) return;
  const el = opts.assertive ? (assertive ??= region('assertive')) : (polite ??= region('polite'));
  // Limpar antes garante que a mesma frase seja lida de novo.
  el.textContent = '';
  window.setTimeout(() => (el.textContent = text), 50);
}
