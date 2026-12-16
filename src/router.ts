import { t } from './i18n';

export type Cleanup = () => void;
export type View = (root: HTMLElement, params: string[]) => Cleanup | void;

interface Route {
  pattern: RegExp;
  view: () => Promise<View>;
  nav: string;
}

const routes: Route[] = [];
let cleanup: Cleanup | void;

export function route(pattern: RegExp, nav: string, view: () => Promise<View>): void {
  routes.push({ pattern, view, nav });
}

export function go(hash: string): void {
  if (location.hash === hash) void render();
  else location.hash = hash;
}

export async function render(): Promise<void> {
  const main = document.getElementById('main')!;
  const path = location.hash.replace(/^#/, '').split('?')[0] || '/';
  const match = routes.find((r) => r.pattern.test(path)) ?? routes[0];
  const params = (match.pattern.exec(path) ?? []).slice(1).map((p) => decodeURIComponent(p ?? ''));
  if (typeof cleanup === 'function') cleanup();
  const view = await match.view();
  main.replaceChildren();
  cleanup = view(main, params);

  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => {
    if (a.dataset.nav === match.nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  // Título da página e foco no título da tela, para leitores de tela perceberem a troca.
  const h1 = main.querySelector('h1');
  document.title = h1 ? `${h1.textContent} — ${t('app.name')}` : t('app.name');
  if (h1 && document.activeElement !== document.body) {
    h1.setAttribute('tabindex', '-1');
    h1.focus();
  }
  window.scrollTo(0, 0);
}

export function startRouter(): void {
  window.addEventListener('hashchange', () => void render());
  void render();
}
