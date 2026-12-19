import { Chess, type Move, type Square } from 'chess.js';
import { t } from '../i18n';
import { playSound } from '../ui/sound';
import { skeleton } from '../ui/skeleton';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { Board, type Color } from '../ui/board';
import { announce } from '../ui/announce';
import { icon } from '../ui/icons';
import { bindKeys } from '../ui/shortcuts';
import { enginePanel } from '../ui/engine-panel';
import { toDateStr } from '../core/dates';
import { moveToUci, sanToPt, uciToMove } from '../core/moves';
import { pieceWithArticle } from '../core/explain';
import { dailySet, dailyThemes, LEVELS, levelOf, loadByIds, loadLevel, loadOpeningPuzzles, loadTheme, PuzzleSession, rng, shuffle, THEMES, type Level, type Puzzle, type Theme } from '../core/puzzles';
import { adaptiveOrder, updateRating } from '../core/rating';
import { duePuzzleErrors, puzzleErrors, recordPuzzle } from '../core/stats';
import index from '../../data/puzzles/index.json';
import lessons from '../../data/lessons.json';
import type { Cleanup, View } from '../router';
import { openingIndex } from '../core/openings';

const counts = index.themes as Record<string, Record<Level, number>>;
interface Lesson {
  pattern: string;
  rule: string;
  lookFor: string[];
}
const LESSONS = lessons as Record<string, Lesson>;
const isTheme = (x: string) => (THEMES as readonly string[]).includes(x);

function accuracyOf(theme: string): string | null {
  const s = store.state.themeStats[theme];
  if (!s?.attempts) return null;
  return `${Math.round((s.correct / s.attempts) * 100)}% de acertos em ${s.attempts}`;
}

export const tacticsListView: View = (root) => {
  const today = toDateStr();
  const st = store.state;
  const errors = puzzleErrors(st).length;
  const dailyDone = st.daily?.date === today ? Object.keys(st.daily.results).length : 0;
  const rating = st.rating;

  root.append(
    h('h1', {}, t('tactics.title')),
    h('p', { class: 'lead' }, t('tactics.intro')),
    h(
      'div',
      { class: 'grid' },
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'adapt-h' },
        h('h2', { id: 'adapt-h' }, icon('zap', 20), 'Treino adaptativo'),
        h('p', {}, 'Puzzles de todos os temas perto do seu nível. O rating sobe quando você acerta e desce quando erra.'),
        h('p', { class: 'stat-inline' }, h('strong', {}, String(rating.value)), h('span', { class: 'muted' }, rating.games ? ` · ${rating.games} puzzles` : ' · rating inicial')),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/taticas/adaptativo' }, icon('play', 18), t('home.start'))),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'daily-h' },
        h('h2', { id: 'daily-h' }, icon('flame', 20), t('home.daily')),
        h('p', {}, t('home.dailyDesc')),
        h('p', { class: 'muted' }, dailyDone ? t('home.dailyDone', { done: dailyDone, total: 10 }) : 'Ainda não começou hoje.'),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/taticas/diaria' }, icon('play', 18), dailyDone ? 'Continuar' : t('home.start'))),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'op-h' },
        h('h2', { id: 'op-h' }, icon('openings', 20), t('tactics.openingsTitle')),
        h('p', {}, t('tactics.openingsCard', { n: Object.keys(index.openings).length })),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/taticas/aberturas' }, icon('play', 18), t('tactics.openingsGo'))),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'errors-h' },
        h('h2', { id: 'errors-h' }, icon('retry', 20), t('home.reviewErrors')),
        h('p', {}, errors ? t('home.reviewErrorsDesc', { n: errors }) : 'Os puzzles que você errar aparecem aqui para revisão espaçada.'),
        h(
          'div',
          { class: 'actions' },
          errors
            ? h('a', { class: 'btn', href: '#/taticas/erros' }, icon('play', 18), t('home.start'))
            : h('a', { class: 'btn btn-ghost', href: '#/taticas/mateIn1/aula' }, icon('sparkles', 18), 'Resolva seu primeiro puzzle'),
        ),
      ),
    ),
    h('h2', {}, t('tactics.theme')),
    h(
      'ul',
      { class: 'grid', role: 'list' },
      ...THEMES.map((theme) => {
        const acc = accuracyOf(theme);
        return h(
          'li',
          { class: 'card' },
          h('h3', { id: `th-${theme}` }, t(`theme.${theme}`)),
          h('p', { class: 'small' }, LESSONS[theme]?.pattern ?? ''),
          acc ? h('p', { class: 'muted small' }, acc) : null,
          h(
            'div',
            { class: 'actions stack-sm' },
            h('a', { class: 'btn btn-ghost btn-sm', href: `#/taticas/${theme}/aula`, 'aria-label': `Aprenda o padrão: ${t(`theme.${theme}`)}` }, icon('glossary', 18), 'Aprenda o padrão'),
            h(
              'div',
              { class: 'btn-row', role: 'group', 'aria-labelledby': `th-${theme}` },
              ...LEVELS.filter((level) => (counts[theme]?.[level] ?? 0) > 0).map((level) =>
                h(
                  'a',
                  {
                    class: `btn btn-sm ${level === st.settings.level ? '' : 'btn-ghost'}`,
                    href: `#/taticas/${theme}/${level}`,
                    'aria-label': `${t(`theme.${theme}`)}, ${t(`level.${level}`)}: ${t('tactics.count', { n: counts[theme]?.[level] ?? 0 })}`,
                  },
                  t(`level.${level}`),
                ),
              ),
            ),
          ),
        );
      }),
    ),
  );
};

/** Carrega e mostra o treinador quando os dados chegam. */
function loading(root: HTMLElement, title: string, load: () => Promise<{ queue: Puzzle[]; opts: Omit<TrainerOptions, 'backHref'> & { backHref?: string } }>): Cleanup {
  const status = h('div', {}, skeleton({ board: true, lines: 2 }));
  root.append(h('p', { class: 'crumbs' }, h('a', { href: '#/taticas' }, icon('arrowLeft', 16), t('tactics.back'))), h('h1', {}, title), status);
  let stop: Cleanup | undefined;
  let alive = true;
  const run = () => {
    status.replaceChildren(skeleton({ board: true, lines: 2 }));
    load().then(
      ({ queue, opts }) => {
        if (!alive) return;
        status.remove();
        stop = puzzleTrainer(root, queue, { backHref: '#/taticas', ...opts });
      },
      (err: unknown) => {
        if (!alive) return;
        console.error(err);
        status.replaceChildren(
          h('span', { class: 'field-error', role: 'alert' }, t('tactics.loadError')),
          ' ',
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: run }, icon('retry', 16), t('common.retry')),
        );
      },
    );
  };
  run();
  return () => {
    alive = false;
    stop?.();
  };
}

const solvedOk = (id: string) => !!store.state.puzzles[id]?.lastOk;

export const themeView: View = (root, [theme, level]) => {
  if (level === 'aula') return lessonView(root, [theme]);
  const lv = (LEVELS as string[]).includes(level) ? (level as Level) : 'iniciante';
  return loading(root, `${t(`theme.${theme}`)} · ${t(`level.${lv}`)}`, async () => {
    const atLevel = await loadLevel(theme, lv);
    const random = rng(Date.now());
    const fresh = shuffle(
      atLevel.filter((p) => !solvedOk(p.id)),
      random,
    );
    const seen = shuffle(
      atLevel.filter((p) => solvedOk(p.id)),
      random,
    );
    return { queue: [...fresh, ...seen], opts: { lessonTheme: theme } };
  });
};

/** Puzzles de vários temas, perto do rating (treino adaptativo e "no estilo do mestre"). */
function mixed(root: HTMLElement, title: string, themes: string[], intro?: string): Cleanup {
  return loading(root, title, async () => {
    // Só os níveis perto do rating: arquivos pequenos em vez de todos os temas inteiros.
    const r = store.state.rating.value;
    const levels = [...new Set([levelOf(r - 250), levelOf(r), levelOf(r + 250)])];
    const pool = themes.filter(isTheme);
    const pick = pool.length > 14 ? shuffle([...pool], rng(Date.now())).slice(0, 14) : pool;
    const lists = await Promise.all(pick.map((th) => loadTheme(th, levels)));
    const seen = new Set<string>();
    const all = lists.flat().filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
    const queue = adaptiveOrder(shuffle(all, rng(Date.now())), store.state.rating.value, solvedOk).slice(0, 60);
    return { queue, opts: { intro } };
  });
}

export const adaptiveView: View = (root) => mixed(root, 'Treino adaptativo', [...THEMES]);

export const mixView: View = (root, [list]) => {
  const themes = list.split(',').filter(isTheme);
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const who = q.get('mestre');
  return mixed(root, who ? `Treinar no estilo de ${who}` : 'Treino misto', themes.length ? themes : [...THEMES], `Temas: ${themes.map((th) => t(`theme.${th}`)).join(', ')}.`);
};

const DAILY_COUNT = 10;

export const dailyView: View = (root) => {
  const today = toDateStr();
  const level = store.state.settings.level;
  return loading(root, t('tactics.dailyTitle'), async () => {
    // Só os primeiros temas sorteados entram na sequência: carrega esses (10 de 18 arquivos).
    const byTheme: Record<string, Puzzle[]> = {};
    const loadThemes = async (themes: readonly string[]) => {
      const lists = await Promise.all(themes.map((th) => loadLevel(th as Theme, level)));
      themes.forEach((th, i) => (byTheme[th] = lists[i]));
    };
    await loadThemes(dailyThemes(today, level).slice(0, DAILY_COUNT));
    let daily = store.state.daily;
    if (!daily || daily.date !== today || daily.level !== level) {
      const solved = new Set(Object.keys(store.state.puzzles));
      let set = dailySet(today, level, byTheme, solved, DAILY_COUNT, THEMES);
      // Raro: algum tema sem puzzles do nível. Aí carrega todos e sorteia de novo.
      if (set.length < DAILY_COUNT) {
        await loadThemes(THEMES.filter((th) => !byTheme[th]));
        set = dailySet(today, level, byTheme, solved, DAILY_COUNT, THEMES);
      }
      const ids = set.map((p) => p.id);
      store.update((s) => (s.daily = { date: today, level, ids, results: {} }));
      daily = store.state.daily!;
    }
    const find = () => new Map(Object.values(byTheme).flat().map((p) => [p.id, p]));
    let all = find();
    if (daily.ids.some((id) => !all.has(id))) {
      await loadThemes(THEMES.filter((th) => !byTheme[th]));
      all = find();
    }
    const list = daily.ids.map((id) => all.get(id)).filter((p): p is Puzzle => !!p);
    const pending = list.filter((p) => !(p.id in daily.results));
    return {
      queue: pending,
      opts: {
        offset: list.length - pending.length,
        total: list.length,
        onResult: (p: Puzzle, ok: boolean) => store.update((s) => s.daily && (s.daily.results[p.id] = ok)),
        finished: () => {
          const r = store.state.daily?.results ?? {};
          return t('tactics.dailyDone', { ok: Object.values(r).filter(Boolean).length, n: list.length });
        },
      },
    };
  });
};

export const reviewErrorsView: View = (root) =>
  loading(root, t('tactics.reviewTitle'), async () => {
    let ids = duePuzzleErrors(store.state, toDateStr());
    if (!ids.length) ids = puzzleErrors(store.state);
    const all = await loadByIds(ids, ids.flatMap((id) => store.state.puzzles[id]?.themes ?? []));
    return { queue: ids.map((id) => all.get(id)).filter((p): p is Puzzle => !!p), opts: {} };
  });

/** "Aprenda o padrão": explicação, regra de ouro e 3 exemplos guiados; depois, a prática. */
export const lessonView: View = (root, [theme]) => {
  const lesson = LESSONS[theme];
  if (!lesson || !isTheme(theme)) {
    root.append(h('h1', {}, t('tactics.title')), h('a', { class: 'btn', href: '#/taticas' }, t('tactics.back')));
    return;
  }
  const level = store.state.settings.level;
  const intro = h(
    'section',
    { class: 'lesson' },
    h('p', { class: 'lead' }, lesson.pattern),
    h('div', { class: 'golden' }, h('p', { class: 'eyebrow' }, icon('trophy', 18), 'Regra de ouro'), h('p', {}, lesson.rule)),
    h('h2', { class: 'h3' }, icon('search', 18), 'O que procurar'),
    h('ul', {}, ...lesson.lookFor.map((x) => h('li', {}, x))),
    h('p', {}, 'Agora, 3 exemplos guiados: a peça que joga já vem destacada. Depois de cada um, você vê a explicação.'),
  );
  return loading(root, `Aprenda o padrão: ${t(`theme.${theme}`)}`, async () => {
    const all = await loadTheme(theme, ['iniciante', 'intermediario']);
    const easy = [...all].sort((a, b) => a.rating - b.rating);
    const pool = easy.filter((p) => p.moves.length <= 4).slice(0, 30);
    const examples = shuffle(pool.length >= 3 ? pool : easy.slice(0, 30), rng(Date.now())).slice(0, 3);
    root.querySelector('h1')?.after(intro);
    return {
      queue: examples,
      opts: {
        guided: true,
        lessonTheme: theme,
        finished: () => 'Você viu os 3 exemplos. Agora pratique sozinho!',
        after: h('a', { class: 'btn', href: `#/taticas/${theme}/${level}` }, icon('target', 18), `Praticar: ${t(`theme.${theme}`)} (${t(`level.${level}`)})`),
      },
    };
  });
};

interface TrainerOptions {
  backHref: string;
  offset?: number;
  total?: number;
  onResult?: (p: Puzzle, ok: boolean) => void;
  finished?: () => string;
  /** Exemplos guiados: destaca a peça certa desde o início e não mexe no rating. */
  guided?: boolean;
  /** Tema da explicação mostrada depois de cada puzzle. */
  lessonTheme?: string;
  intro?: string;
  after?: HTMLElement;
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
  let clock: number | undefined;
  const stopClock = () => {
    if (clock) clearInterval(clock);
    clock = undefined;
  };
  let board: Board | undefined;
  let i = 0;
  let unbind: (() => void) | undefined;

  const container = h('div', { class: 'trainer' });
  if (opts.intro) root.append(h('p', { class: 'muted' }, opts.intro));
  root.append(container);

  function finish(): void {
    stopClock();
    board?.destroy();
    board = undefined;
    const msg = opts.finished?.() ?? t('tactics.reviewEmpty');
    container.replaceChildren();
    append(container, [
      h(
        'div',
        { class: 'panel-card done-card' },
        h('p', { class: 'feedback ok', role: 'status' }, msg),
        h('div', { class: 'btn-row' }, opts.after ?? null, h('a', { class: opts.after ? 'btn btn-ghost' : 'btn', href: opts.backHref }, t('tactics.back'))),
      ),
    ]);
    announce(msg);
  }

  function next(): void {
    stopClock();
    unbind?.();
    board?.destroy();
    if (i >= queue.length) return finish();
    const puzzle = queue[i];
    const session = new PuzzleSession(puzzle);
    const user: Color = session.userColor;
    const opp: Color = user === 'white' ? 'black' : 'white';
    let recorded = false;
    let hintLevel = 0;
    let startFen = puzzle.fen;
    let firstOpp: Move | undefined;
    const limit = opts.guided ? 0 : store.state.settings.timer;

    const feedback = h('p', { class: 'feedback info', role: 'status' });
    const solutionEl = h('p', { 'aria-live': 'polite' });
    const explain = h('div', { class: 'explain', hidden: true });
    const timerEl = h('p', { class: 'timer', hidden: !limit, 'aria-live': 'off' });
    const say = (text: string, kind: 'ok' | 'bad' | 'info', loud = false) => {
      feedback.className = `feedback ${kind}`;
      feedback.textContent = text;
      if (loud) announce(text, { assertive: true });
      if (kind === 'ok') playSound('correct');
      if (kind === 'bad') playSound('wrong');
    };

    const themeOf = opts.lessonTheme ?? puzzle.themes.find((th) => LESSONS[th]) ?? puzzle.themes[0];

    const record = (correct: boolean) => {
      if (recorded) return;
      recorded = true;
      stopClock();
      const today = toDateStr();
      const ok = correct && session.firstTry && !session.usedHint;
      const before = store.state.rating.value;
      store.update((s) => {
        recordPuzzle(s, today, puzzle.id, puzzle.themes, { correct, firstTry: session.firstTry, usedHint: session.usedHint });
        if (!opts.guided) s.rating = updateRating(s.rating, puzzle.rating, ok);
      });
      opts.onResult?.(puzzle, ok);
      const after = store.state.rating.value;
      const delta = after - before;
      showExplanation(ok, opts.guided ? undefined : `Seu rating: ${after} (${delta >= 0 ? '+' : ''}${delta})`);
    };

    function showExplanation(ok: boolean, ratingText?: string): void {
      const lesson = LESSONS[themeOf];
      explain.hidden = false;
      explain.replaceChildren();
      append(explain, [
        h('p', {}, h('strong', {}, `${t(`theme.${themeOf}`)}: `), lesson?.pattern ?? ''),
        lesson ? h('p', { class: 'muted' }, h('strong', {}, 'Regra de ouro: '), lesson.rule) : null,
        ratingText ? h('p', { class: 'small' }, ratingText, ok ? '' : ' · este puzzle volta para revisão.') : null,
        h(
          'div',
          { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => replay() }, icon('play', 18), 'Ver o lance vencedor de novo'),
          lesson && !opts.guided ? h('a', { class: 'btn btn-quiet btn-sm', href: `#/taticas/${themeOf}/aula` }, icon('glossary', 18), `Mini-aula: ${t(`theme.${themeOf}`)}`) : null,
        ),
      ]);
    }

    /** Reproduz a solução animada, a partir da posição do puzzle. */
    function replay(): void {
      if (!board) return;
      const probe = new Chess(startFen);
      board.setMovable(undefined);
      board.setPosition(startFen, firstOpp ? [firstOpp.from, firstOpp.to] : undefined);
      board.showShapes([]);
      const moves = puzzle.moves.slice(1);
      let k = 0;
      const stepPlay = () => {
        if (!board || k >= moves.length) return;
        const mv = probe.move(uciToMove(moves[k]));
        const color: Color = mv.color === 'w' ? 'white' : 'black';
        board.apply(mv.lan, color);
        if (k === 0) board.showShapes([{ from: mv.from, to: mv.to, brush: 'green' }]);
        announce(`${sanToPt(mv.san)}`);
        k++;
        later(stepPlay, 900);
      };
      later(stepPlay, 400);
    }

    const engine = enginePanel(
      () => session.chess.fen(),
      () => board,
    );
    engine.el.hidden = true;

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
      icon('next', 18),
    );

    function expectedSan(): { san: string; from: Square; to: Square; piece: string } | undefined {
      const uci = session.expected;
      if (!uci) return undefined;
      const mv = new Chess(session.chess.fen()).move(uciToMove(uci));
      return { san: mv.san, from: mv.from, to: mv.to, piece: pieceWithArticle(mv.piece) };
    }

    const hintBtn = h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => hint() }, icon('hint', 18), t('tactics.hint'));
    function hint(): void {
      const e = expectedSan();
      if (!e || !board || session.done || recorded) return;
      hintLevel = Math.min(3, hintLevel + 1);
      session.usedHint = true;
      if (hintLevel === 1) {
        board.showShapes([{ from: e.from, brush: 'yellow' }]);
        say(`Dica: jogue com ${e.piece} de ${e.from}.`, 'info', true);
      } else if (hintLevel === 2) {
        board.showShapes([{ from: e.from, brush: 'yellow' }, { from: e.to, brush: 'yellow' }]);
        say(`Dica: a casa de destino é ${e.to}.`, 'info', true);
      } else {
        board.showShapes([{ from: e.from, to: e.to, brush: 'green' }]);
        say(`Resposta: ${sanToPt(e.san)}.`, 'info', true);
      }
      hintBtn.replaceChildren(icon('hint', 18), hintLevel < 3 ? `${t('tactics.hint')} ${hintLevel + 1}/3` : 'Sem mais dicas');
      hintBtn.disabled = hintLevel >= 3;
    }

    const solutionBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-quiet',
        onclick: () => {
          if (!board || session.done) return;
          const sans = session.solutionSan();
          solutionEl.textContent = t('tactics.solutionText', { moves: sans.map(sanToPt).join(' ') });
          record(false);
          board.setMovable(undefined);
          const stepSol = () => {
            if (!board || session.done) return showNext();
            const turn = session.chess.turn() === 'w' ? 'white' : 'black';
            const mv = session.playNext()!;
            board.apply(mv, turn);
            board.showShapes([{ from: mv.from, to: mv.to, brush: 'green' }]);
            later(stepSol, 900);
          };
          stepSol();
        },
      },
      icon('eye', 18),
      t('tactics.solution'),
    );

    const showNext = () => {
      engine.el.hidden = false;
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
        board.showShapes([{ from: move.from, to: move.to, brush: 'red' }]);
        say(t('tactics.wrong'), 'bad', true);
        return;
      }
      board.apply(move);
      board.showShapes([]);
      if (result === 'solved') {
        board.setMovable(undefined);
        say(t('tactics.solved'), 'ok', true);
        record(true);
        showNext();
        return;
      }
      say(t('tactics.correct'), 'ok');
      board.setMovable(undefined);
      later(() => {
        if (!board) return;
        board.apply(session.playNext()!, opp);
        board.setMovable(user);
        if (opts.guided) {
          const e = expectedSan();
          if (e) board.showShapes([{ from: e.from, brush: 'yellow' }]);
        }
      }, 600);
    };

    board = new Board({ fen: puzzle.fen, orientation: user, onMove, label: `${t('board.label')}. ${t('board.youPlay', { color: t(`color.${user}`) })}` });

    const n = opts.total ?? queue.length;
    const pos = (opts.offset ?? 0) + i + 1;
    const pct = Math.round(((pos - 1) / n) * 100);
    container.replaceChildren(
      h('div', { class: 'board-col' }, board.el),
      h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'panel-card' },
          h('div', { class: 'progress-line' }, h('span', {}, t('tactics.progress', { i: pos, n })), opts.guided ? null : h('span', {}, t('tactics.rating', { rating: puzzle.rating }))),
          h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Progresso', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('span', { style: `width:${pct}%` })),
          timerEl,
          feedback,
          solutionEl,
          explain,
          h('div', { class: 'btn-row' }, hintBtn, solutionBtn, nextBtn),
          engine.el,
        ),
        h(
          'details',
          { class: 'disclosure' },
          h('summary', {}, icon('info', 18), 'Sobre este puzzle'),
          h('p', { class: 'tags' }, ...puzzle.themes.filter(isTheme).map((th) => h('span', { class: 'tag' }, t(`theme.${th}`)))),
          h('p', { class: 'small' }, h('a', { href: `https://lichess.org/training/${puzzle.id}`, target: '_blank', rel: 'noopener' }, t('tactics.source', { id: puzzle.id }))),
        ),
      ),
    );

    unbind = bindKeys({
      ' ': () => hint(),
      f: () => board?.flip(),
      n: () => !nextBtn.hidden && nextBtn.click(),
      a: () => !engine.el.hidden && engine.run(),
    });

    // O adversário faz o primeiro lance; então é a vez do usuário.
    later(() => {
      if (!board) return;
      firstOpp = session.playNext()!;
      board.apply(firstOpp, opp);
      board.setMovable(user);
      say(t('tactics.yourMove', { color: t(`color.${user}`) }), 'info');
      // Posição de replay: depois do lance do adversário.
      startFen = session.chess.fen();
      if (opts.guided) {
        const e = expectedSan();
        if (e) {
          board.showShapes([{ from: e.from, brush: 'yellow' }]);
          say(`Exemplo guiado: o lance começa com o ${e.piece} destacado. ${LESSONS[themeOf]?.rule ?? ''}`, 'info');
        }
      }
      if (limit) {
        let left = limit;
        const paint = () => {
          timerEl.replaceChildren(icon('timer', 18), ` ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
          timerEl.classList.toggle('low', left <= 10);
        };
        paint();
        clock = window.setInterval(() => {
          left--;
          paint();
          if (left === 10) announce('Faltam 10 segundos.');
          if (left <= 0) {
            stopClock();
            if (!recorded && board) {
              say('Tempo esgotado!', 'bad', true);
              solutionBtn.click();
            }
          }
        }, 1000);
      }
    }, 500);
  }

  if (!queue.length) {
    container.append(h('div', { class: 'empty' }, h('p', {}, t('tactics.empty')), h('a', { class: 'btn', href: opts.backHref }, t('tactics.back'))));
  } else next();

  return () => {
    stopClock();
    unbind?.();
    timers.forEach((id) => clearTimeout(id));
    board?.destroy();
    board = undefined;
  };
}

/** Puzzles tirados de partidas de uma abertura do repertório (OpeningTags do Lichess). */
export const openingPuzzlesView: View = (root, [id]) => {
  const op = openingIndex(store.state.customOpenings).find((o) => o.id === id);
  const name = op?.name ?? id;
  return loading(root, t('tactics.openingTitle', { name }), async () => {
    const list = await loadOpeningPuzzles(id);
    const r = store.state.rating.value;
    // Primeiro os puzzles perto do nível, do mais fácil ao mais difícil; os resolvidos vão para o fim.
    const near = [...list].sort((a, b) => Math.abs(a.rating - r) - Math.abs(b.rating - r));
    const queue = [...near.filter((p) => !solvedOk(p.id)), ...near.filter((p) => solvedOk(p.id))];
    return { queue, opts: { backHref: `#/aberturas/${id}`, intro: t('tactics.openingIntro') } };
  });
};

/** Lista das aberturas que têm puzzles. */
export const openingPuzzleListView: View = (root) => {
  const counts = index.openings as Record<string, number>;
  const ops = openingIndex().filter((o) => counts[o.id]);
  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/taticas' }, icon('arrowLeft', 16), t('tactics.back'))),
    h('h1', {}, t('tactics.openingsTitle')),
    h('p', { class: 'lead' }, t('tactics.openingsIntro')),
    h(
      'ul',
      { class: 'grid', role: 'list' },
      ...ops.map((o) =>
        h('li', { class: 'card' }, h('h2', { class: 'h3' }, o.name), h('p', { class: 'muted small' }, t('tactics.count', { n: counts[o.id] })), h('div', { class: 'actions' }, h('a', { class: 'btn btn-sm', href: `#/taticas/abertura/${o.id}` }, icon('play', 18), t('home.start')))),
      ),
    ),
  );
};
