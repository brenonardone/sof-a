import { Store } from './core/storage';

export const store = new Store();

/** Aplica tema, contraste e cores do tabuleiro como atributos no <html> (usados pelo CSS). */
export function applySettings(): void {
  const s = store.state.settings;
  const root = document.documentElement;
  const dark = s.theme === 'dark' || (s.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.contrast = s.contrast ? 'high' : 'normal';
  root.dataset.board = s.board;
  root.dataset.pieces = s.pieces;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121821' : '#1f3a5f');
}
