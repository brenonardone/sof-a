import { Store } from './core/storage';

export const store = new Store();

export function reducedMotion(): boolean {
  return store.state.settings.reduceMotion || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Aplica tema, contraste, tabuleiro, fonte e animações como atributos no <html> (usados pelo CSS). */
export function applySettings(): void {
  const s = store.state.settings;
  const root = document.documentElement;
  const dark = s.theme === 'dark' || (s.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.contrast = s.contrast ? 'high' : 'normal';
  root.dataset.board = s.board;
  root.dataset.cvd = s.cvd ? 'on' : 'off';
  root.dataset.pieces = s.pieces;
  root.dataset.font = s.fontSize;
  root.dataset.motion = s.reduceMotion ? 'reduced' : 'normal';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111111' : '#fafaf9');
}
