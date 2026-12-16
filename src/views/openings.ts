import type { Move } from 'chess.js';
import { t } from '../i18n';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { Board, type Color } from '../ui/board';
import { announce } from '../ui/announce';
import { toDateStr } from '../core/dates';
import { sanToPt } from '../core/moves';
import { allOpenings, cardKey, countCards, findOpening, isUserMove, pathTo, pickOpponentMove, type Opening, type OpeningNode } from '../core/openings';
import { recordOpeningMove } from '../core/stats';
import type { View } from '../router';
import type { Square } from 'chess.js';

function moveLabel(node: OpeningNode): string {
  const n = Math.floor(node.ply / 2) + 1;
  return `${n}.${node.ply % 2 ? '..' : ''} ${sanToPt(node.san)}`;
}

const capitalize = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

function sideColor(op: Opening): Color {
  return op.side;
}

export const openingsListView: View = (root) => {
  const today = toDateStr();
  const cards = store.state.openingCards;
  const ops = allOpenings();
  const totalDue = ops.reduce((n, op) => n + countCards(op, cards, today).due, 0);

  append(root, [
    h('h1', {}, t('openings.title')),
    h('p', {}, t('openings.intro')),
    totalDue ? h('p', {}, h('a', { class: 'btn', href: '#/aberturas/revisar' }, `${t('openings.reviewAll')} (${totalDue})`)) : null,
    h(
      'ul',
      { class: 'grid', style: 'list-style:none;padding:0' },
      ...ops.map((op) => {
        const c = countCards(op, cards, today);
        const hid = `op-${op.id}`;
        return h(
          'li',
          { class: 'card' },
          h('h2', { id: hid }, op.name),
          h(
            'p',
            {},
            h('span', { class: 'tag' }, op.eco),
            ' ',
            h('span', { class: 'tag' }, t('openings.play', { color: t(`color.${op.side}`) })),
            ' ',
            h('span', { class: 'tag' }, t(`level.${op.level}`)),
          ),
          h('p', {}, op.description),
          h('p', { class: 'muted' }, `${t('openings.due', { n: c.due })} · ${t('openings.new', { n: c.fresh })}`),
          h(
            'div',
            { class: 'btn-row', role: 'group', 'aria-labelledby': hid },
            h('a', { class: 'btn btn-ghost', href: `#/aberturas/${op.id}/aprender`, 'aria-label': `${t('openings.learn')}: ${op.name}` }, t('openings.learn')),
            h('a', { class: 'btn', href: `#/aberturas/${op.id}/treinar`, 'aria-label': `${t('openings.train')}: ${op.name}` }, t('openings.train')),
          ),
        );
      }),
    ),
  ]);
};

export const openingsReviewView: View = (root) => {
  const today = toDateStr();
  const best = allOpenings()
    .map((op) => ({ op, due: countCards(op, store.state.openingCards, today).due }))
    .filter((x) => x.due > 0)
    .sort((a, b) => b.due - a.due)[0];
  if (best) {
    location.replace(`#/aberturas/${best.op.id}/treinar`);
    return;
  }
  root.append(h('h1', {}, t('home.reviewOpenings')), h('p', {}, t('openings.nothingDue')), h('a', { class: 'btn', href: '#/aberturas' }, t('openings.back')));
};

function notFound(root: HTMLElement): void {
  root.append(h('h1', {}, t('openings.title')), h('a', { class: 'btn', href: '#/aberturas' }, t('openings.back')));
}

/** Modo Aprender: percorre a árvore lance a lance, com explicações. */
export const learnView: View = (root, [id]) => {
  const op = findOpening(id);
  if (!op) return notFound(root);
  let node: OpeningNode = op.root;

  const comment = h('div', { class: 'comment', 'aria-live': 'polite' });
  const moveList = h('ol', { class: 'move-list', 'aria-label': t('openings.moves') });
  const controls = h('div', { class: 'btn-row' });
  const choices = h('div', { class: 'choices', role: 'group' });
  const choicesLabel = h('p', { id: 'choices-label' }, t('openings.choose'));
  choices.setAttribute('aria-labelledby', 'choices-label');

  const board = new Board({
    fen: op.root.fenAfter,
    orientation: sideColor(op),
    onMove: (move: Move) => {
      const child = node.children.find((c) => c.san === move.san);
      if (child) forward(child);
      else {
        board.sync();
        announce(t('openings.trainWrong', { move: node.children.map((c) => sanToPt(c.san)).join(' / ') || '—' }), { assertive: true });
      }
    },
  });

  function goTo(target: OpeningNode): void {
    node = target;
    board.setPosition(node.fenAfter, node.ply >= 0 ? [node.uci.slice(0, 2), node.uci.slice(2, 4)] as [Square, Square] : undefined);
    refresh();
  }

  function forward(child: OpeningNode): void {
    node = child;
    board.apply(child.uci);
    refresh();
    if (child.comment) announce(child.comment);
  }

  function refresh(): void {
    const turn: Color = board.chess.turn() === 'w' ? 'white' : 'black';
    board.setMovable(node.children.length ? turn : undefined);
    comment.textContent = node.ply < 0 ? op!.description : node.comment ?? (node.children.length ? '' : t('openings.endOfLine'));

    moveList.replaceChildren(
      ...pathTo(node).map((n) =>
        h('li', { 'aria-current': n === node ? 'step' : null }, h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), goTo(n)) }, moveLabel(n))),
      ),
    );

    const prev = h('button', { type: 'button', class: 'btn btn-ghost', disabled: node.ply < 0, onclick: () => node.parent && goTo(node.parent) }, `◀ ${t('openings.prev')}`);
    const start = h('button', { type: 'button', class: 'btn btn-ghost', disabled: node.ply < 0, onclick: () => goTo(op!.root) }, `⏮ ${t('openings.start')}`);
    const next = h(
      'button',
      { type: 'button', class: 'btn', disabled: node.children.length === 0, onclick: () => node.children[0] && forward(node.children[0]) },
      `${t('openings.next')} ▶`,
    );
    controls.replaceChildren(start, prev, next);

    if (node.children.length > 1) {
      choicesLabel.hidden = false;
      choices.replaceChildren(
        ...node.children.map((c) =>
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => forward(c) }, `${moveLabel(c)} `, h('small', { class: 'muted' }, c.lines.join(', '))),
        ),
      );
    } else {
      choicesLabel.hidden = true;
      choices.replaceChildren();
    }
  }

  root.append(
    h('h1', {}, `${op.name} — ${t('openings.learn')}`),
    h(
      'div',
      { class: 'trainer' },
      board.el,
      h(
        'div',
        { class: 'panel' },
        h('p', {}, h('span', { class: 'tag' }, op.eco), ' ', h('span', { class: 'tag' }, t('openings.play', { color: t(`color.${op.side}`) }))),
        comment,
        controls,
        choicesLabel,
        choices,
        h('h2', {}, t('openings.moves')),
        moveList,
        h('div', { class: 'btn-row' }, h('a', { class: 'btn', href: `#/aberturas/${op.id}/treinar` }, t('openings.train')), h('a', { class: 'btn btn-ghost', href: '#/aberturas' }, t('openings.back'))),
      ),
    ),
  );
  refresh();
  return () => board.destroy();
};

/** Modo Treinar: o app joga o adversário e o usuário precisa achar os lances do repertório. */
export const trainView: View = (root, [id]) => {
  const op = findOpening(id);
  if (!op) return notFound(root);
  const user = sideColor(op);
  const timers: number[] = [];
  let node: OpeningNode = op.root;
  let mistakes = 0;
  let shown = false;
  let ok = 0;
  let total = 0;

  const feedback = h('p', { class: 'feedback info', role: 'status' });
  const comment = h('div', { class: 'comment' });
  const moveList = h('ol', { class: 'move-list', 'aria-label': t('openings.moves') });
  const showBtn = h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => showAnswer() }, t('openings.showAnswer'));
  const againBtn = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => restart() }, t('openings.trainAgain'));

  const say = (text: string, kind: 'ok' | 'bad' | 'info', loud = false) => {
    feedback.className = `feedback ${kind}`;
    feedback.textContent = text;
    if (loud) announce(text, { assertive: true });
  };

  const board = new Board({ fen: op.root.fenAfter, orientation: user, onMove: (m) => onMove(m) });

  function answerText(): string {
    return node.children.map((c) => sanToPt(c.san)).join(' / ');
  }

  function showAnswer(): void {
    if (!node.children.length || !isUserMove(op!, node.children[0])) return;
    shown = true;
    mistakes++;
    board.showShapes(node.children.map((c) => ({ from: c.uci.slice(0, 2) as Square, to: c.uci.slice(2, 4) as Square })));
    say(t('openings.trainWrong', { move: answerText() }), 'bad', true);
  }

  function onMove(move: Move): void {
    const child = node.children.find((c) => c.san === move.san);
    if (!child) {
      board.sync();
      showAnswer();
      return;
    }
    const key = cardKey(op!.id, child.fenBefore);
    const firstTry = mistakes === 0 && !shown;
    total++;
    if (firstTry) ok++;
    store.update((s) => recordOpeningMove(s, toDateStr(), key, { correct: true, firstTry }));
    node = child;
    board.apply(move);
    say(t('openings.trainCorrect', { move: sanToPt(child.san) }), 'ok');
    comment.textContent = child.comment ?? '';
    refreshMoves();
    step();
  }

  function step(): void {
    mistakes = 0;
    shown = false;
    if (!node.children.length) {
      board.setMovable(undefined);
      const msg = t('openings.trainLineDone', { ok, n: total });
      say(msg, 'ok', true);
      showBtn.hidden = true;
      againBtn.hidden = false;
      againBtn.focus();
      return;
    }
    if (isUserMove(op!, node.children[0])) {
      board.setMovable(user);
      showBtn.hidden = false;
      return;
    }
    board.setMovable(undefined);
    const reply = pickOpponentMove(op!, node, store.state.openingCards, toDateStr());
    if (!reply) return;
    timers.push(
      window.setTimeout(() => {
        node = reply;
        const opp: Color = user === 'white' ? 'black' : 'white';
        board.apply(reply.uci, opp);
        refreshMoves();
        say(`${capitalize(t(`color.${opp}`))}: ${sanToPt(reply.san)}. ${t('openings.trainYourMove')}`, 'info');
        step();
      }, 600),
    );
  }

  function refreshMoves(): void {
    moveList.replaceChildren(...pathTo(node).map((n) => h('li', {}, moveLabel(n))));
  }

  function restart(): void {
    node = op!.root;
    ok = 0;
    total = 0;
    againBtn.hidden = true;
    comment.textContent = '';
    board.setPosition(op!.root.fenAfter);
    refreshMoves();
    say(t('openings.trainYourMove'), 'info');
    step();
    board.focus();
  }

  root.append(
    h('h1', {}, `${op.name} — ${t('openings.train')}`),
    h(
      'div',
      { class: 'trainer' },
      board.el,
      h(
        'div',
        { class: 'panel' },
        h('p', {}, h('span', { class: 'tag' }, t('openings.play', { color: t(`color.${user}`) }))),
        feedback,
        comment,
        h('div', { class: 'btn-row' }, showBtn, againBtn),
        h('h2', {}, t('openings.moves')),
        moveList,
        h('div', { class: 'btn-row' }, h('a', { class: 'btn btn-ghost', href: `#/aberturas/${op.id}/aprender` }, t('openings.learn')), h('a', { class: 'btn btn-ghost', href: '#/aberturas' }, t('openings.back'))),
      ),
    ),
  );
  say(t('openings.trainYourMove'), 'info');
  step();
  return () => {
    timers.forEach((x) => clearTimeout(x));
    board.destroy();
  };
};

