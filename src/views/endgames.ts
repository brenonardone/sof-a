import type { Move } from 'chess.js';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { Board } from '../ui/board';
import { announce } from '../ui/announce';
import { toDateStr } from '../core/dates';
import { allEndgames, findEndgame, GOAL_TEXT, outcome, userEval, userSide, type Endgame } from '../core/endgames';
import type { Cleanup, View } from '../router';

export const endgamesListView: View = (root) => {
  const done = store.state.endgames;
  const list = allEndgames();
  const n = list.filter((e) => done[e.id]).length;
  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/partidas' }, icon('arrowLeft', 16), 'Partidas')),
    h('h1', {}, 'Finais essenciais'),
    h('p', { class: 'lead' }, 'As posições de final que todo jogador precisa saber. Leia a ideia e jogue contra o motor até cumprir o objetivo.'),
    h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Finais concluídos', 'aria-valuemin': 0, 'aria-valuemax': list.length, 'aria-valuenow': n }, h('span', { style: `width:${Math.round((n / list.length) * 100)}%` })),
    h('p', { class: 'muted' }, `${n} de ${list.length} concluídos.`),
    h(
      'ol',
      { class: 'grid endgame-grid', role: 'list' },
      ...list.map((e, i) =>
        h(
          'li',
          { class: 'card' },
          h('h2', { class: 'h3' }, `${i + 1}. ${e.name}`, done[e.id] ? h('span', { class: 'tag tag-accent' }, icon('check', 14), 'Concluído') : ''),
          h('p', {}, e.idea),
          h('p', { class: 'muted small' }, `Objetivo: ${GOAL_TEXT[e.goal]} Você joga com ${userSide(e) === 'w' ? 'as brancas' : 'as pretas'}.`),
          h('div', { class: 'actions btn-row' }, h('a', { class: 'btn', href: `#/finais/${e.id}`, 'aria-label': `Jogar: ${e.name}` }, icon('play', 18), done[e.id] ? 'Jogar de novo' : 'Jogar')),
        ),
      ),
    ),
  );
};

export const endgameView: View = (root, [id]) => {
  const e = findEndgame(id);
  if (!e) {
    root.append(h('h1', {}, 'Final não encontrado'), h('a', { class: 'btn', href: '#/finais' }, 'Ver os finais'));
    return;
  }
  return play(root, e);
};

function play(root: HTMLElement, e: Endgame): Cleanup {
  const side = userSide(e);
  const color = side === 'w' ? 'white' : 'black';
  const opp = side === 'w' ? 'black' : 'white';
  let alive = true;
  let moves = 0;
  let busy = false;
  const status = h('div', { class: 'comment', role: 'status' });
  const counter = h('p', { class: 'muted small' });
  const actions = h('div', { class: 'btn-row' });
  const board = new Board({ fen: e.fen, orientation: color, movable: undefined, onMove, label: `${e.name}: você joga com ${side === 'w' ? 'as brancas' : 'as pretas'}` });
  type Engine = typeof import('../engine/stockfish');
  let engine: Engine | undefined;

  const say = (text: string, kind?: 'ok' | 'bad') => {
    status.replaceChildren(h('p', { class: kind ? `feedback ${kind}` : '' }, text));
    announce(text);
  };
  const paintCounter = () => (counter.textContent = `Lances: ${moves} de no máximo ${e.maxMoves}.`);

  function finish(ok: boolean, message: string): void {
    board.setMovable(undefined);
    say(message, ok ? 'ok' : 'bad');
    if (ok) store.update((s) => (s.endgames[e.id] ??= toDateStr()));
    const idx = allEndgames().findIndex((x) => x.id === e.id);
    const next = allEndgames()[idx + 1];
    actions.replaceChildren(
      h('button', { type: 'button', class: ok ? 'btn btn-ghost' : 'btn', onclick: restart }, icon('retry', 18), 'Jogar de novo'),
      ok && next ? h('a', { class: 'btn', href: `#/finais/${next.id}` }, `Próximo: ${next.name}`, icon('next', 18)) : '',
    );
  }

  async function engineMove(): Promise<void> {
    busy = true;
    board.setMovable(undefined);
    say('O motor está pensando…');
    try {
      engine ??= await import('../engine/stockfish');
      const line = await engine.analyse(board.chess.fen(), 14);
      if (!alive) return;
      const uci = line?.pv[0];
      if (!uci) throw new Error('sem lance');
      board.apply(uci, opp);
      const after = await engine.analyse(board.chess.fen(), 12);
      if (!alive) return;
      const res = outcome(e, board.chess.fen(), moves, userEval(after, side));
      if (res.done) return finish(res.ok, res.message);
      say('Sua vez.');
      board.setMovable(color);
    } catch (err) {
      console.error(err);
      say('Não foi possível usar o motor (ele precisa ser baixado na primeira vez, com internet).', 'bad');
      actions.replaceChildren(h('button', { type: 'button', class: 'btn', onclick: () => void engineMove() }, icon('retry', 18), 'Tentar de novo'));
    } finally {
      busy = false;
    }
  }

  function onMove(m: Move): void {
    if (busy) return board.sync();
    board.apply(m);
    moves++;
    paintCounter();
    const res = outcome(e, board.chess.fen(), moves, undefined, !!m.promotion);
    if (res.done && (!m.promotion || res.ok === false || e.goal !== 'promote')) return finish(res.ok, res.message);
    if (e.goal === 'promote' && m.promotion) {
      void (async () => {
        engine ??= await import('../engine/stockfish');
        const l = await engine.analyse(board.chess.fen(), 12);
        if (!alive) return;
        const r = outcome(e, board.chess.fen(), moves, userEval(l, side), true);
        if (r.done) finish(r.ok, r.message);
        else void engineMove();
      })();
      return;
    }
    void engineMove();
  }

  function restart(): void {
    moves = 0;
    board.setPosition(e.fen);
    paintCounter();
    actions.replaceChildren(h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => say(`Dica: ${e.hint}`) }, icon('hint', 18), 'Dica'));
    if (board.chess.turn() === side) {
      say(`${GOAL_TEXT[e.goal]} Sua vez.`);
      board.setMovable(color);
    } else void engineMove();
  }

  append(root, [
    h('p', { class: 'crumbs' }, h('a', { href: '#/finais' }, icon('arrowLeft', 16), 'Finais essenciais')),
    h('h1', {}, e.name),
    h('p', { class: 'lead' }, e.idea),
    h(
      'div',
      { class: 'trainer' },
      h('div', { class: 'board-col' }, board.el),
      h(
        'div',
        { class: 'panel' },
        h('div', { class: 'panel-card' }, h('p', {}, h('strong', {}, 'Objetivo: '), GOAL_TEXT[e.goal]), h('p', {}, h('strong', {}, 'Regra de ouro: '), e.rule), counter, status, actions),
      ),
    ),
    h('p', { class: 'muted small' }, 'O adversário é o Stockfish, carregado só nesta tela e guardado para uso offline.'),
  ]);
  restart();
  return () => {
    alive = false;
    engine?.stop();
    board.destroy();
  };
}
