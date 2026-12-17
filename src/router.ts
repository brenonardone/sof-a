import { t } from './i18n';
import { h } from './ui/dom';
import { skeleton } from './ui/skeleton';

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

let renderId = 0;
type ErrorScreen = (root: HTMLElement, err: unknown) => void;
let showError: ErrorScreen = (root) => {
  root.replaceChildren(document.createTextNode(t('error.title')));
};
/** Define a tela amigável mostrada quando uma tela falha ao carregar ou ao montar. */
export function setErrorScreen(fn: ErrorScreen): void {
  showError = fn;
}

function safeDecode(p: string | undefined): string {
  try {
    return decodeURIComponent(p ?? '');
  } catch {
    return p ?? '';
  }
}

export async function render(): Promise<void> {
  const id = ++renderId;
  const main = document.getElementById('main');
  if (!main) return;
  const path = location.hash.replace(/^#/, '').split('?')[0] || '/';
  const match = routes.find((r) => r.pattern.test(path));
  if (!match) {
    if (typeof cleanup === 'function') cleanup();
    cleanup = undefined;
    main.replaceChildren(notFound(path));
    document.title = `${t('notFound.title')} — ${t('app.name')}`;
    main.querySelector('h1')?.focus();
    return;
  }
  const params = (match.pattern.exec(path) ?? []).slice(1).map(safeDecode);
  try {
    if (typeof cleanup === 'function') cleanup();
  } catch (err) {
    console.error(err);
  }
  cleanup = undefined;
  let view: View;
  // Se o código da tela demorar (rede lenta), mostra um esqueleto em vez de tela parada.
  const slow = window.setTimeout(() => {
    if (id === renderId) main.replaceChildren(skeleton({ board: match.nav !== 'home' && match.nav !== 'settings' && match.nav !== 'progress' }));
  }, 150);
  try {
    view = await match.view();
  } catch (err) {
    // Ex.: offline sem cache ou arquivo de uma versão antiga do app que já não existe.
    window.clearTimeout(slow);
    if (id !== renderId) return;
    console.error(err);
    showError(main, err);
    return;
  }
  window.clearTimeout(slow);
  // Se a pessoa já trocou de tela enquanto esta carregava, não desenha a antiga.
  if (id !== renderId) return;
  main.replaceChildren();
  try {
    cleanup = view(main, params);
  } catch (err) {
    console.error(err);
    showError(main, err);
  }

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

function notFound(path: string): HTMLElement {
  return h(
    'section',
    { class: 'error-screen' },
    h('h1', { tabindex: '-1' }, t('notFound.title')),
    h('p', {}, t('notFound.text', { path })),
    h('p', {}, h('a', { class: 'btn', href: '#/' }, t('error.home'))),
  );
}
