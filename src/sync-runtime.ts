/**
 * Liga o motor de sincronização ao app: alterações do progresso, abertura, volta ao app,
 * internet de volta e saída. Carregado só quando há sincronização configurada (ou nos Ajustes).
 */
import { store } from './state';
import { Sync, type SyncStatus } from './core/sync';
import { render } from './router';

let instance: Sync | undefined;
let wired = false;

function localStore(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** O motor (um só por página). */
export function getSync(): Sync {
  if (instance) return instance;
  const kv = localStore() ?? { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  instance = new Sync({
    fetch: (...args) => fetch(...args),
    kv,
    host: {
      get: () => store.state,
      replace: (next) => store.replace(next),
      exportObject: () => store.exportObject(),
    },
  });
  wire(instance);
  return instance;
}

function wire(sync: Sync): void {
  if (wired) return;
  wired = true;
  store.subscribe(() => sync.noteLocalChange());
  // Versão vinda de outro aparelho: redesenha a tela com os dados novos.
  sync.onRemoteApplied(() => void render());
  sync.onStatus((s) => window.dispatchEvent(new CustomEvent<SyncStatus>('sofia-sync', { detail: s })));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void sync.syncNow();
    // Saindo do app: envia já o que estiver pendente (sem esperar os 4 s).
    else if (sync.meta.pending) void sync.syncNow({ keepalive: true });
  });
  window.addEventListener('pagehide', () => {
    if (sync.meta.pending) void sync.syncNow({ keepalive: true });
  });
  window.addEventListener('online', () => void sync.syncNow());
}

/** Na abertura do app: se houver sincronização configurada, busca a versão do GitHub. */
export function startSync(): void {
  const sync = getSync();
  if (sync.config) void sync.syncNow();
}
