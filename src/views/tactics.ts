import type { Move } from 'chess.js';
import { t } from '../i18n';
import { store } from '../state';
import { h } from '../ui/dom';
import { Board, type Color } from '../ui/board';
import { announce } from '../ui/announce';
import { toDateStr } from '../core/dates';
import { moveToUci, sanToPt } from '../core/moves';
import { dailySet, LEVELS, levelOf, loadAll, loadTheme, PuzzleSession, rng, shuffle, THEMES, type Level, type Puzzle } from '../core/puzzles';
import { duePuzzleErrors, puzzleErrors, recordPuzzle } from '../core/stats';
import index from '../../data/puzzles/index.json';
import type { Cleanup, View } from '../router';

const counts = index.themes as Record<string, Record<Level, number>>;

export const tacticsListView: View = (root) => {
  const today = toDateStr();
  const st = store.state;
  const errors = puzzleErrors(st).length;
  const dailyDone = st.daily?.date === today ? Object.keys(st.daily.results).length : 0;

  root.append(
    h('h1', {}, t('tactics.title')),
    h('p', {}, t('tactics.intro')),
    h(
      'div',
      { class: 'grid' },
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'daily-h' },
        h('h2', { id: 'daily-h' }, t('home.daily')),
        h('p', {}, t('home.dailyDesc')),
        dailyDone ? h('p', { class: 'muted' }, t('home.dailyDone', { done: dailyDone, total: 10 })) : null,
        h('a', { class: 'btn', href: '#/taticas/diaria' }, t('home.start')),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'errors-h' },
        h('h2', { id: 'errors-h' }, t('home.reviewErrors')),
        h('p', {}, t('home.reviewErrorsDesc', { n: errors })),
        errors ? h('a', { class: 'btn', href: '#/taticas/erros' }, t('home.start')) : null,
      ),
    ),
    h('h2', {}, t('tactics.theme')),
    h(
      'ul',
      { class: 'grid', style: 'list-style:none;padding:0' },
      ...THEMES.map((theme) =>
        h(
          'li',
          { class: 'card' },
          h('h3', { id: `th-${theme}` }, t(`theme.${theme}`)),
          stat(theme),
          h(
            'div',
            { class: 'btn-row', role: 'group', 'aria-labelledby': `th-${theme}` },
            ...LEVELS.map((level) =>
              h(
                'a',
                {
                  class: `btn ${level === st.settings.level ? '' : 'btn-ghost'}`,
                  href: `#/taticas/${theme}/${level}`,
                  'aria-label': `${t(`theme.${theme}`)}, ${t(`level.${level}`)}: ${t('tactics.count', { n: counts[theme]?.[level] ?? 0 })}`,
                },
                t(`level.${level}`),
              ),
            ),
          ),
        ),
      ),
    ),
  );
};

function stat(theme: string): HTMLElement | null {
  const s = store.state.themeStats[theme];
  if (!s?.attempts) return null;
  return h('p', { class: 'muted' }, `${Math.round((s.correct / s.attempts) * 100)}% · ${s.attempts} ${t('progress.puzzles').toLowerCase()}`);
}

export const themeView: View = (root, [theme, level]) => {
  const lv = (LEVELS as string[]).includes(level) ? (level as Level) : 'iniciante';
  const title = `${t(`theme.${theme}`)} · ${t(`level.${lv}`)}`;
  root.append(h('h1', {}, title), h('p', { 'aria-live': 'polite' }, t('tactics.loading')));
  let stop: Cleanup | undefined;
  let alive = true;
  void loadTheme(theme).then((all) => {
    if (!alive) return;
    const solved = store.state.puzzles;
    const atLevel = all.filter((p) => levelOf(p.rating) === lv);
    const random = rng(Date.now());
    const fresh = shuffle(atLevel.filter((p) => !solved[p.id]?.lastOk), random);
    const seen = shuffle(atLevel.filter((p) => solved[p.id]?.lastOk), random);
    root.replaceChildren(h('h1', {}, title));
    stop = puzzleTrainer(root, [...fresh, ...seen], { backHref: '#/taticas' });
  });
  return () => {
    alive = false;
    stop?.();
  };
};

export const dailyView: View = (root) => {
  root.append(h('h1', {}, t('tactics.dailyTitle')), h('p', { 'aria-live': 'polite' }, t('tactics.loading')));
  let stop: Cleanup | undefined;
  let alive = true;
  const today = toDateStr();
  const level = store.state.settings.level;
  void (async () => {
    const byTheme: Record<string, Puzzle[]> = {};
    for (const th of THEMES) byTheme[th] = await loadTheme(th);
    if (!alive) return;
    let daily = store.state.daily;
    if (!daily || daily.date !== today || daily.level !== level) {
      const solved = new Set(Object.keys(store.state.puzzles));
      const ids = dailySet(today, level, byTheme, solved).map((p) => p.id);
      store.update((s) => (s.daily = { date: today, level, ids, results: {} }));
      daily = store.state.daily!;
    }
    const all = new Map(Object.values(byTheme).flat().map((p) => [p.id, p]));
    const list = daily.ids.map((id) => all.get(id)).filter((p): p is Puzzle => !!p);
    const pending = list.filter((p) => !(p.id in daily.results));
    root.replaceChildren(h('h1', {}, t('tactics.dailyTitle')));
    stop = puzzleTrainer(root, pending, {
      offset: list.length - pending.length,
      total: list.length,
      backHref: '#/taticas',
      onResult: (p, ok) => store.update((s) => s.daily && (s.daily.results[p.id] = ok)),
      finished: () => {
        const r = store.state.daily?.results ?? {};
        return t('tactics.dailyDone', { ok: Object.values(r).filter(Boolean).length, n: list.length });
      },
    });
  })();
  return () => {
    alive = false;
    stop?.();
  };
};

export const reviewErrorsView: View = (root) => {
  root.append(h('h1', {}, t('tactics.reviewTitle')), h('p', { 'aria-live': 'polite' }, t('tactics.loading')));
  let stop: Cleanup | undefined;
  let alive = true;
  void loadAll().then((all) => {
    if (!alive) return;
    const today = toDateStr();
    let ids = duePuzzleErrors(store.state, today);
    if (!ids.length) ids = puzzleErrors(store.state);
    const list = ids.map((id) => all.get(id)).filter((p): p is Puzzle => !!p);
    root.replaceChildren(h('h1', {}, t('tactics.reviewTitle')));
    if (!list.length) {
      root.append(h('p', {}, t('tactics.reviewEmpty')), h('a', { class: 'btn', href: '#/taticas' }, t('tactics.back')));
      return;
    }
    stop = puzzleTrainer(root, list, { backHref: '#/taticas' });
  });
  return () => {
    alive = false;
    stop?.();
  };
};

interface TrainerOptions {
  backHref: string;
  offset?: number;
  total?: number;
  onResult?: (p: Puzzle, ok: boolean) => void;
  finished?: () => string;
}

/** Interface de resolução de puzzles em sequência. Devolve função de limpeza. */
export function puzzleTrainer(root: HTMLElement, queue: Puzzle[], opts: TrainerOptions): Cleanup {
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  let board: Board | undefined;
  let i = 0;

  const container = h('div', { class: 'trainer' });
  root.append(container);

  function finish(): void {
    board?.destroy();
    board = undefined;
    const msg = opts.finished?.() ?? t('tactics.reviewEmpty');
    container.replaceChildren(
      h('div', { class: 'panel' }, h('p', { class: 'feedback ok', role: 'status' }, msg), h('a', { class: 'btn', href: opts.backHref }, t('tactics.back'))),
    );
    announce(msg);
  }

  function next(): void {
    board?.destroy();
    if (i >= queue.length) return finish();
    const puzzle = queue[i];
    const session = new PuzzleSession(puzzle);
    const user: Color = session.userColor;
    const opp: Color = user === 'white' ? 'black' : 'white';
    let recorded = false;

    const feedback = h('p', { class: 'feedback info', role: 'status' });
    const solutionEl = h('p', { 'aria-live': 'polite' });
    const say = (text: string, kind: 'ok' | 'bad' | 'info', loud = false) => {
      feedback.className = `feedback ${kind}`;
      feedback.textContent = text;
      if (loud) announce(text, { assertive: true });
    };

    const record = (correct: boolean) => {
      if (recorded) return;
      recorded = true;
      const today = toDateStr();
      const ok = correct && session.firstTry && !session.usedHint;
      store.update((s) => recordPuzzle(s, today, puzzle.id, puzzle.themes, { correct, firstTry: session.firstTry, usedHint: session.usedHint }));
      opts.onResult?.(puzzle, ok);
    };

    const nextBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn',
        hidden: true,
        onclick: () => {
          i++;
          next();
        },
      },
      t('tactics.next'),
    );
    const hintBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost',
        onclick: () => {
          const sq = session.hintSquare();
          if (!sq || !board) return;
          board.showShapes([{ from: sq as never }]);
          say(t('tactics.hintText', { square: sq }), 'info', true);
        },
      },
      t('tactics.hint'),
    );
    const solutionBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost',
        onclick: () => {
          if (!board || session.done) return;
          const sans = session.solutionSan();
          solutionEl.textContent = t('tactics.solutionText', { moves: sans.map(sanToPt).join(' ') });
          record(false);
          board.setMovable(undefined);
          const step = () => {
            if (!board || session.done) return showNext();
            const turn = session.chess.turn() === 'w' ? 'white' : 'black';
            board.apply(session.playNext()!, turn);
            later(step, 900);
          };
          step();
        },
      },
      t('tactics.solution'),
    );

    const showNext = () => {
      hintBtn.disabled = true;
      solutionBtn.disabled = true;
      nextBtn.hidden = false;
      nextBtn.focus();
    };

    const onMove = (move: Move) => {
      if (!board) return;
      const result = session.tryMove(moveToUci(move));
      if (result === 'wrong') {
        board.sync();
        say(t('tactics.wrong'), 'bad', true);
        return;
      }
      board.apply(move);
      if (result === 'solved') {
        board.setMovable(undefined);
        record(true);
        say(t('tactics.solved'), 'ok', true);
        showNext();
        return;
      }
      say(t('tactics.correct'), 'ok');
      board.setMovable(undefined);
      later(() => {
        if (!board) return;
        board.apply(session.playNext()!, opp);
        board.setMovable(user);
      }, 600);
    };

    board = new Board({ fen: puzzle.fen, orientation: user, onMove, label: `${t('board.label')}. ${t('board.youPlay', { color: t(`color.${user}`) })}` });

    const n = opts.total ?? queue.length;
    const pos = (opts.offset ?? 0) + i + 1;
    container.replaceChildren(
      board.el,
      h(
        'div',
        { class: 'panel' },
        h('p', {}, h('strong', {}, t('tactics.progress', { i: pos, n })), ' · ', h('span', { class: 'muted' }, t('tactics.rating', { rating: puzzle.rating }))),
        h('p', {}, ...puzzle.themes.filter((th) => (THEMES as readonly string[]).includes(th)).map((th) => h('span', { class: 'tag' }, t(`theme.${th}`))), ' '),
        feedback,
        solutionEl,
        h('div', { class: 'btn-row' }, hintBtn, solutionBtn, nextBtn),
        h('p', { class: 'muted' }, h('a', { href: `https://lichess.org/training/${puzzle.id}`, target: '_blank', rel: 'noopener' }, t('tactics.source', { id: puzzle.id }))),
        h('p', {}, h('a', { href: opts.backHref }, t('tactics.back'))),
      ),
    );

    // O adversário faz o primeiro lance; então é a vez do usuário.
    later(() => {
      if (!board) return;
      board.apply(session.playNext()!, opp);
      board.setMovable(user);
      say(t('tactics.yourMove', { color: t(`color.${user}`) }), 'info');
    }, 500);
  }

  if (!queue.length) container.append(h('p', {}, t('tactics.empty')), h('a', { class: 'btn', href: opts.backHref }, t('tactics.back')));
  else next();

  return () => {
    timers.forEach((id) => clearTimeout(id));
    board?.destroy();
    board = undefined;
  };
}
