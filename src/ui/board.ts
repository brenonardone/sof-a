import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import type { DrawShape } from 'chessground/draw';
import { Chess, type Move, type Square } from 'chess.js';
import { ambiguousMoves, describeSquare, legalDests, parseMoveText, sanToPt, speakMove, uciToMove } from '../core/moves';
import { t } from '../i18n';
import { moveSound } from './sound';
import { reducedMotion, store } from '../state';
import { announce } from './announce';
import { h } from './dom';

export type Color = 'white' | 'black';

export interface BoardOptions {
  fen: string;
  orientation: Color;
  /** Lado que o usuário pode mover. Sem valor: tabuleiro só de visualização. */
  movable?: Color;
  /** Chamado quando o usuário faz um lance legal. O dono decide se aceita (apply) ou recusa (reset). */
  onMove?: (move: Move) => void;
  /** Mostrar o campo de texto para digitar lances. */
  textInput?: boolean;
  label?: string;
}

const FILES = 'abcdefgh';
let uid = 0;

/**
 * Tabuleiro acessível: chessground para o visual, mais
 *  - clique/toque para mover (origem → destino) e arrastar;
 *  - cursor de teclado (setas, Enter/Espaço, Esc);
 *  - campo de texto para digitar lances;
 *  - anúncio dos lances por aria-live.
 */
export class Board {
  readonly el: HTMLElement;
  chess: Chess;
  private cg: Api;
  private surface: HTMLElement;
  private cursor: Square = 'e2';
  private focused = false;
  private promoBox: HTMLElement;
  private input?: HTMLInputElement;
  private inputError?: HTMLElement;
  private resizeObserver?: ResizeObserver;
  private lastMove?: [Square, Square];
  private movable?: Color;

  constructor(private opts: BoardOptions) {
    const id = ++uid;
    this.chess = new Chess(opts.fen);
    this.movable = opts.movable;
    this.cursor = opts.orientation === 'white' ? 'e2' : 'e7';

    const helpId = `board-help-${id}`;
    this.surface = h('div', {
      class: 'board-surface',
      tabindex: 0,
      role: 'application',
      'aria-roledescription': t('board.label'),
      'aria-label': opts.label ?? t('board.label'),
      'aria-describedby': helpId,
    });
    const cgEl = h('div', { class: 'cg-host' });
    this.surface.append(cgEl);
    this.promoBox = h('div', { class: 'promo', role: 'group', 'aria-label': t('board.promote'), hidden: true });

    const form = opts.textInput === false ? null : this.buildForm(id);
    this.el = h(
      'div',
      { class: 'board' },
      this.surface,
      h('p', { id: helpId, class: 'board-help' }, t('board.help')),
      this.promoBox,
      form,
    );

    this.cg = Chessground(cgEl, {
      fen: opts.fen,
      orientation: opts.orientation,
      coordinates: store.state.settings.coords,
      animation: { enabled: !reducedMotion(), duration: 180 },
      highlight: { lastMove: true, check: true },
      movable: { free: false, showDests: true, events: { after: (o, d) => this.onUserMove(o as Square, d as Square) } },
      premovable: { enabled: false },
      draggable: { enabled: true, showGhost: true },
      selectable: { enabled: true },
      drawable: { enabled: true, visible: true },
    });
    this.sync();

    this.surface.addEventListener('keydown', (e) => this.onKey(e));
    this.surface.addEventListener('focus', () => {
      this.focused = true;
      this.drawCursor();
      announce(describeSquare(this.chess, this.cursor));
    });
    this.surface.addEventListener('blur', () => {
      this.focused = false;
      this.drawCursor();
    });
    if (typeof ResizeObserver !== 'undefined') {
      let frame = 0;
      this.resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => this.cg.redrawAll());
      });
      this.resizeObserver.observe(cgEl);
    }
  }

  private buildForm(id: number): HTMLFormElement {
    const inputId = `move-input-${id}`;
    const hintId = `move-hint-${id}`;
    this.input = h('input', {
      id: inputId,
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      'aria-describedby': `${hintId} ${hintId}-err`,
      enterkeyhint: 'send',
    });
    return h(
      'form',
      {
        class: 'move-form',
        onsubmit: (e: Event) => {
          e.preventDefault();
          this.submitText();
        },
      },
      h('label', { for: inputId }, t('board.inputLabel')),
      h('div', { class: 'move-form-row' }, this.input, h('button', { type: 'submit', class: 'btn' }, t('board.play'))),
      (this.inputError = h('p', { id: `${hintId}-err`, class: 'field-error', hidden: true })),
      h('small', { id: hintId }, t('board.inputHint')),
    );
  }

  private submitText(): void {
    if (!this.input) return;
    const text = this.input.value;
    if (!text.trim()) return;
    if (!this.canMove()) {
      announce(t('board.notYourTurn'), { assertive: true });
      return;
    }
    const move = parseMoveText(text, this.chess);
    if (!move) {
      const options = ambiguousMoves(text, this.chess);
      const msg = options.length
        ? t('board.ambiguous', {
            text: text.trim(),
            options: options.map((m) => sanToPt(m.san)).join(' ou '),
          })
        : t('board.invalid', { text: text.trim() });
      this.showInputError(msg);
      return;
    }
    this.showInputError('');
    this.input.value = '';
    this.opts.onMove?.(move);
  }

  private showInputError(msg: string): void {
    if (!this.input || !this.inputError) return;
    this.inputError.textContent = msg;
    this.inputError.hidden = !msg;
    if (msg) {
      this.input.setAttribute('aria-invalid', 'true');
      announce(msg, { assertive: true });
    } else this.input.removeAttribute('aria-invalid');
  }

  private canMove(): boolean {
    if (!this.movable) return false;
    return (this.chess.turn() === 'w') === (this.movable === 'white');
  }

  /** Recebe o lance feito no tabuleiro (clique, arraste ou teclado). */
  private onUserMove(from: Square, to: Square): void {
    const candidates = this.chess.moves({ verbose: true }).filter((m) => m.from === from && m.to === to);
    if (!candidates.length) return this.sync();
    if (candidates.length > 1 && candidates[0].promotion) {
      this.askPromotion(candidates);
      return;
    }
    this.opts.onMove?.(candidates[0]);
  }

  private askPromotion(options: Move[]): void {
    const order = ['q', 'r', 'b', 'n'];
    this.promoBox.replaceChildren(
      h('span', {}, t('board.promote')),
      ...order.map((p) =>
        h(
          'button',
          {
            type: 'button',
            class: 'btn',
            onclick: () => {
              this.promoBox.hidden = true;
              const m = options.find((o) => o.promotion === p);
              if (m) this.opts.onMove?.(m);
              this.surface.focus();
            },
          },
          t(`piece.${p}`),
        ),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost',
          onclick: () => {
            this.promoBox.hidden = true;
            this.sync();
            this.surface.focus();
          },
        },
        t('board.cancel'),
      ),
    );
    this.promoBox.hidden = false;
    this.promoBox.querySelector('button')?.focus();
  }

  private onKey(e: KeyboardEvent): void {
    const flip = this.cg.state.orientation === 'black' ? -1 : 1;
    const delta: Record<string, [number, number]> = {
      ArrowUp: [0, 1 * flip],
      ArrowDown: [0, -1 * flip],
      ArrowLeft: [-1 * flip, 0],
      ArrowRight: [1 * flip, 0],
    };
    if (delta[e.key]) {
      e.preventDefault();
      const [df, dr] = delta[e.key];
      const f = Math.min(7, Math.max(0, FILES.indexOf(this.cursor[0]) + df));
      const r = Math.min(8, Math.max(1, Number(this.cursor[1]) + dr));
      this.cursor = `${FILES[f]}${r}` as Square;
      this.drawCursor();
      announce(describeSquare(this.chess, this.cursor));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!this.canMove()) {
        announce(t('board.notYourTurn'));
        return;
      }
      const before = this.cg.state.selected;
      this.cg.selectSquare(this.cursor as Key);
      const after = this.cg.state.selected;
      if (after && after !== before) announce(t('board.selected', { square: describeSquare(this.chess, after as Square) }));
    } else if (e.key === 'Escape') {
      this.cg.selectSquare(null);
    }
  }

  private drawCursor(): void {
    const custom = new Map<Key, string>();
    if (this.focused) custom.set(this.cursor as Key, 'kb-cursor');
    this.cg.set({ highlight: { custom } });
  }

  /** Redesenha o chessground a partir do estado do chess.js. */
  sync(): void {
    const color = this.chess.turn() === 'w' ? 'white' : 'black';
    const movable = this.canMove();
    // Posição atual exposta no DOM (útil para testes automáticos e depuração).
    this.surface.dataset.fen = this.chess.fen();
    this.cg.set({
      fen: this.chess.fen(),
      turnColor: color,
      lastMove: this.lastMove as Key[] | undefined,
      check: this.chess.inCheck() ? color : false,
      movable: { color: movable ? color : undefined, dests: movable ? (legalDests(this.chess) as Map<Key, Key[]>) : new Map() },
    });
  }

  /** Aplica um lance (do usuário aceito, ou do app) e anuncia. */
  apply(move: string | Move, who?: Color): Move {
    const m = this.chess.move(typeof move === 'string' ? uciToMove(move) : { from: move.from, to: move.to, promotion: move.promotion });
    this.lastMove = [m.from, m.to];
    this.cg.setAutoShapes([]);
    this.sync();
    const spoken = speakMove(m);
    announce(who ? t('speak.by', { color: t(`color.${who}`), move: spoken }) : spoken, { kind: 'move' });
    moveSound(m);
    return m;
  }

  setPosition(fen: string, lastMove?: [Square, Square]): void {
    this.chess = new Chess(fen);
    this.lastMove = lastMove;
    this.cg.setAutoShapes([]);
    this.sync();
  }

  setMovable(color: Color | undefined): void {
    this.movable = color;
    this.sync();
  }

  setOrientation(color: Color): void {
    this.cg.set({ orientation: color });
  }

  flip(): void {
    this.cg.toggleOrientation();
  }

  /** Seta (ex.: resposta certa) ou círculo (ex.: dica). */
  /** Setas e casas destacadas (as ideias do lance). Lista vazia limpa. */
  showShapes(shapes: { from: Square | string; to?: Square | string; brush?: 'green' | 'red' | 'blue' | 'yellow' }[]): void {
    const list: DrawShape[] = shapes.map((s) => ({ orig: s.from as Key, dest: s.to as Key | undefined, brush: s.brush ?? 'blue' }));
    this.cg.setAutoShapes(list);
  }

  focus(): void {
    this.surface.focus();
  }

  destroy(): void {
    this.resizeObserver?.disconnect();
    this.cg.destroy();
  }
}
