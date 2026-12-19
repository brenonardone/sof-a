import { append, h } from './dom';
import { icon } from './icons';
import { Board } from './board';
import { announce } from './announce';
import { bindKeys } from './shortcuts';
import { sanToPt } from '../core/moves';
import type { LineStep } from '../core/openings';

export interface ReplayOptions {
  steps: LineStep[];
  orientation: 'white' | 'black';
  label: string;
  /** Texto mostrado antes do primeiro lance. */
  intro: string;
  /** Lance inicial (0 = posição inicial). */
  start?: number;
  /** Chamado ao chegar ao último lance. */
  onEnd?: () => void;
}

export interface Replay {
  el: HTMLElement;
  go: (n: number) => void;
  destroy: () => void;
}

/** Tabuleiro com avançar/voltar, reprodução automática, comentários, setas e lista de lances. */
export function replay(o: ReplayOptions): Replay {
  const { steps } = o;
  let i = 0;
  const board = new Board({ fen: steps[0]?.fenBefore ?? 'start', orientation: o.orientation, textInput: false, label: o.label });
  const comment = h('div', { class: 'comment', 'aria-live': 'polite' });
  const moveList = h('ol', { class: 'move-list move-list-scroll', 'aria-label': 'Lances' });
  const controls = h('div', { class: 'btn-row board-nav' });
  let timer: number | undefined;
  let ended = false;

  function go(n: number, animate = false): void {
    const prev = i;
    i = Math.max(0, Math.min(steps.length, n));
    const st = steps[i - 1];
    if (animate && i === prev + 1 && st) board.apply(st.uci, st.ply % 2 ? 'black' : 'white');
    else board.setPosition(st ? st.fenAfter : steps[0].fenBefore, st ? ([st.uci.slice(0, 2), st.uci.slice(2, 4)] as never) : undefined);
    board.showShapes((st?.shapes ?? []).map((s) => ({ from: s.orig, to: s.dest, brush: s.brush })));
    comment.replaceChildren();
    if (st) {
      append(comment, [h('strong', {}, `${Math.floor(st.ply / 2) + 1}.${st.ply % 2 ? '..' : ''} ${sanToPt(st.san)} `), st.comment ?? '']);
      announce(`${sanToPt(st.san)}. ${st.comment ?? ''}`);
    } else comment.textContent = o.intro;
    moveList.replaceChildren(
      ...steps.map((s, k) =>
        h(
          'li',
          { 'aria-current': k === i - 1 ? 'step' : null, class: s.comment ? 'has-comment' : null },
          h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), go(k + 1)) }, `${s.ply % 2 ? '' : `${Math.floor(s.ply / 2) + 1}.`}${sanToPt(s.san)}`),
        ),
      ),
    );
    keepVisible(moveList.querySelector<HTMLElement>('[aria-current="step"]'));
    paintControls();
    if (i === steps.length && !ended) {
      ended = true;
      o.onEnd?.();
    }
  }

  /** Rola só a lista de lances (nunca a página) para o lance atual ficar à vista. */
  function keepVisible(cur: HTMLElement | null): void {
    if (!cur || moveList.scrollHeight <= moveList.clientHeight) return;
    const top = cur.offsetTop;
    const bottom = top + cur.offsetHeight;
    if (top < moveList.scrollTop) moveList.scrollTop = top - 4;
    else if (bottom > moveList.scrollTop + moveList.clientHeight) moveList.scrollTop = bottom - moveList.clientHeight + 4;
  }

  function paintControls(): void {
    const focused = [...controls.children].indexOf(document.activeElement as Element);
    controls.replaceChildren(
      h('button', { type: 'button', class: 'btn btn-ghost', disabled: i === 0, onclick: () => go(0), 'aria-label': 'Início' }, icon('first', 20)),
      h('button', { type: 'button', class: 'btn btn-ghost', disabled: i === 0, onclick: () => go(i - 1), 'aria-label': 'Lance anterior' }, icon('prev', 20)),
      h('button', { type: 'button', class: 'btn', disabled: i >= steps.length, onclick: () => go(i + 1, true), 'aria-label': 'Próximo lance' }, icon('next', 20)),
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => toggleAuto(), 'aria-pressed': String(!!timer) }, icon(timer ? 'close' : 'play', 18), timer ? 'Parar' : 'Reproduzir'),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => board.flip(), 'aria-label': 'Virar tabuleiro (F)' }, icon('flip', 20)),
    );
    // Os botões são recriados a cada lance: devolve o foco ao mesmo botão (sem rolar a página).
    if (focused >= 0) {
      const btns = [...controls.children] as HTMLButtonElement[];
      // No fim (ou no começo) o botão usado fica desabilitado: o foco vai para o vizinho habilitado.
      const target = btns[focused]?.disabled ? [-1, 1, -2, 2].map((d) => btns[focused + d]).find((b) => b && !b.disabled) : btns[focused];
      target?.focus({ preventScroll: true });
    }
  }

  function toggleAuto(): void {
    if (timer) {
      clearInterval(timer);
      timer = undefined;
    } else {
      if (i >= steps.length) go(0);
      timer = window.setInterval(() => {
        if (i >= steps.length) return toggleAuto();
        go(i + 1, true);
      }, 1400);
    }
    paintControls();
  }

  const unbind = bindKeys({ arrowright: () => go(i + 1, true), arrowleft: () => go(i - 1), home: () => go(0), end: () => go(steps.length), f: () => board.flip() });

  const el = h(
    'div',
    { class: 'trainer' },
    h('div', { class: 'board-col' }, board.el, controls),
    h('div', { class: 'panel' }, h('div', { class: 'panel-card' }, comment, h('h2', { class: 'h3' }, 'Lances'), moveList, h('p', { class: 'muted small' }, 'Lances com comentário estão destacados. Use ← e → para navegar.'))),
  );
  go(o.start ?? 0);
  return {
    el,
    go,
    destroy: () => {
      if (timer) clearInterval(timer);
      unbind();
      board.destroy();
    },
  };
}
