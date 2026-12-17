import { registerSW } from 'virtual:pwa-register';
import { t } from './i18n';
import { toast } from './ui/toast';
import { announce } from './ui/announce';

/** Chave que guarda a versão em uso, para avisar "Atualizado para a versão X" depois de atualizar. */
const VERSION_KEY = 'sofia:versao';

/** Registra o service worker, avisa quando o app está pronto offline e quando há versão nova. */
export function setupPwa(): void {
  const status = () => document.getElementById('pwa-status');
  const updateSW = registerSW({
    onOfflineReady() {
      const el = status();
      if (el) el.textContent = t('footer.offline');
    },
    onNeedRefresh() {
      // Não interrompe: o aviso fica até a pessoa escolher, e o treino em andamento continua.
      toast(t('pwa.updateReady'), { ms: 0, id: 'pwa-update', action: { label: t('footer.reload'), run: () => void updateSW(true) } });
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      // Confere se há versão nova a cada hora (apps instalados ficam abertos por muito tempo).
      window.setInterval(() => {
        if (navigator.onLine) void reg.update().catch(() => undefined);
      }, 60 * 60 * 1000);
    },
  });

  try {
    const previous = localStorage.getItem(VERSION_KEY);
    if (previous && previous !== __APP_VERSION__) toast(t('pwa.updated', { version: __APP_VERSION__ }), { id: 'pwa-updated' });
    localStorage.setItem(VERSION_KEY, __APP_VERSION__);
  } catch {
    // Armazenamento indisponível: só não mostra o aviso.
  }

  const net = () => {
    document.documentElement.dataset.offline = navigator.onLine ? 'no' : 'yes';
    const el = status();
    if (el && !navigator.onLine) el.textContent = t('pwa.offlineNow');
  };
  window.addEventListener('online', () => {
    net();
    announce(t('pwa.online'));
  });
  window.addEventListener('offline', () => {
    net();
    announce(t('pwa.offlineNow'));
  });
  net();
}
