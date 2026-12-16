import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import './styles/main.css';
import { t } from './i18n';
import { applySettings, store } from './state';
import { h } from './ui/dom';
import { icon, type IconName } from './ui/icons';
import { go, route, startRouter } from './router';
import { setupPwa } from './pwa';
import { installGlobalKeys, openShortcuts } from './ui/shortcuts';

const NAV: [string, string, string, IconName][] = [
  ['#/', 'home', t('nav.home'), 'home'],
  ['#/aberturas', 'openings', t('nav.openings'), 'openings'],
  ['#/taticas', 'tactics', t('nav.tactics'), 'tactics'],
  ['#/mestres', 'masters', t('nav.masters'), 'masters'],
  ['#/progresso', 'progress', t('nav.progress'), 'progress'],
];

async function glossary(): Promise<void> {
  (await import('./ui/glossary')).openGlossary();
}

function shell(): void {
  const app = document.getElementById('app')!;
  app.replaceChildren(
    h('a', { class: 'skip-link', href: '#main', onclick: (e: Event) => (e.preventDefault(), document.getElementById('main')?.focus()) }, t('app.skip')),
    h(
      'header',
      { class: 'site-header' },
      h(
        'div',
        { class: 'inner' },
        h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, '♞'), t('app.name')),
        h(
          'nav',
          { class: 'top-nav', 'aria-label': t('nav.label') },
          h('ul', {}, ...NAV.map(([href, key, label]) => h('li', {}, h('a', { href, 'data-nav': key }, label)))),
        ),
        h(
          'div',
          { class: 'header-tools' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('nav.glossary'), title: t('nav.glossary'), onclick: () => void glossary() }, icon('glossary')),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('nav.shortcuts'), title: t('nav.shortcuts'), onclick: openShortcuts }, icon('keyboard')),
          h('a', { class: 'icon-btn', href: '#/ajustes', 'data-nav': 'settings', 'aria-label': t('nav.settings'), title: t('nav.settings') }, icon('settings')),
        ),
      ),
    ),
    h('main', { id: 'main', tabindex: -1 }),
    h('footer', { class: 'site-footer' }, h('p', {}, t('footer.credits')), h('p', { id: 'pwa-status' })),
    h(
      'nav',
      { class: 'bottom-nav', 'aria-label': t('nav.label') },
      h('ul', {}, ...NAV.map(([href, key, label, ic]) => h('li', {}, h('a', { href, 'data-nav': key }, icon(ic, 22), h('span', {}, label))))),
    ),
  );
}

const v = {
  home: () => import('./views/home'),
  openings: () => import('./views/openings'),
  tactics: () => import('./views/tactics'),
  progress: () => import('./views/progress'),
  settings: () => import('./views/settings'),
  trails: () => import('./views/trails'),
  masters: () => import('./views/masters'),
};

route(/^\/$/, 'home', async () => (await v.home()).homeView);
route(/^\/aberturas$/, 'openings', async () => (await v.openings()).openingsListView);
route(/^\/aberturas\/revisar$/, 'openings', async () => (await v.openings()).openingsReviewView);
route(/^\/aberturas\/importar$/, 'openings', async () => (await v.openings()).importPgnView);
route(/^\/aberturas\/([\w-]+)\/aprender$/, 'openings', async () => (await v.openings()).learnView);
route(/^\/aberturas\/([\w-]+)\/treinar$/, 'openings', async () => (await v.openings()).trainView);
route(/^\/taticas$/, 'tactics', async () => (await v.tactics()).tacticsListView);
route(/^\/taticas\/diaria$/, 'tactics', async () => (await v.tactics()).dailyView);
route(/^\/taticas\/erros$/, 'tactics', async () => (await v.tactics()).reviewErrorsView);
route(/^\/taticas\/adaptativo$/, 'tactics', async () => (await v.tactics()).adaptiveView);
route(/^\/taticas\/mix\/([\w,]+)$/, 'tactics', async () => (await v.tactics()).mixView);
route(/^\/taticas\/(\w+)\/(\w+)$/, 'tactics', async () => (await v.tactics()).themeView);
route(/^\/progresso$/, 'progress', async () => (await v.progress()).progressView);
route(/^\/trilhas$/, 'home', async () => (await v.trails()).trailsView);
route(/^\/trilhas\/([\w-]+)$/, 'home', async () => (await v.trails()).trailView);
route(/^\/mestres$/, 'masters', async () => (await v.masters()).mastersListView);
route(/^\/mestres\/([\w-]+)$/, 'masters', async () => (await v.masters()).masterView);
route(/^\/mestres\/([\w-]+)\/partida\/([\w-]+)$/, 'masters', async () => (await v.masters()).gameView);
route(/^\/estilo$/, 'masters', async () => (await v.masters()).styleQuizView);
route(/^\/ajustes$/, 'settings', async () => (await v.settings()).settingsView);

applySettings();
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
store.subscribe(applySettings);
shell();
installGlobalKeys({ '?': openShortcuts, g: () => void glossary() });
startRouter();
if (import.meta.env.PROD) setupPwa();
export { go };
