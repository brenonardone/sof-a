import { store } from '../state';
import { toDateStr } from '../core/dates';
import { emptyDay } from '../core/stats';

/** Conta o tempo de estudo enquanto uma tela de treino está aberta e visível. */
export function startStudyTimer(): () => void {
  let last = Date.now();
  const tick = () => {
    const now = Date.now();
    const elapsed = Math.min(60, Math.round((now - last) / 1000));
    last = now;
    if (document.visibilityState !== 'visible' || elapsed <= 0) return;
    store.update((s) => {
      const d = (s.activity[toDateStr()] ??= emptyDay());
      d.seconds = (d.seconds ?? 0) + elapsed;
    });
  };
  const id = window.setInterval(tick, 15_000);
  const onVis = () => (document.visibilityState === 'visible' ? (last = Date.now()) : tick());
  document.addEventListener('visibilitychange', onVis);
  return () => {
    tick();
    clearInterval(id);
    document.removeEventListener('visibilitychange', onVis);
  };
}
