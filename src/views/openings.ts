import type { Move, Square } from 'chess.js';
import { t } from '../i18n';
import puzzleIndex from '../../data/puzzles/index.json';
import { playSound } from '../ui/sound';
import { confirmAction } from '../ui/confirm';
import { toast } from '../ui/toast';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { Board, type Color } from '../ui/board';
import { announce } from '../ui/announce';
import { icon } from '../ui/icons';
import { bindKeys } from '../ui/shortcuts';
import { enginePanel } from '../ui/engine-panel';
import { toDateStr } from '../core/dates';
import { sanToPt } from '../core/moves';
import { hintSquares, hintText, moveIdea, whyWrong } from '../core/explain';
import {
  cardKey,
  catalogName,
  countCards,
  customFromPgn,
  expectedMoves,
  filterOpenings,
  findOpening,
  findTransposition,
  getOpening,
  lineStart,
  loadCatalog,
  OpeningError,
  openingIndex,
  pathTo,
  pickOpponentMove,
  playLine,
  type Opening,
  type OpeningData,
  type OpeningFilter,
  type OpeningNode,
  type OpeningTrap,
  type TrainMode,
} from '../core/openings';
import { dueOpeningCards, recordOpeningMove } from '../core/stats';
import type { View } from '../router';

function moveLabel(node: { ply: number; san: string }): string {
  const n = Math.floor(node.ply / 2) + 1;
  return `${n}.${node.ply % 2 ? '..' : ''} ${sanToPt(node.san)}`;
}

const capitalize = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');
const custom = () => store.state.customOpenings;
const lastMoveOf = (n: { uci: string; ply: number }) => (n.ply >= 0 && n.uci ? ([n.uci.slice(0, 2), n.uci.slice(2, 4)] as [Square, Square]) : undefined);
const GROUP_LABEL: Record<string, string> = { e4: '1.e4', d4: '1.d4', flanco: 'Flanco' };

function remember(openingId: string, mode: 'learn' | 'train', line?: string): void {
  store.update((s) => {
    s.last = { openingId, mode, line, at: new Date().toISOString() };
  });
}

function favButton(op: OpeningData): HTMLButtonElement {
  const btn = h('button', { type: 'button', class: 'icon-btn fav-btn' });
  const paint = () => {
    const on = store.state.favorites.includes(op.id);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', `${on ? 'Remover dos' : 'Adicionar aos'} favoritos: ${op.name}`);
    btn.replaceChildren(icon('star', 20));
  };
  btn.addEventListener('click', () => {
    store.update((s) => {
      s.favorites = s.favorites.includes(op.id) ? s.favorites.filter((x) => x !== op.id) : [...s.favorites, op.id];
    });
    paint();
  });
  paint();
  return btn;
}

// ——— Lista: busca, filtros, favoritos, continuar ———

const filter: OpeningFilter = { query: '', side: '', level: '', group: '', onlyFavorites: false };

export const openingsListView: View = (root) => {
  const today = toDateStr();
  const cards = store.state.openingCards;
  const index = openingIndex(custom());
  // Montar todas as árvores de uma vez travava a tela (~1 s). Os contadores são calculados
  // depois, em fatias curtas; a lista aparece na hora.
  const counts = new Map<string, ReturnType<typeof countCards>>();
  const ids = new Set(index.map((o) => o.id));
  const totalDue = dueOpeningCards(store.state, today).filter((k) => ids.has(k.split('|')[0])).length;
  let alive = true;
  // Só monta a árvore das aberturas já começadas (com algum cartão); as outras não têm o que contar.
  const started = new Set(Object.keys(cards).map((k) => k.split('|')[0]));
  const pending = index.filter((o) => started.has(o.id));
  const fillCounts = () => {
    const until = performance.now() + 12;
    while (alive && pending.length && performance.now() < until) {
      const op = pending.shift()!;
      const c = countCards(getOpening(op), cards, today);
      counts.set(op.id, c);
      results.querySelector<HTMLElement>(`[data-count="${CSS.escape(op.id)}"]`)?.replaceWith(countLine(op, c));
    }
    if (alive && pending.length) window.setTimeout(fillCounts, 0);
  };
  window.setTimeout(fillCounts, 0);

  const results = h('ul', { class: 'grid op-grid', role: 'list' });
  const status = h('p', { class: 'muted', role: 'status' });

  const select = (key: 'side' | 'level' | 'group', label: string, options: [string, string][]) => {
    const id = `f-${key}`;
    const sel = h('select', { id, onchange: () => ((filter[key] = sel.value as never), render()) }, ...options.map(([v, l]) => h('option', { value: v, selected: filter[key] === v }, l)));
    return h('div', { class: 'field' }, h('label', { for: id }, label), sel);
  };
  const search = h('input', {
    type: 'search',
    id: 'f-query',
    placeholder: 'Ex.: Najdorf, C50',
    value: filter.query ?? '',
    oninput: () => ((filter.query = search.value), render()),
  });
  const favOnly = h('input', { type: 'checkbox', id: 'f-fav', checked: !!filter.onlyFavorites, onchange: () => ((filter.onlyFavorites = favOnly.checked), render()) });

  function countLine(op: OpeningData, c: ReturnType<typeof countCards> | undefined): HTMLElement {
    const pct = c?.total ? Math.round((c.learned / c.total) * 100) : 0;
    return h(
      'div',
      { class: 'op-count', 'data-count': c || !started.has(op.id) ? undefined : op.id },
      h(
        'p',
        { class: 'muted small' },
        c
          ? `${op.lines.length} variantes · ${c.learned}/${c.total} posições aprendidas${c.due ? ` · ${t('openings.due', { n: c.due })}` : ''}`
          : `${op.lines.length} variantes${started.has(op.id) ? '' : ` · ${t('openings.notStarted')}`}`,
      ),
      h('div', { class: 'meter', role: 'progressbar', 'aria-label': `Progresso em ${op.name}`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('span', { style: `width:${pct}%` })),
    );
  }

  function card(op: OpeningData): HTMLLIElement {
    const c = counts.get(op.id);
    const hid = `op-${op.id}`;
    return h(
      'li',
      { class: 'card op-card' },
      h('div', { class: 'card-head' }, h('h2', { id: hid }, op.name), favButton(op)),
      h(
        'p',
        { class: 'tags' },
        h('span', { class: 'tag' }, op.eco),
        h('span', { class: 'tag' }, GROUP_LABEL[op.group]),
        h('span', { class: 'tag tag-accent' }, t('openings.play', { color: t(`color.${op.side}`) })),
        h('span', { class: 'tag' }, t(`level.${op.level}`)),
      ),
      h('p', {}, op.idea),
      countLine(op, c),
      h(
        'div',
        { class: 'actions btn-row', role: 'group', 'aria-labelledby': hid },
        h('a', { class: 'btn btn-ghost', href: `#/aberturas/${op.id}/aprender`, 'aria-label': `${t('openings.learn')}: ${op.name}` }, icon('glossary', 18), t('openings.learn')),
        h('a', { class: 'btn', href: `#/aberturas/${op.id}/treinar`, 'aria-label': `${t('openings.train')}: ${op.name}` }, icon('target', 18), t('openings.train')),
      ),
    );
  }

  function render(): void {
    const list = filterOpenings(index, { ...filter, favorites: store.state.favorites });
    status.textContent = list.length ? `${list.length} de ${index.length} aberturas` : 'Nenhuma abertura com esses filtros.';
    results.replaceChildren(...list.map(card));
  }

  const last = store.state.last;
  const lastOp = last && index.find((o) => o.id === last.openingId);

  root.append(
    h('h1', {}, t('openings.title')),
    h('p', { class: 'lead' }, t('openings.intro')),
    h(
      'div',
      { class: 'btn-row' },
      lastOp
        ? h(
            'a',
            { class: 'btn btn-lg', href: `#/aberturas/${lastOp.id}/${last!.mode === 'train' ? 'treinar' : 'aprender'}${last!.line ? `?linha=${encodeURIComponent(last!.line)}` : ''}` },
            icon('play', 20),
            `Continuar: ${lastOp.name}${last!.line ? ` — ${last!.line}` : ''}`,
          )
        : null,
      totalDue ? h('a', { class: 'btn btn-ghost', href: '#/aberturas/revisar' }, icon('refresh', 18), `${t('openings.reviewAll')} (${totalDue})`) : null,
      h('a', { class: 'btn btn-quiet', href: '#/aberturas/importar' }, icon('upload', 18), 'Importar PGN'),
    ),
    h(
      'search',
      { class: 'filters', 'aria-label': 'Filtrar aberturas' },
      h('div', { class: 'field search-field' }, h('label', { for: 'f-query' }, 'Buscar'), h('div', { class: 'search' }, icon('search', 18), search)),
      select('side', 'Cor', [['', 'Brancas e pretas'], ['white', 'Brancas'], ['black', 'Pretas']]),
      select('level', 'Nível', [['', 'Todos'], ['iniciante', 'Iniciante'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado']]),
      select('group', 'Família', [['', 'Todas'], ['e4', '1.e4'], ['d4', '1.d4'], ['flanco', 'Flanco']]),
      h('label', { class: 'check', for: 'f-fav' }, favOnly, 'Só favoritas'),
    ),
    status,
    results,
  );
  render();
  return () => {
    alive = false;
  };
};

export const openingsReviewView: View = (root) => {
  const today = toDateStr();
  const best = openingIndex(custom())
    .map((op) => ({ op, due: countCards(getOpening(op), store.state.openingCards, today).due }))
    .filter((x) => x.due > 0)
    .sort((a, b) => b.due - a.due)[0];
  if (best) {
    location.replace(`#/aberturas/${best.op.id}/treinar`);
    return;
  }
  root.append(
    h('h1', {}, t('home.reviewOpenings')),
    h('div', { class: 'empty' }, h('p', {}, t('openings.nothingDue')), h('a', { class: 'btn', href: '#/aberturas' }, t('openings.back'))),
  );
};

function notFound(root: HTMLElement): void {
  root.append(h('h1', {}, t('openings.title')), h('p', {}, 'Abertura não encontrada.'), h('a', { class: 'btn', href: '#/aberturas' }, t('openings.back')));
}

function queryParam(name: string): string | undefined {
  const q = location.hash.split('?')[1];
  return q ? (new URLSearchParams(q).get(name) ?? undefined) : undefined;
}

function infoBlocks(op: Opening): HTMLElement {
  return h(
    'div',
    { class: 'info-blocks' },
    op.plan.length ? h('details', { class: 'disclosure' }, h('summary', {}, icon('target', 18), 'Plano de jogo'), h('ul', {}, ...op.plan.map((p) => h('li', {}, p)))) : null,
    op.mistakes.length ? h('details', { class: 'disclosure' }, h('summary', {}, icon('info', 18), 'Erros comuns'), h('ul', {}, ...op.mistakes.map((p) => h('li', {}, p)))) : null,
    op.structure ? h('details', { class: 'disclosure' }, h('summary', {}, icon('layers', 18), t('openings.structure')), h('p', {}, op.structure)) : null,
    op.planOther?.length
      ? h('details', { class: 'disclosure' }, h('summary', {}, icon('swords', 18), t(op.side === 'white' ? 'openings.planBlack' : 'openings.planWhite')), h('ul', {}, ...op.planOther.map((p) => h('li', {}, p))))
      : null,
  );
}

// ——— Aprender ———

/** Modo Aprender: percorre a árvore lance a lance, com explicações, setas e armadilhas. */
export const learnView: View = (root, [id]) => {
  const op = findOpening(id, custom());
  if (!op) return notFound(root);
  let node: OpeningNode = op.root;
  let trap: { data: OpeningTrap; steps: ReturnType<typeof playLine>; i: number } | undefined;
  let catalog: Awaited<ReturnType<typeof loadCatalog>> | undefined;

  const title = h('h1', {}, `${op.name}`);
  const comment = h('div', { class: 'comment', 'aria-live': 'polite' });
  const ecoName = h('p', { class: 'muted small eco-name' });
  const moveList = h('ol', { class: 'move-list', 'aria-label': t('openings.moves') });
  const controls = h('div', { class: 'btn-row board-nav' });
  const choicesLabel = h('p', { id: 'choices-label', class: 'small' }, t('openings.choose'));
  const choices = h('div', { class: 'choices', role: 'group', 'aria-labelledby': 'choices-label' });
  const trapBox = h('div', { class: 'trap-box' });

  const board = new Board({
    fen: op.root.fenAfter,
    orientation: op.side,
    onMove: (move: Move) => {
      if (trap) return board.sync();
      const child = node.children.find((c) => c.san === move.san) ?? findTransposition(op, board.chess.fen());
      if (child) goTo(child, true);
      else {
        board.sync();
        announce(t('openings.trainWrong', { move: node.children.map((c) => sanToPt(c.san)).join(' / ') || '—' }), { assertive: true });
      }
    },
  });

  // O nome do catálogo ECO é um detalhe opcional: carrega depois da tela pronta e, se falhar,
  // a tela funciona normalmente.
  const catalogTimer = window.setTimeout(() => {
    loadCatalog().then(
      (c) => {
        catalog = c;
        refresh();
      },
      () => undefined,
    );
  }, 600);

  function goTo(target: OpeningNode, animate = false): void {
    const isChild = node.children.includes(target);
    node = target;
    if (animate && isChild) board.apply(target.uci);
    else board.setPosition(node.fenAfter, lastMoveOf(node));
    refresh();
    if (node.comment) announce(node.comment);
  }

  function nav(prev: () => void, start: () => void, next: () => void, canPrev: boolean, canNext: boolean): void {
    controls.replaceChildren(
      h('button', { type: 'button', class: 'btn btn-ghost', disabled: !canPrev, onclick: start, 'aria-label': t('openings.start') }, icon('first', 20)),
      h('button', { type: 'button', class: 'btn btn-ghost', disabled: !canPrev, onclick: prev, 'aria-label': t('openings.prev') }, icon('prev', 20)),
      h('button', { type: 'button', class: 'btn', disabled: !canNext, onclick: next }, t('openings.next'), icon('next', 20)),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => board.flip(), 'aria-label': 'Virar tabuleiro (F)' }, icon('flip', 20)),
    );
  }

  function refresh(): void {
    if (trap) return refreshTrap();
    const turn: Color = board.chess.turn() === 'w' ? 'white' : 'black';
    board.setMovable(node.children.length ? turn : undefined);
    board.showShapes((node.shapes ?? []).map((s) => ({ from: s.orig, to: s.dest, brush: s.brush })));
    title.textContent = op!.name;

    if (node.ply < 0) comment.replaceChildren(h('strong', {}, 'Ideia: '), op!.idea);
    else {
      const auto = !node.comment ? moveIdea(node.fenBefore, node.san) : '';
      comment.replaceChildren(h('strong', {}, `${moveLabel(node)} `), node.comment ?? auto);
      if (!node.children.length) comment.append(h('span', { class: 'auto' }, t('openings.endOfLine')));
    }
    const path = pathTo(node);
    const hit = catalog && path.length ? catalogName(catalog, path.map((n) => n.san)) : undefined;
    ecoName.textContent = hit ? `Catálogo ECO: ${hit.eco} · ${hit.name}` : '';

    moveList.replaceChildren(
      ...path.map((n) => h('li', { 'aria-current': n === node ? 'step' : null }, h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), goTo(n)) }, moveLabel(n)))),
    );
    nav(
      () => node.parent && goTo(node.parent),
      () => goTo(op!.root),
      () => node.children[0] && goTo(node.children[0], true),
      node.ply >= 0,
      node.children.length > 0,
    );

    choicesLabel.hidden = node.children.length < 2;
    choices.replaceChildren(
      ...(node.children.length > 1
        ? node.children.map((c) => h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => goTo(c, true) }, h('span', { class: 'choice-san' }, moveLabel(c)), h('small', { class: 'muted' }, c.lines.join(', '))))
        : []),
    );
    const line = node.lines.length === 1 ? node.lines[0] : undefined;
    if (node.ply >= 0) remember(op!.id, 'learn', line);
  }

  // Armadilhas: percorre o PGN da armadilha com setas e comentários.
  function openTrap(data: OpeningTrap): void {
    trap = { data, steps: playLine(data.pgn, data.name), i: 0 };
    board.setOrientation(data.side);
    board.setPosition(trap.steps[0].fenBefore);
    refreshTrap();
    announce(`Armadilha: ${data.name}. ${data.summary}`);
  }
  function closeTrap(): void {
    trap = undefined;
    board.setOrientation(op!.side);
    board.setPosition(node.fenAfter, lastMoveOf(node));
    refresh();
  }
  function refreshTrap(): void {
    const tr = trap!;
    const step = tr.i > 0 ? tr.steps[tr.i - 1] : undefined;
    board.setMovable(undefined);
    board.showShapes((step?.shapes ?? []).map((s) => ({ from: s.orig, to: s.dest, brush: s.brush })));
    title.textContent = `${op!.name}: ${tr.data.name}`;
    comment.replaceChildren(h('strong', {}, step ? `${moveLabel(step)} ` : 'Armadilha: '), step ? (step.comment ?? '') : tr.data.summary);
    ecoName.textContent = '';
    moveList.replaceChildren(...tr.steps.slice(0, tr.i).map((s) => h('li', {}, h('span', {}, moveLabel(s)))));
    const go = (i: number) => {
      const prev = tr.i;
      tr.i = i;
      const st = tr.steps[i - 1];
      if (i === prev + 1 && st) board.apply(st.uci);
      else board.setPosition(st ? st.fenAfter : tr.steps[0].fenBefore, st ? lastMoveOf(st) : undefined);
      refreshTrap();
      const now = tr.steps[i - 1];
      if (now) announce(`${moveLabel(now)}. ${now.comment ?? ''}`);
    };
    nav(() => go(tr.i - 1), () => go(0), () => go(tr.i + 1), tr.i > 0, tr.i < tr.steps.length);
    choicesLabel.hidden = true;
    choices.replaceChildren(h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: closeTrap }, icon('close', 18), 'Sair da armadilha'));
  }

  const lineSelect = h(
    'select',
    {
      id: 'line-select',
      onchange: () => {
        const target = lineSelect.value ? lineStart(op, lineSelect.value) : op.root;
        if (trap) trap = undefined;
        if (target) goTo(target);
      },
    },
    h('option', { value: '' }, 'Início da abertura'),
    ...op.lines.map((l) => h('option', { value: l.name }, l.name)),
  );

  const traps = op.traps ?? [];
  const nPuzzles = (puzzleIndex.openings as Record<string, number>)[op.id] ?? 0;
  append(trapBox, [
    nPuzzles
      ? h(
          'div',
          { class: 'panel-card' },
          h('h2', { class: 'h3' }, icon('tactics', 18), t('openings.puzzles')),
          h('p', { class: 'small' }, t('openings.puzzlesDesc', { n: nPuzzles })),
          h('a', { class: 'btn btn-ghost btn-sm', href: `#/taticas/abertura/${op.id}` }, icon('play', 18), t('openings.puzzlesGo')),
        )
      : null,
    traps.length
      ? h(
          'div',
          { class: 'panel-card' },
          h('h2', { class: 'h3' }, icon('flame', 18), 'Armadilhas famosas'),
          h(
            'ul',
            { class: 'plain' },
            ...traps.map((tr) =>
              h('li', {}, h('p', {}, h('strong', {}, tr.name), ` — ${tr.summary}`), h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => openTrap(tr) }, icon('eye', 18), 'Ver armadilha')),
            ),
          ),
        )
      : null,
  ]);

  const engine = enginePanel(
    () => board.chess.fen(),
    () => board,
  );

  const unbind = bindKeys({
    a: () => engine.run(),
    arrowright: () => controls.querySelector<HTMLButtonElement>('button.btn:not(.btn-ghost):not(.btn-quiet)')?.click(),
    arrowleft: () => (controls.querySelectorAll<HTMLButtonElement>('button')[1] as HTMLButtonElement | undefined)?.click(),
    home: () => controls.querySelector<HTMLButtonElement>('button')?.click(),
    f: () => board.flip(),
  });

  const initial = queryParam('linha');
  const related = h('div', { class: 'panel-card related', hidden: true });
  if (!op.custom) void fillRelated(related, op.id);
  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/aberturas' }, icon('arrowLeft', 16), t('openings.back'))),
    title,
    h(
      'div',
      { class: 'trainer' },
      h('div', { class: 'board-col' }, board.el, controls, engine.el),
      h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'panel-card' },
          h('p', { class: 'tags' }, h('span', { class: 'tag' }, op.eco), h('span', { class: 'tag tag-accent' }, t('openings.play', { color: t(`color.${op.side}`) })), h('span', { class: 'tag' }, t(`level.${op.level}`))),
          comment,
          ecoName,
          choicesLabel,
          choices,
          h('div', { class: 'field' }, h('label', { for: 'line-select' }, 'Ir para a variante'), lineSelect),
          h('h2', { class: 'h3' }, t('openings.moves')),
          moveList,
        ),
        infoBlocks(op),
        trapBox,
        related,
        h(
          'div',
          { class: 'btn-row' },
          h('a', { class: 'btn', href: `#/aberturas/${op.id}/treinar${lineSelect.value ? `?linha=${encodeURIComponent(lineSelect.value)}` : ''}` }, icon('target', 18), t('openings.train')),
        ),
      ),
    ),
  );
  if (initial && op.lines.some((l) => l.name === initial)) {
    lineSelect.value = initial;
    const target = lineStart(op, initial);
    if (target) goTo(target);
  } else refresh();
  return () => {
    window.clearTimeout(catalogTimer);
    unbind();
    board.destroy();
  };
};

/** Partidas e mestres ligados à abertura (carregados à parte, para não pesar a tela). */
async function fillRelated(box: HTMLElement, id: string): Promise<void> {
  try {
    const [{ gamesOfOpening }, { mastersOfOpening }] = await Promise.all([import('../core/games'), import('../core/masters')]);
    const games = gamesOfOpening(id);
    const masters = mastersOfOpening(id);
    if (!games.length && !masters.length) return;
    append(box, [
      h('h2', { class: 'h3' }, 'Quem joga esta abertura'),
      masters.length
        ? h('p', {}, h('span', { class: 'muted small' }, 'Mestres: '), ...masters.flatMap((m, k) => [k ? ', ' : '', h('a', { href: `#/mestres/${m.slug}` }, m.name)]))
        : null,
      games.length
        ? h(
            'ul',
            { class: 'plain related-games' },
            ...games.map((g) => h('li', {}, h('a', { href: `#/partidas/${g.id}` }, `${g.white} x ${g.black}`), h('span', { class: 'muted small' }, ` · ${g.year}`))),
          )
        : null,
      games.length ? h('a', { class: 'btn btn-ghost btn-sm', href: `#/partidas?abertura=${id}` }, icon('games', 16), 'Ver partidas desta abertura') : null,
    ]);
    box.hidden = false;
  } catch {
    // Sem a lista de partidas (ex.: offline antes do primeiro acesso), a tela segue sem este bloco.
  }
}

// ——— Treinar ———

const MODE_LABEL: Record<TrainMode, string> = { all: 'Todas as linhas', line: 'Uma linha', errors: 'Relâmpago (só erros)' };

/** Modo Treinar: o app joga o adversário e o usuário precisa achar os lances do repertório. */
export const trainView: View = (root, [id]) => {
  const op = findOpening(id, custom());
  if (!op) return notFound(root);
  const timers: number[] = [];
  const lado = queryParam('lado');
  let user: Color = lado === 'brancas' ? 'white' : lado === 'pretas' ? 'black' : op.side;
  let mode: TrainMode = 'all';
  let lineName: string | undefined = queryParam('linha');
  if (lineName && op.lines.some((l) => l.name === lineName)) mode = 'line';
  else lineName = op.lines[0].name;

  let node: OpeningNode = op.root;
  let mistakes = 0;
  let hintLevel = 0;
  let ok = 0;
  let total = 0;

  /** Opening "visto" pelo lado escolhido (as chaves dos cartões mudam ao treinar o outro lado). */
  const view = () => ({ ...op, side: user, id: user === op.side ? op.id : `${op.id}:${user}` });
  const isUserTurn = (n: OpeningNode) => n.children.length > 0 && (n.children[0].ply % 2 === 0) === (user === 'white');

  const feedback = h('p', { class: 'feedback info', role: 'status' });
  const explain = h('div', { class: 'explain', hidden: true });
  const comment = h('div', { class: 'comment' });
  const moveList = h('ol', { class: 'move-list', 'aria-label': t('openings.moves') });
  const progress = h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Progresso da linha', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('span', { style: 'width:0%' }));
  const hintBtn = h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => hint() }, icon('hint', 18), 'Dica');
  const showBtn = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => showAnswer() }, icon('eye', 18), t('openings.showAnswer'));
  const againBtn = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => restart() }, icon('retry', 18), t('openings.trainAgain'));

  const say = (text: string, kind: 'ok' | 'bad' | 'info', loud = false) => {
    feedback.className = `feedback ${kind}`;
    feedback.textContent = text;
    if (loud) announce(text, { assertive: true });
    if (kind === 'ok') playSound('correct');
    if (kind === 'bad') playSound('wrong');
  };

  const board = new Board({ fen: op.root.fenAfter, orientation: user, onMove: (m) => onMove(m) });

  const answers = () => expectedMoves(node, mode, lineName);
  const answerText = () => answers().map((c) => sanToPt(c.san)).join(' / ');

  function hint(): void {
    if (!isUserTurn(node)) return;
    hintLevel = Math.min(3, hintLevel + 1) as 1 | 2 | 3;
    const target = answers()[0];
    const lvl = hintLevel as 1 | 2 | 3;
    const sq = hintSquares(target.fenBefore, target.san, lvl);
    board.showShapes(lvl === 1 ? [{ from: sq.from, brush: 'yellow' }] : [{ from: sq.from, to: sq.to, brush: lvl === 3 ? 'green' : 'yellow' }]);
    say(hintText(target.fenBefore, target.san, lvl, sanToPt), 'info', true);
    if (lvl === 3) mistakes++;
    hintBtn.textContent = '';
    hintBtn.append(icon('hint', 18), lvl < 3 ? `Mais uma dica (${lvl}/3)` : 'Dica (3/3)');
    hintBtn.disabled = lvl >= 3;
  }

  function showAnswer(): void {
    if (!isUserTurn(node)) return;
    mistakes++;
    const list = answers();
    board.showShapes(list.map((c) => ({ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), brush: 'green' as const })));
    say(t('openings.trainWrong', { move: answerText() }), 'bad', true);
    explainRight(list[0]);
  }

  function explainRight(right: OpeningNode, wrong?: Move): void {
    explain.hidden = false;
    explain.replaceChildren();
    append(explain, [
      wrong ? h('p', {}, h('strong', {}, `Por que ${sanToPt(wrong.san)} não serve: `), whyWrong(right.fenBefore, wrong.san)) : null,
      h('p', {}, h('strong', {}, `Lance certo: ${sanToPt(right.san)}. `), right.comment ?? ''),
      h('p', { class: 'muted' }, h('strong', {}, 'Ideia: '), moveIdea(right.fenBefore, right.san)),
    ]);
  }

  function onMove(move: Move): void {
    const fen = board.chess.fen();
    let child = answers().find((c) => c.san === move.san);
    // Alternativa válida do repertório (outra continuação ou transposição).
    let alt = false;
    if (!child) {
      const any = node.children.find((c) => c.san === move.san) ?? findTransposition(op!, fen);
      if (any && any.ply === node.ply + 1) {
        child = any;
        alt = true;
      }
    }
    if (!child) {
      board.sync();
      mistakes++;
      const right = answers()[0];
      say(`Não é o lance do repertório. Jogue ${sanToPt(right.san)} para seguir.`, 'bad', true);
      board.showShapes([
        { from: move.from, to: move.to, brush: 'red' },
        { from: right.uci.slice(0, 2), to: right.uci.slice(2, 4), brush: 'green' },
      ]);
      explainRight(right, move);
      return;
    }
    const v = view();
    const key = cardKey(v.id, child.fenBefore);
    const firstTry = mistakes === 0;
    total++;
    if (firstTry && hintLevel === 0) ok++;
    store.update((s) => recordOpeningMove(s, toDateStr(), key, { correct: true, firstTry, usedHint: hintLevel > 0 }));
    node = child;
    board.apply(move);
    board.showShapes((child.shapes ?? []).map((s) => ({ from: s.orig, to: s.dest, brush: s.brush })));
    say(alt ? `Também está no repertório: ${sanToPt(child.san)} (${child.lines.join(', ')}).` : t('openings.trainCorrect', { move: sanToPt(child.san) }), 'ok');
    explain.hidden = true;
    comment.textContent = child.comment ?? moveIdea(child.fenBefore, child.san);
    refreshMoves();
    step();
  }

  function remaining(n: OpeningNode): number {
    let d = 0;
    for (let x: OpeningNode | undefined = n; x && x.children.length; x = expectedMoves(x, mode, lineName)[0]) d++;
    return d;
  }

  function step(): void {
    mistakes = 0;
    hintLevel = 0;
    hintBtn.disabled = false;
    hintBtn.replaceChildren(icon('hint', 18), 'Dica');
    const done = node.ply + 1;
    const pct = Math.round((done / (done + remaining(node))) * 100);
    progress.setAttribute('aria-valuenow', String(pct));
    (progress.firstElementChild as HTMLElement).style.width = `${pct}%`;
    const nextMoves = expectedMoves(node, mode, lineName);
    if (!nextMoves.length) {
      board.setMovable(undefined);
      say(t('openings.trainLineDone', { ok, n: total }), 'ok', true);
      hintBtn.hidden = true;
      showBtn.hidden = true;
      againBtn.hidden = false;
      againBtn.focus();
      return;
    }
    if (isUserTurn(node)) {
      board.setMovable(user);
      hintBtn.hidden = false;
      showBtn.hidden = false;
      return;
    }
    board.setMovable(undefined);
    const reply = pickOpponentMove(view(), node, store.state.openingCards, toDateStr(), Math.random, mode, lineName);
    if (!reply) return;
    timers.push(
      window.setTimeout(() => {
        node = reply;
        board.apply(reply.uci, other(user));
        board.showShapes([]);
        refreshMoves();
        say(`${capitalize(t(`color.${other(user)}`))}: ${sanToPt(reply.san)}. ${t('openings.trainYourMove')}`, 'info');
        comment.textContent = reply.comment ?? '';
        step();
      }, 550),
    );
  }

  function refreshMoves(): void {
    moveList.replaceChildren(...pathTo(node).map((n) => h('li', {}, h('span', {}, moveLabel(n)))));
  }

  function restart(): void {
    timers.forEach((x) => clearTimeout(x));
    node = op!.root;
    ok = 0;
    total = 0;
    againBtn.hidden = true;
    explain.hidden = true;
    comment.textContent = op!.idea;
    board.setOrientation(user);
    board.setPosition(op!.root.fenAfter);
    board.showShapes([]);
    refreshMoves();
    say(user === 'white' ? t('openings.trainYourMove') : 'O adversário começa…', 'info');
    remember(op!.id, 'train', mode === 'line' ? lineName : undefined);
    step();
    board.focus();
  }

  // Opções de treino
  const radios = <T extends string>(name: string, legend: string, opts: [T, string][], current: T, onChange: (v: T) => void) =>
    h(
      'fieldset',
      { class: 'field' },
      h('legend', {}, legend),
      h(
        'div',
        { class: 'segmented' },
        ...opts.flatMap(([v, l]) => {
          const idv = `${name}-${v}`;
          return [h('input', { type: 'radio', name, id: idv, value: v, checked: v === current, onchange: () => onChange(v) }), h('label', { for: idv }, l)];
        }),
      ),
    );
  const errorsExist = Object.entries(store.state.openingCards).some(([k, c]) => k.startsWith(`${op.id}|`) && c.lapses > 0);
  const lineSel = h(
    'select',
    { id: 'train-line', onchange: () => ((lineName = lineSel.value), mode === 'line' && restart()) },
    ...op.lines.map((l) => h('option', { value: l.name, selected: l.name === lineName }, l.name)),
  );
  const lineField = h('div', { class: 'field', hidden: mode !== 'line' }, h('label', { for: 'train-line' }, 'Linha'), lineSel);
  const options = h(
    'details',
    { class: 'disclosure train-options', open: mode === 'line' },
    h('summary', {}, icon('settings', 18), 'Opções de treino'),
    radios<TrainMode>('mode', 'Modo', (['all', 'line', ...(errorsExist ? ['errors'] : [])] as TrainMode[]).map((m) => [m, MODE_LABEL[m]]), mode, (v) => {
      mode = v;
      lineField.hidden = v !== 'line';
      restart();
    }),
    lineField,
    radios<Color>('color', 'Jogar de', [['white', 'Brancas'], ['black', 'Pretas']], user, (v) => {
      user = v;
      restart();
    }),
    errorsExist ? null : h('p', { class: 'muted small' }, 'O modo Relâmpago aparece quando houver posições em que você errou.'),
  );

  const unbind = bindKeys({ ' ': () => hint(), f: () => board.flip(), n: () => !againBtn.hidden && restart() });

  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/aberturas' }, icon('arrowLeft', 16), t('openings.back'))),
    h('h1', {}, `${op.name}: ${t('openings.train')}`),
    h(
      'div',
      { class: 'trainer' },
      h('div', { class: 'board-col' }, board.el),
      h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'panel-card' },
          progress,
          feedback,
          explain,
          comment,
          h('div', { class: 'btn-row' }, hintBtn, showBtn, againBtn),
          h('h2', { class: 'h3' }, t('openings.moves')),
          moveList,
        ),
        options,
        h('div', { class: 'btn-row' }, h('a', { class: 'btn btn-ghost', href: `#/aberturas/${op.id}/aprender` }, icon('glossary', 18), t('openings.learn'))),
      ),
    ),
  );
  restart();
  return () => {
    unbind();
    timers.forEach((x) => clearTimeout(x));
    board.destroy();
  };
};

// ——— Importar PGN ———

export const importPgnView: View = (root) => {
  const name = h('input', { type: 'text', id: 'pgn-name', placeholder: 'Ex.: Minha linha contra a Siciliana', autocomplete: 'off' });
  const pgn = h('textarea', { id: 'pgn-text', placeholder: '1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 Nf6', spellcheck: 'false' });
  const err = h('p', { class: 'feedback bad', role: 'alert', hidden: true });
  let side: Color = 'white';
  const list = h('ul', { class: 'plain' });

  function renderList(): void {
    const mine = store.state.customOpenings;
    list.replaceChildren(
      ...(mine.length
        ? mine.map((o) =>
            h(
              'li',
              { class: 'row-item' },
              h('span', {}, h('strong', {}, o.name), ` · ${t(`color.${o.side}`)}`),
              h(
                'span',
                { class: 'btn-row' },
                h('a', { class: 'btn btn-sm', href: `#/aberturas/${o.id}/treinar` }, t('openings.train')),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'btn btn-quiet btn-sm',
                    'aria-label': `Apagar ${o.name}`,
                    onclick: async () => {
                      const ok = await confirmAction({ title: t('openings.deleteTitle'), message: t('openings.deleteText', { name: o.name }), confirm: t('openings.deleteDo'), danger: true });
                      if (!ok) return;
                      const index = store.state.customOpenings.findIndex((x) => x.id === o.id);
                      store.update((s) => {
                        s.customOpenings = s.customOpenings.filter((x) => x.id !== o.id);
                      });
                      renderList();
                      toast(t('openings.deleted', { name: o.name }), {
                        action: {
                          label: t('common.undo'),
                          run: () => {
                            store.update((s) => s.customOpenings.splice(Math.max(0, index), 0, o));
                            renderList();
                          },
                        },
                      });
                    },
                  },
                  icon('trash', 18),
                ),
              ),
            ),
          )
        : [h('li', { class: 'muted' }, 'Você ainda não importou nenhuma linha.')]),
    );
  }

  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/aberturas' }, icon('arrowLeft', 16), t('openings.back'))),
    h('h1', {}, 'Importar PGN'),
    h('p', { class: 'lead' }, 'Cole uma linha sua (de um livro, de uma partida ou do seu repertório) para treinar com repetição espaçada.'),
    h(
      'form',
      {
        class: 'panel-card stack',
        onsubmit: (e: Event) => {
          e.preventDefault();
          try {
            const data = customFromPgn(name.value.trim(), pgn.value, side);
            store.update((s) => {
              s.customOpenings = [...s.customOpenings, data];
            });
            location.hash = `#/aberturas/${data.id}/treinar`;
          } catch (e2) {
            err.hidden = false;
            err.textContent = e2 instanceof OpeningError ? e2.message : 'Não consegui ler esse PGN.';
            pgn.setAttribute('aria-invalid', 'true');
            pgn.focus();
          }
        },
      },
      h('div', { class: 'field' }, h('label', { for: 'pgn-name' }, 'Nome'), name),
      h('div', { class: 'field' }, h('label', { for: 'pgn-text' }, 'Lances (PGN)'), pgn),
      h(
        'fieldset',
        { class: 'field' },
        h('legend', {}, 'Você joga de'),
        h(
          'div',
          { class: 'segmented' },
          h('input', { type: 'radio', name: 'pgn-side', id: 'pgn-w', checked: true, onchange: () => (side = 'white') }),
          h('label', { for: 'pgn-w' }, 'Brancas'),
          h('input', { type: 'radio', name: 'pgn-side', id: 'pgn-b', onchange: () => (side = 'black') }),
          h('label', { for: 'pgn-b' }, 'Pretas'),
        ),
      ),
      err,
      h('div', { class: 'btn-row' }, h('button', { type: 'submit', class: 'btn' }, icon('plus', 18), 'Salvar e treinar')),
    ),
    h('h2', {}, 'Minhas linhas'),
    list,
  );
  renderList();
};
