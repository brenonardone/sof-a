import { Chess, type Move } from 'chess.js';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { Board } from '../ui/board';
import { announce } from '../ui/announce';
import { replay } from '../ui/replay';
import { sanToPt } from '../core/moves';
import { playLine } from '../core/openings';
import { allMasters, findMaster } from '../core/masters';
import {
  eraLabel,
  fenAt,
  filterGames,
  GAME_ERAS,
  GAME_GROUPS,
  GAME_LEVELS,
  GAME_THEMES,
  gameIndex,
  groupLabel,
  guessPercent,
  guessPlies,
  guessPoints,
  levelLabel,
  loadGame,
  themeLabel,
  type GameFilter,
  type GameSummary,
  type StudyGame,
} from '../core/games';
import { skeleton } from '../ui/skeleton';
import type { Cleanup, View } from '../router';

const filter: GameFilter = {};

function favButton(g: GameSummary): HTMLButtonElement {
  const on = () => store.state.games.favorites.includes(g.id);
  const btn = h('button', { type: 'button', class: 'icon-btn fav', 'aria-pressed': String(on()), 'aria-label': `Favoritar ${g.white} x ${g.black}`, title: 'Favoritar' }, icon('star', 20));
  btn.onclick = () => {
    store.update((s) => {
      const f = s.games.favorites;
      s.games.favorites = f.includes(g.id) ? f.filter((x) => x !== g.id) : [...f, g.id];
    });
    btn.setAttribute('aria-pressed', String(on()));
    announce(on() ? 'Partida favoritada.' : 'Partida removida das favoritas.');
  };
  return btn;
}

function progressLine(id: string): HTMLElement | null {
  const p = store.state.games.progress[id];
  if (!p) return null;
  const parts = [p.seen ? 'Estudada' : null, p.quiz !== undefined ? `Quiz: ${p.quiz}/3` : null, p.guess !== undefined ? `Adivinhe: ${p.guess}%` : null].filter(Boolean);
  return parts.length ? h('p', { class: 'muted small game-progress' }, icon('check', 16), parts.join(' · ')) : null;
}

export const gamesListView: View = (root) => {
  const index = gameIndex();
  const fromMaster = new URLSearchParams(location.hash.split('?')[1] ?? '').get('mestre');
  if (fromMaster) filter.master = fromMaster;
  const fromOpening = new URLSearchParams(location.hash.split('?')[1] ?? '').get('abertura');
  if (fromOpening) filter.opening = fromOpening;
  const masters = allMasters().filter((m) => index.some((g) => g.masters.includes(m.slug)));
  const openings = [...new Map(index.filter((g) => g.opening.id).map((g) => [g.opening.id!, g.opening.family!])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const results = h('ul', { class: 'grid game-grid', role: 'list' });
  const status = h('p', { class: 'muted', role: 'status' });

  const select = (key: 'master' | 'opening' | 'theme' | 'era' | 'level' | 'group', label: string, options: [string, string][]) => {
    const id = `g-${key}`;
    const sel = h('select', { id, onchange: () => ((filter[key] = sel.value as never), render()) }, ...options.map(([v, l]) => h('option', { value: v, selected: (filter[key] ?? '') === v }, l)));
    return h('div', { class: 'field' }, h('label', { for: id }, label), sel);
  };
  const search = h('input', { type: 'search', id: 'g-query', placeholder: 'Ex.: Tal, 1972, Siciliana', value: filter.q ?? '', oninput: () => ((filter.q = search.value), render()) });
  const favOnly = h('input', { type: 'checkbox', id: 'g-fav', checked: !!filter.onlyFavorites, onchange: () => ((filter.onlyFavorites = favOnly.checked), render()) });

  function card(g: GameSummary): HTMLLIElement {
    const hid = `game-${g.id}`;
    return h(
      'li',
      { class: 'card game-card' },
      h('div', { class: 'card-head' }, h('h2', { id: hid, class: 'h3' }, `${g.white} x ${g.black}`), favButton(g)),
      h('p', { class: 'muted small' }, `${g.event} · ${g.year} · ${g.result}`),
      h(
        'p',
        { class: 'tags' },
        h('span', { class: 'tag tag-accent' }, themeLabel(g.theme)),
        h('span', { class: 'tag' }, levelLabel(g.level)),
        g.opening.family || g.opening.name ? h('span', { class: 'tag' }, g.opening.family ?? g.opening.name!) : null,
      ),
      h('p', {}, g.why),
      progressLine(g.id) ?? '',
      h(
        'div',
        { class: 'actions btn-row', role: 'group', 'aria-labelledby': hid },
        h('a', { class: 'btn btn-ghost btn-sm', href: `#/partidas/${g.id}`, 'aria-label': `Estudar: ${g.white} x ${g.black}` }, icon('play', 18), 'Estudar'),
        h('a', { class: 'btn btn-quiet btn-sm', href: `#/partidas/${g.id}/adivinhe`, 'aria-label': `Adivinhe o lance: ${g.white} x ${g.black}` }, icon('target', 18), 'Adivinhe o lance'),
      ),
    );
  }

  // Lista longa: os primeiros cartões entram já; o resto, em lotes curtos, sem travar a tela.
  let chunkTimer: number | undefined;
  function render(): void {
    const list = filterGames(index, { ...filter, favorites: store.state.games.favorites });
    status.textContent = list.length ? `${list.length} de ${index.length} partidas` : 'Nenhuma partida com esses filtros.';
    window.clearTimeout(chunkTimer);
    let at = Math.min(list.length, 18);
    results.replaceChildren(...list.slice(0, at).map(card));
    const more = (): void => {
      if (at >= list.length) return;
      results.append(...list.slice(at, at + 24).map(card));
      at += 24;
      chunkTimer = window.setTimeout(more, 16);
    };
    chunkTimer = window.setTimeout(more, 0);
  }


  const studied = Object.values(store.state.games.progress).filter((p) => p.seen).length;
  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/mestres' }, icon('arrowLeft', 16), 'Mestres')),
    h('h1', {}, 'Partidas comentadas'),
    h('p', { class: 'lead' }, `${index.length} partidas clássicas com contexto, momentos-chave, lições e quiz. Em "Adivinhe o lance", você joga pelo vencedor e ganha pontos por lance.`),
    h(
      'div',
      { class: 'btn-row' },
      h('a', { class: 'btn btn-ghost', href: '#/finais' }, icon('flag', 18), 'Finais essenciais'),
      studied ? h('span', { class: 'muted' }, `Você já estudou ${studied} ${studied === 1 ? 'partida' : 'partidas'}.`) : null,
    ),
    h(
      'search',
      { class: 'filters', 'aria-label': 'Filtrar partidas' },
      h('div', { class: 'field search-field' }, h('label', { for: 'g-query' }, 'Buscar'), h('div', { class: 'search' }, icon('search', 18), search)),
      select('master', 'Mestre', [['', 'Todos'], ...masters.map((m): [string, string] => [m.slug, m.name])]),
      select('opening', 'Abertura', [['', 'Todas'], ...openings]),
      select('theme', 'Tema', [['', 'Todos'], ...GAME_THEMES]),
      select('era', 'Época', [['', 'Todas'], ...GAME_ERAS]),
      select('level', 'Nível', [['', 'Todos'], ...GAME_LEVELS]),
      select('group', 'Coleção', [['', 'Todas'], ...GAME_GROUPS]),
      h('label', { class: 'check', for: 'g-fav' }, favOnly, 'Só favoritas'),
    ),
    status,
    results,
  );
  render();
  return () => window.clearTimeout(chunkTimer);
};

/** Carrega a partida (arquivo sob demanda) mostrando um esqueleto; depois desenha a tela. */
function withGame(root: HTMLElement, id: string, draw: (g: StudyGame) => Cleanup | void): Cleanup {
  const status = h('div', {}, skeleton({ board: true, lines: 3 }));
  root.append(status);
  let alive = true;
  let stop: Cleanup | void;
  const run = () => {
    status.replaceChildren(skeleton({ board: true, lines: 3 }));
    loadGame(id).then(
      (g) => {
        if (!alive) return;
        status.remove();
        if (!g) return notFound(root);
        stop = draw(g);
      },
      (err: unknown) => {
        if (!alive) return;
        console.error(err);
        status.replaceChildren(
          h('span', { class: 'field-error', role: 'alert' }, 'Não foi possível carregar a partida.'),
          ' ',
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: run }, icon('retry', 16), 'Tentar de novo'),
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

function notFound(root: HTMLElement): void {
  root.append(h('h1', {}, 'Partida não encontrada'), h('p', {}, 'Ela pode ter sido renomeada.'), h('a', { class: 'btn', href: '#/partidas' }, 'Ver todas as partidas'));
}

function saveProgress(id: string, fn: (p: { seen?: boolean; quiz?: number; guess?: number }) => void): void {
  store.update((s) => {
    const p = (s.games.progress[id] ??= {});
    fn(p);
  });
}

/** Mini-quiz de 3 posições ("qual lance o vencedor jogou?"). */
function quizCard(g: StudyGame): { el: HTMLElement; destroy: () => void } {
  const box = h('section', { class: 'card', 'aria-labelledby': 'gq-h' });
  let i = 0;
  let right = 0;
  let board: Board | undefined;
  function show(): void {
    board?.destroy();
    board = undefined;
    box.replaceChildren();
    if (i >= g.quiz.length) {
      saveProgress(g.id, (p) => (p.quiz = Math.max(p.quiz ?? 0, right)));
      append(box, [
        h('h2', { id: 'gq-h' }, 'Mini-quiz'),
        h('p', { class: 'feedback ok', role: 'status' }, `Você acertou ${right} de ${g.quiz.length}.`),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => ((i = 0), (right = 0), show()) }, icon('retry', 18), 'Refazer'),
      ]);
      return;
    }
    const q = g.quiz[i];
    const ply = (q.moveNo - 1) * 2 + (q.color === 'b' ? 1 : 0);
    const fen = fenAt(g, ply);
    board = new Board({ fen, orientation: q.color === 'w' ? 'white' : 'black', textInput: false, label: `Posição antes do lance ${q.moveNo}` });
    const fb = h('div', { role: 'status' });
    const buttons = q.options.map((opt, k) =>
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost quiz-option',
          onclick: () => {
            const ok = k === q.answer;
            if (ok) right++;
            buttons.forEach((b, j) => {
              b.disabled = true;
              if (j === q.answer) b.classList.add('right');
              else if (j === k) b.classList.add('wrong');
            });
            const mv = new Chess(fen).move(q.options[q.answer]);
            board?.showShapes([{ from: mv.from, to: mv.to, brush: 'green' }]);
            fb.replaceChildren(
              h('p', { class: `feedback ${ok ? 'ok' : 'bad'}` }, ok ? 'Certo! ' : `Não foi esse: o lance foi ${sanToPt(q.options[q.answer])}. `, q.explain),
              h('button', { type: 'button', class: 'btn', onclick: () => (i++, show()) }, i + 1 < g.quiz.length ? 'Próxima pergunta' : 'Ver resultado', icon('next', 18)),
            );
            announce(`${ok ? 'Certo' : 'Errado'}. ${q.explain}`);
            (fb.querySelector('button.btn') as HTMLButtonElement | null)?.focus();
          },
        },
        sanToPt(opt),
      ),
    );
    append(box, [
      h('h2', { id: 'gq-h' }, `Mini-quiz · ${i + 1} de ${g.quiz.length}`),
      h('p', { class: 'quiz-q' }, q.q),
      h('div', { class: 'quiz-board' }, board.el),
      h('div', { class: 'quiz-options', role: 'group', 'aria-label': 'Opções' }, ...buttons),
      fb,
    ]);
  }
  show();
  return { el: box, destroy: () => board?.destroy() };
}

function header(g: StudyGame, back: string, backLabel: string): HTMLElement[] {
  return [
    h('p', { class: 'crumbs' }, h('a', { href: back }, icon('arrowLeft', 16), backLabel)),
    h('div', { class: 'card-head' }, h('h1', {}, `${g.white} x ${g.black}`), favButton(g)),
    h('p', { class: 'muted' }, `${g.event}${g.round ? `, rodada ${g.round}` : ''} · ${g.site} · ${g.year} · ${g.result}`),
  ];
}

export const gameStudyView: View = (root, [id]) => withGame(root, id, (g) => studyScreen(root, g));

function studyScreen(root: HTMLElement, g: StudyGame): Cleanup {
  const winnerWhite = g.result !== '0-1';
  const steps = playLine(g.pgn, g.id);
  const r = replay({
    steps,
    orientation: winnerWhite ? 'white' : 'black',
    label: `${g.white} x ${g.black}`,
    intro: g.why,
    onEnd: () => saveProgress(g.id, (p) => (p.seen = true)),
  });
  const quiz = quizCard(g);
  const masters = g.masters.map(findMaster).filter((m) => !!m);
  const keyList = h(
    'ol',
    { class: 'key-moments' },
    ...g.key.map((k) => {
      const st = steps[k];
      return h(
        'li',
        {},
        h('button', { type: 'button', class: 'linklike', onclick: () => (r.go(k + 1), r.el.querySelector<HTMLElement>('.board-col')?.scrollIntoView({ block: 'nearest' })) }, `${Math.floor(k / 2) + 1}.${k % 2 ? '..' : ''} ${sanToPt(st.san)}`),
        ' — ',
        (st.comment ?? '').split('. ')[0].replace(/\.$/, '') + '.',
      );
    }),
  );
  const op = g.opening;
  append(root, [
    ...header(g, '#/partidas', 'Partidas'),
    h(
      'p',
      { class: 'tags' },
      h('span', { class: 'tag tag-accent' }, themeLabel(g.theme)),
      h('span', { class: 'tag' }, levelLabel(g.level)),
      h('span', { class: 'tag' }, eraLabel(g.era)),
      h('span', { class: 'tag' }, groupLabel(g.group)),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'ctx-h' },
      h('h2', { id: 'ctx-h', class: 'h3' }, 'Contexto'),
      h('p', {}, g.context),
      h('p', {}, h('strong', {}, 'Por que é famosa: '), g.why),
      h(
        'p',
        {},
        h('strong', {}, 'Abertura: '),
        op.id ? h('a', { href: `#/aberturas/${op.id}` }, op.family!) : null,
        op.id && op.name ? ` (${op.eco} · ${op.name})` : op.name ? `${op.eco} · ${op.name}` : 'não identificada',
      ),
      masters.length ? h('p', {}, h('strong', {}, masters.length > 1 ? 'Mestres: ' : 'Mestre: '), ...masters.flatMap((m, k) => [k ? ', ' : '', h('a', { href: `#/mestres/${m!.slug}` }, m!.name)])) : null,
    ),
    r.el,
    h('p', { class: 'muted small' }, 'Avaliações do motor em peões, do ponto de vista das brancas: positivo favorece as brancas.'),
    g.key.length ? h('section', { class: 'card', 'aria-labelledby': 'km-h' }, h('h2', { id: 'km-h', class: 'h3' }, 'Momentos-chave'), keyList) : null,
    h('section', { class: 'card', 'aria-labelledby': 'les-h' }, h('h2', { id: 'les-h', class: 'h3' }, 'Lições'), h('ul', {}, ...g.lessons.map((l) => h('li', {}, l)))),
    g.quiz.length ? quiz.el : null,
    h(
      'div',
      { class: 'btn-row' },
      h('a', { class: 'btn btn-lg', href: `#/partidas/${g.id}/adivinhe` }, icon('target', 20), 'Adivinhe o lance'),
      h('a', { class: 'btn btn-ghost', href: '#/partidas' }, 'Outras partidas'),
    ),
    h('p', { class: 'muted small' }, `Fonte dos lances: ${g.source}. Comentários: Sofía, com apoio do Stockfish.`),
  ]);
  return () => {
    r.destroy();
    quiz.destroy();
  };
}

export const guessView: View = (root, [id]) => withGame(root, id, (g) => guessScreen(root, g));

function guessScreen(root: HTMLElement, g: StudyGame): Cleanup {
  const steps = playLine(g.pgn, g.id);
  const plies = guessPlies(g);
  const side = g.guess.side === 'w' ? 'white' : 'black';
  const winner = side === 'white' ? g.white : g.black;
  let k = 0;
  let points = 0;
  let tries = 0;
  let pending: number | undefined;
  const score = h('p', { class: 'score', 'aria-live': 'polite' });
  const fb = h('div', { class: 'comment', role: 'status' });
  const board = new Board({ fen: steps[plies[0]].fenBefore, orientation: side, movable: side, onMove, label: `Adivinhe o lance: você joga com ${side === 'white' ? 'as brancas' : 'as pretas'}` });
  const actions = h('div', { class: 'btn-row' });

  function paintScore(): void {
    score.textContent = `Lance ${Math.min(k + 1, plies.length)} de ${plies.length} · ${points} pontos · ${guessPercent(points, tries)}%`;
  }

  function prompt(): void {
    const ply = plies[k];
    const st = steps[ply];
    board.setPosition(st.fenBefore, ply > 0 ? ([steps[ply - 1].uci.slice(0, 2), steps[ply - 1].uci.slice(2, 4)] as never) : undefined);
    board.setMovable(side);
    const prev = steps[ply - 1];
    fb.replaceChildren(h('p', {}, prev ? `O adversário jogou ${Math.floor(prev.ply / 2) + 1}.${prev.ply % 2 ? '..' : ''} ${sanToPt(prev.san)}. ` : '', h('strong', {}, `O que ${winner} jogou?`)));
    actions.replaceChildren(h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => reveal(undefined) }, 'Mostrar o lance (0 ponto)'));
    paintScore();
  }

  function onMove(m: Move): void {
    reveal(m.san);
  }

  function reveal(san: string | undefined): void {
    const ply = plies[k];
    const st = steps[ply];
    const pts = san ? guessPoints(g, ply, san, st.san) : 0;
    points += pts;
    tries++;
    board.setMovable(undefined);
    board.setPosition(st.fenBefore);
    board.apply(st.uci, side);
    const shapes: { from: string; to: string; brush: 'green' | 'red' }[] = [{ from: st.uci.slice(0, 2), to: st.uci.slice(2, 4), brush: 'green' }];
    if (san && pts < 3) {
      const mv = new Chess(st.fenBefore).move(san);
      shapes.push({ from: mv.from, to: mv.to, brush: pts ? 'green' : 'red' });
    }
    board.showShapes(shapes);
    const msg = pts === 3 ? 'Igual à partida! +3' : pts === 1 ? `Bom lance, o motor também aprova. Na partida: ${sanToPt(st.san)}. +1` : `Na partida: ${sanToPt(st.san)}.`;
    fb.replaceChildren(h('p', { class: `feedback ${pts === 3 ? 'ok' : pts ? 'ok' : 'bad'}` }, msg), st.comment ? h('p', {}, st.comment) : '');
    announce(msg);
    paintScore();
    k++;
    if (k >= plies.length) return finish();
    actions.replaceChildren(h('button', { type: 'button', class: 'btn', onclick: next }, 'Continuar', icon('next', 18)));
    (actions.querySelector('button') as HTMLButtonElement).focus();
  }

  function next(): void {
    const reply = steps[plies[k] - 1];
    if (reply) {
      board.apply(reply.uci, side === 'white' ? 'black' : 'white');
      pending = window.setTimeout(prompt, 500);
    } else prompt();
  }

  function finish(): void {
    const pct = guessPercent(points, tries);
    saveProgress(g.id, (p) => (p.guess = Math.max(p.guess ?? 0, pct)));
    actions.replaceChildren(
      h('a', { class: 'btn', href: `#/partidas/${g.id}` }, 'Estudar a partida'),
      h('a', { class: 'btn btn-ghost', href: '#/partidas' }, 'Outras partidas'),
    );
    append(fb, [h('p', { class: 'feedback ok' }, `Fim! Você fez ${points} pontos (${pct}%). ${pct >= 60 ? 'Você pensa como um mestre.' : pct >= 35 ? 'Bom resultado: muitos lances de mestre são difíceis de achar.' : 'Continue: estudar partidas é o melhor treino de cálculo.'}`)]);
    announce(`Fim. ${points} pontos, ${pct}%.`);
  }

  root.append(
    ...header(g, `#/partidas/${g.id}`, 'Voltar à partida'),
    h('p', { class: 'lead' }, `Você joga com ${side === 'white' ? 'as brancas' : 'as pretas'} (${winner}). Lance igual ao da partida vale 3 pontos; outro lance que o motor considera bom vale 1.`),
    h('div', { class: 'trainer' }, h('div', { class: 'board-col' }, board.el), h('div', { class: 'panel' }, h('div', { class: 'panel-card' }, score, fb, actions))),
  );
  prompt();
  return () => {
    if (pending) clearTimeout(pending);
    board.destroy();
  };
}
