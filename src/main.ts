import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.cburnett.css';
import './styles/main.css';
import { t } from './i18n';
import { applySettings, store } from './state';
import { h } from './ui/dom';
import { icon, type IconName } from './ui/icons';
import { go, route, setErrorScreen, startRouter } from './router';
import { errorScreen } from './ui/error-screen';
import { toast } from './ui/toast';
import { setupPwa } from './pwa';
import { installGlobalKeys, openShortcuts } from './ui/shortcuts';

/** [href, chave, rótulo, ícone, só no topo (desktop)?] */
const NAV: [string, string, string, IconName, boolean?][] = [
  ['#/', 'home', t('nav.home'), 'home'],
  ['#/aberturas', 'openings', t('nav.openings'), 'openings'],
  ['#/taticas', 'tactics', t('nav.tactics'), 'tactics'],
  ['#/mestres', 'masters', t('nav.masters'), 'masters'],
  ['#/partidas', 'games', t('nav.games'), 'games', true],
  ['#/progresso', 'progress', t('nav.progress'), 'progress'],
];

async function globalSearch(): Promise<void> {
  (await import('./ui/search')).openSearch();
}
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
        h('a', { class: 'brand', href: '#/' }, brandMark(), t('app.name')),
        h(
          'nav',
          { class: 'top-nav', 'aria-label': t('nav.label') },
          h('ul', {}, ...NAV.map(([href, key, label, , wide]) => h('li', { class: wide ? 'nav-wide' : null }, h('a', { href, 'data-nav': key }, label)))),
        ),
        h(
          'div',
          { class: 'header-tools' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('nav.search'), title: t('nav.search'), onclick: () => void globalSearch() }, icon('search')),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('nav.glossary'), title: t('nav.glossary'), onclick: () => void glossary() }, icon('glossary')),
          h('button', { type: 'button', class: 'icon-btn kbd-only', 'aria-label': t('nav.shortcuts'), title: t('nav.shortcuts'), onclick: openShortcuts }, icon('keyboard')),
          h('a', { class: 'icon-btn', href: '#/ajustes', 'data-nav': 'settings', 'aria-label': t('nav.settings'), title: t('nav.settings') }, icon('settings')),
        ),
      ),
    ),
    h('main', { id: 'main', tabindex: -1 }),
    h('footer', { class: 'site-footer' }, h('p', {}, t('footer.credits')), h('p', { id: 'pwa-status' })),
    h(
      'nav',
      { class: 'bottom-nav', 'aria-label': t('nav.label') },
      h('ul', {}, ...NAV.filter((n) => !n[4]).map(([href, key, label, ic]) => h('li', {}, h('a', { href, 'data-nav': key }, icon(ic, 22), h('span', {}, label))))),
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
  games: () => import('./views/games'),
  endgames: () => import('./views/endgames'),
};

route(/^\/$/, 'home', async () => (await v.home()).homeView);
route(/^\/aberturas$/, 'openings', async () => (await v.openings()).openingsListView);
route(/^\/aberturas\/revisar$/, 'openings', async () => (await v.openings()).openingsReviewView);
route(/^\/aberturas\/importar$/, 'openings', async () => (await v.openings()).importPgnView);
route(/^\/aberturas\/([\w-]+)$/, 'openings', async () => (await v.openings()).learnView);
route(/^\/aberturas\/([\w-]+)\/aprender$/, 'openings', async () => (await v.openings()).learnView);
route(/^\/aberturas\/([\w-]+)\/treinar$/, 'openings', async () => (await v.openings()).trainView);
route(/^\/taticas$/, 'tactics', async () => (await v.tactics()).tacticsListView);
route(/^\/taticas\/diaria$/, 'tactics', async () => (await v.tactics()).dailyView);
route(/^\/taticas\/erros$/, 'tactics', async () => (await v.tactics()).reviewErrorsView);
route(/^\/taticas\/adaptativo$/, 'tactics', async () => (await v.tactics()).adaptiveView);
route(/^\/taticas\/aberturas$/, 'tactics', async () => (await v.tactics()).openingPuzzleListView);
route(/^\/taticas\/abertura\/([\w-]+)$/, 'tactics', async () => (await v.tactics()).openingPuzzlesView);
route(/^\/taticas\/mix\/([\w,]+)$/, 'tactics', async () => (await v.tactics()).mixView);
route(/^\/taticas\/(\w+)\/(\w+)$/, 'tactics', async () => (await v.tactics()).themeView);
route(/^\/progresso$/, 'progress', async () => (await v.progress()).progressView);
route(/^\/trilhas$/, 'home', async () => (await v.trails()).trailsView);
route(/^\/trilhas\/([\w-]+)$/, 'home', async () => (await v.trails()).trailView);
route(/^\/mestres$/, 'masters', async () => (await v.masters()).mastersListView);
route(/^\/mestres\/([\w-]+)$/, 'masters', async () => (await v.masters()).masterView);
route(/^\/mestres\/([\w-]+)\/partida\/([\w-]+)$/, 'masters', async () => (await v.masters()).gameView);
route(/^\/estilo$/, 'masters', async () => (await v.masters()).styleQuizView);
route(/^\/partidas$/, 'games', async () => (await v.games()).gamesListView);
route(/^\/partidas\/([\w-]+)$/, 'games', async () => (await v.games()).gameStudyView);
route(/^\/partidas\/([\w-]+)\/adivinhe$/, 'games', async () => (await v.games()).guessView);
route(/^\/finais$/, 'games', async () => (await v.endgames()).endgamesListView);
route(/^\/finais\/([\w-]+)$/, 'games', async () => (await v.endgames()).endgameView);
route(/^\/ajustes$/, 'settings', async () => (await v.settings()).settingsView);

setErrorScreen(errorScreen);
// Erros não tratados: a tela continua utilizável e a pessoa recebe um aviso, sem perder nada.
let lastErrorAt = 0;
function onUnexpected(err: unknown): void {
  console.error(err);
  const now = Date.now();
  if (now - lastErrorAt < 4000) return;
  lastErrorAt = now;
  toast(t('error.unexpected'), { id: 'unexpected' });
}
window.addEventListener('error', (e) => {
  // Aviso benigno do navegador (o layout se ajusta no quadro seguinte): não é erro do app.
  if (!e.error && /ResizeObserver loop/.test(e.message)) return;
  onUnexpected(e.error ?? e.message);
});
window.addEventListener('unhandledrejection', (e) => onUnexpected(e.reason));
store.onProblem((p) => {
  if (p === 'save-failed') toast(t('store.saveFailed'), { ms: 0, id: 'save-failed' });
  if (p === 'recovered-corrupt') toast(t('store.recovered'), { ms: 0, id: 'recovered' });
});

applySettings();
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
store.subscribe(applySettings);

/** Registra conquistas novas; ao abrir o app, as já alcançadas entram sem aviso. */
async function checkAchievements(notify: boolean): Promise<void> {
  const [{ newlyUnlocked }, { toDateStr }] = await Promise.all([import('./core/achievements'), import('./core/dates')]);
  const today = toDateStr();
  const fresh = newlyUnlocked(store.state, today);
  if (!fresh.length) return;
  store.update((st) => fresh.forEach((a) => (st.achievements[a.id] = today)));
  if (notify) for (const a of fresh) toast(t('achievement.unlocked', { name: a.title }), { id: `ach-${a.id}` });
}
// Carregado depois da primeira tela, para não pesar a abertura do app.
let checking = false;
const check = (notify: boolean) => {
  if (checking) return;
  checking = true;
  void checkAchievements(notify).finally(() => (checking = false));
};
window.setTimeout(() => {
  void checkAchievements(false).then(() => store.subscribe(() => check(true)));
}, 1500);
shell();
installGlobalKeys({ '?': openShortcuts, g: () => void glossary(), '/': () => void globalSearch() });
startRouter();
if (import.meta.env.PROD) setupPwa();
// Sincronização com o GitHub: o módulo só é baixado se estiver configurada neste aparelho.
try {
  if (localStorage.getItem('sofia:sync:config')) void import('./sync-runtime').then((m) => m.startSync());
} catch {
  /* armazenamento indisponível: sem sincronização */
}
export { go };

/** Marca do Sofía: trecho 3×3 de tabuleiro com a casa central em dourado ("controle o centro"). */
function brandMark(): HTMLElement {
  const el = h('span', { class: 'brand-mark', 'aria-hidden': 'true' });
  const sq = (x: number, y: number, fill: string) => `<rect x="${x}" y="${y}" width="6" height="6" fill="${fill}"/>`;
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => sq(5 + c * 6, 5 + r * 6, r === 1 && c === 1 ? '#c9a24b' : (r + c) % 2 ? '#ede6d3' : '#7c8f5a')));
  el.innerHTML = `<svg viewBox="0 0 28 28" width="28" height="28"><rect width="28" height="28" rx="6" fill="#46542c"/>${cells.join('')}</svg>`;
  return el;
}
