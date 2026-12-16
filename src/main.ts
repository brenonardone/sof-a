import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.brown.css';
import 'chessground/assets/chessground.cburnett.css';
import './styles/main.css';
import { t } from './i18n';
import { applySettings, store } from './state';
import { h } from './ui/dom';
import { route, startRouter } from './router';
import { setupPwa } from './pwa';

function shell(): void {
  const navItems: [string, string, string][] = [
    ['#/', 'home', t('nav.home')],
    ['#/aberturas', 'openings', t('nav.openings')],
    ['#/taticas', 'tactics', t('nav.tactics')],
    ['#/progresso', 'progress', t('nav.progress')],
    ['#/ajustes', 'settings', t('nav.settings')],
  ];
  const app = document.getElementById('app')!;
  app.replaceChildren(
    h('a', { class: 'skip-link', href: '#main', onclick: (e: Event) => (e.preventDefault(), document.getElementById('main')?.focus()) }, t('app.skip')),
    h(
      'header',
      { class: 'site-header' },
      h(
        'div',
        { class: 'inner' },
        h('a', { class: 'brand', href: '#/' }, h('span', { 'aria-hidden': 'true' }, '♞'), t('app.name')),
        h(
          'nav',
          { class: 'site-nav', 'aria-label': t('nav.label') },
          h('ul', {}, ...navItems.map(([href, key, label]) => h('li', {}, h('a', { href, 'data-nav': key }, label)))),
        ),
      ),
    ),
    h('main', { id: 'main', tabindex: -1 }),
    h('footer', { class: 'site-footer' }, h('p', {}, t('footer.credits')), h('p', { id: 'pwa-status', class: 'muted' })),
  );
}

route(/^\/$/, 'home', async () => (await import('./views/home')).homeView);
route(/^\/aberturas$/, 'openings', async () => (await import('./views/openings')).openingsListView);
route(/^\/aberturas\/revisar$/, 'openings', async () => (await import('./views/openings')).openingsReviewView);
route(/^\/aberturas\/([\w-]+)\/aprender$/, 'openings', async () => (await import('./views/openings')).learnView);
route(/^\/aberturas\/([\w-]+)\/treinar$/, 'openings', async () => (await import('./views/openings')).trainView);
route(/^\/taticas$/, 'tactics', async () => (await import('./views/tactics')).tacticsListView);
route(/^\/taticas\/diaria$/, 'tactics', async () => (await import('./views/tactics')).dailyView);
route(/^\/taticas\/erros$/, 'tactics', async () => (await import('./views/tactics')).reviewErrorsView);
route(/^\/taticas\/(\w+)\/(\w+)$/, 'tactics', async () => (await import('./views/tactics')).themeView);
route(/^\/progresso$/, 'progress', async () => (await import('./views/progress')).progressView);
route(/^\/ajustes$/, 'settings', async () => (await import('./views/settings')).settingsView);

applySettings();
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
store.subscribe(applySettings);
shell();
startRouter();
if (import.meta.env.PROD) setupPwa();
