import { registerSW } from 'virtual:pwa-register';
import { t } from './i18n';
import { h } from './ui/dom';
import { announce } from './ui/announce';

/** Registra o service worker e avisa quando o app está pronto offline ou há versão nova. */
export function setupPwa(): void {
  const updateSW = registerSW({
    onOfflineReady() {
      const el = document.getElementById('pwa-status');
      if (el) el.textContent = t('footer.offline');
    },
    onNeedRefresh() {
      const toast = h(
        'div',
        { class: 'toast', role: 'status' },
        h('span', {}, t('footer.update')),
        h('button', { type: 'button', class: 'btn', onclick: () => void updateSW(true) }, t('footer.reload')),
        h('button', { type: 'button', class: 'btn', 'aria-label': t('common.close'), onclick: () => toast.remove() }, '×'),
      );
      document.body.append(toast);
      announce(t('footer.update'));
    },
  });
}
