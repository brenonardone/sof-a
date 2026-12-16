import { Chess } from 'chess.js';
import { h } from './dom';
import { icon } from './icons';
import { announce } from './announce';
import { sanToPt, uciToMove } from '../core/moves';
import type { Board } from './board';

/**
 * Botão "Analisar posição": importa o módulo do Stockfish só no clique.
 * Mostra avaliação, melhor lance (seta no tabuleiro) e a linha principal.
 */
export function enginePanel(getFen: () => string, board: () => Board | undefined): { el: HTMLElement; run: () => void } {
  const out = h('div', { class: 'engine-out', 'aria-live': 'polite', hidden: true });
  const btn = h('button', { type: 'button', class: 'btn btn-quiet', 'aria-keyshortcuts': 'A' }, icon('engine', 18), 'Analisar posição');
  let busy = false;

  async function run(): Promise<void> {
    if (busy) return;
    busy = true;
    btn.disabled = true;
    out.hidden = false;
    out.textContent = 'Carregando o Stockfish…';
    const fen = getFen();
    try {
      const eng = await import('../engine/stockfish');
      out.textContent = 'Analisando…';
      const line = await eng.analyse(fen, 16, (l) => {
        if (l.depth % 4 === 0) out.textContent = `Analisando… profundidade ${l.depth}: ${eng.formatEval(l)}`;
      });
      if (!line) {
        out.textContent = new Chess(fen).isGameOver() ? 'Fim de jogo: não há lances para analisar.' : 'Sem resultado.';
        return;
      }
      const probe = new Chess(fen);
      const sans: string[] = [];
      for (const u of line.pv.slice(0, 6)) {
        try {
          sans.push(sanToPt(probe.move(uciToMove(u)).san));
        } catch {
          break;
        }
      }
      const first = line.pv[0];
      if (first && getFen() === fen) board()?.showShapes([{ from: first.slice(0, 2), to: first.slice(2, 4), brush: 'blue' }]);
      out.replaceChildren(
        h('p', {}, h('strong', {}, 'Avaliação: '), eng.formatEval(line), h('span', { class: 'muted' }, ` · profundidade ${line.depth}`)),
        h('p', {}, h('strong', {}, 'Melhor lance: '), sans[0] ?? '—'),
        sans.length > 1 ? h('p', { class: 'muted small' }, `Linha: ${sans.join(' ')}`) : '',
        h('p', { class: 'muted small' }, 'Stockfish 19 (GPL-3.0), rodando no seu aparelho.'),
      );
      announce(`Avaliação ${eng.formatEval(line)}. Melhor lance: ${sans[0] ?? 'nenhum'}.`);
    } catch {
      out.textContent = 'Não foi possível carregar o Stockfish. Ele precisa de internet no primeiro uso.';
    } finally {
      busy = false;
      btn.disabled = false;
    }
  }

  btn.addEventListener('click', () => void run());
  return { el: h('div', { class: 'engine-box' }, btn, out), run: () => void run() };
}
