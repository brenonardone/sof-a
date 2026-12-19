import { t } from '../i18n';
import { h } from './dom';
import { openDialog } from './dialog';

/** Lista única dos atalhos (exibida no diálogo "?" e na documentação). */
export const SHORTCUTS: [string[], string][] = [
  [['←', '→'], 'Lance anterior / próximo (Aprender e partidas)'],
  [['Home'], 'Volta ao início da linha'],
  [['Espaço'], 'Dica (táticas e treino de aberturas)'],
  [['F'], 'Virar o tabuleiro'],
  [['A'], 'Analisar a posição com o motor'],
  [['N'], 'Próximo puzzle / próxima linha'],
  [['/'], 'Buscar no app (aberturas, mestres, partidas, temas, glossário)'],
  [['G'], 'Abrir o glossário'],
  [['?'], 'Mostrar estes atalhos'],
  [['Setas', 'Enter'], 'No tabuleiro: mover o cursor e selecionar a casa'],
  [['Esc'], 'Cancelar a seleção ou fechar diálogos'],
];

export function openShortcuts(): void {
  openDialog(
    t('shortcuts.title'),
    h(
      'table',
      { class: 'data' },
      h('tbody', {}, ...SHORTCUTS.map(([keys, label]) => h('tr', {}, h('th', { scope: 'row' }, ...keys.flatMap((k, i) => [i ? ' ' : '', h('kbd', {}, k)])), h('td', {}, label)))),
    ),
  );
}

type Handler = (e: KeyboardEvent) => void;
const handlers = new Map<string, Handler>();

/** Registra atalhos de uma tela (ex.: 'ArrowRight', ' ', 'f'). Devolve a função para remover. */
export function bindKeys(map: Record<string, Handler>): () => void {
  for (const [k, fn] of Object.entries(map)) handlers.set(k.toLowerCase(), fn);
  return () => {
    for (const k of Object.keys(map)) handlers.delete(k.toLowerCase());
  };
}

function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

export function installGlobalKeys(globals: Record<string, Handler>): void {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || document.querySelector('dialog[open]')) return;
    const key = e.key.toLowerCase();
    // No tabuleiro, as setas/Enter/Espaço movem o cursor: não interceptar.
    const onBoard = (e.target as HTMLElement | null)?.classList?.contains('board-surface');
    if (onBoard && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'enter', ' '].includes(key)) return;
    const fn = handlers.get(key) ?? globals[key];
    if (fn) {
      e.preventDefault();
      fn(e);
    }
  });
}
