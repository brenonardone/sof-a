import { Chess } from 'chess.js';
import { store } from '../state';
import { append, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { Board } from '../ui/board';
import { announce } from '../ui/announce';
import { replay } from '../ui/replay';
import { sanToPt } from '../core/moves';
import { openingIndex, playLine } from '../core/openings';
import { gamesOfMaster } from '../core/games';
import { allMasters, closestMasters, ERAS, findMaster, initials, lifespan, quizPosition, scoreAnswers, STYLES, styleOf, suggestTrail, type Master, type QuizItem, type StyleQuestion } from '../core/masters';
import styleQuiz from '../../data/style-quiz.json';
import type { View } from '../router';

const STYLE_TEXT: Record<string, string> = {
  Tático: 'Você gosta de golpes, ataques e combinações. Treine cálculo e padrões táticos todos os dias.',
  Posicional: 'Você gosta de planos, estruturas e pequenas vantagens. Estude estruturas de peões e finais.',
  Universal: 'Você se adapta a qualquer posição. Mantenha o equilíbrio entre táticas, planos e finais.',
  Dinâmico: 'Você busca iniciativa e desequilíbrio. Estude aberturas ativas e ataques com roques opostos.',
  'Defensivo/Prático': 'Você joga seguro e aproveita os erros do adversário. Estude defesa, profilaxia e finais.',
};

function avatar(m: Master, large = false): HTMLElement {
  if (m.photo) return h('img', { class: `avatar${large ? ' avatar-lg' : ''}`, src: m.photo.src, alt: '', loading: 'lazy' });
  return h('span', { class: `avatar${large ? ' avatar-lg' : ''}`, 'aria-hidden': 'true' }, initials(m.name));
}

const styleBadge = (s: string) => h('span', { class: 'style-badge' }, s);

// ——— Lista ———

const filter = { era: '', style: '' };

export const mastersListView: View = (root) => {
  const all = allMasters();
  const list = h('div', { class: 'masters-sections' });
  const status = h('p', { class: 'muted', role: 'status' });

  function render(): void {
    const shown = all.filter((m) => (!filter.era || m.era === filter.era) && (!filter.style || m.style === filter.style));
    status.textContent = `${shown.length} de ${all.length} mestres`;
    list.replaceChildren(
      ...ERAS.filter(([e]) => shown.some((m) => m.era === e)).map(([e, label]) =>
        h(
          'section',
          { 'aria-labelledby': `era-${e}` },
          h('h2', { id: `era-${e}` }, label),
          h(
            'ul',
            { class: 'grid', role: 'list' },
            ...shown
              .filter((m) => m.era === e)
              .map((m) =>
                h(
                  'li',
                  { class: 'card card-link person-card' },
                  h('div', { class: 'person' }, avatar(m), h('div', {}, h('h3', {}, h('a', { href: `#/mestres/${m.slug}`, class: 'stretched' }, m.name)), h('p', { class: 'muted small' }, `${m.country} · ${lifespan(m)}`))),
                  h('p', {}, styleBadge(m.style)),
                  h('p', { class: 'small' }, m.summary[0]),
                ),
              ),
          ),
        ),
      ),
    );
  }

  const sel = (key: 'era' | 'style', label: string, opts: [string, string][]) => {
    const s = h('select', { id: `m-${key}`, onchange: () => ((filter[key] = s.value), render()) }, ...opts.map(([v, l]) => h('option', { value: v, selected: filter[key] === v }, l)));
    return h('div', { class: 'field' }, h('label', { for: `m-${key}` }, label), s);
  };

  const saved = store.state.masters.style;
  root.append(
    h('h1', {}, 'Grandes Mestres'),
    h('p', { class: 'lead' }, 'Conheça estilos, aberturas favoritas e partidas famosas. Depois, treine no estilo de quem você admira.'),
    h(
      'ul',
      { class: 'link-list' },
      ...([
        ['#/estilo', saved ? 'Refazer o quiz de estilo' : 'Descubra seu estilo', saved ? `Seu último resultado: ${saved}. Refaça quando quiser.` : '15 perguntas rápidas para descobrir com qual mestre você mais se parece.'],
        ['#/partidas', 'Partidas comentadas', 'Partidas clássicas com contexto, momentos-chave, quiz e o modo "Adivinhe o lance".'],
        ['#/finais', 'Finais essenciais', 'Lucena, Philidor, oposição, regra do quadrado e outros finais, jogando contra o motor.'],
      ] as const).map(([href, title, desc]) =>
        h('li', {}, h('a', { href }, h('span', { class: 'link-text' }, h('strong', {}, title), h('span', { class: 'muted small' }, desc)), icon('next', 18))),
      ),
    ),
    h(
      'search',
      { class: 'filters', 'aria-label': 'Filtrar mestres' },
      sel('era', 'Época', [['', 'Todas'], ...ERAS]),
      sel('style', 'Estilo', [['', 'Todos'], ...STYLES.map((s) => [s, s] as [string, string])]),
    ),
    status,
    list,
  );
  render();
};

// ——— Página do mestre ———

function quizBlock(m: Master): { el: HTMLElement; destroy: () => void } {
  const box = h('section', { class: 'card', 'aria-labelledby': 'quiz-h' });
  let i = 0;
  let right = 0;
  let board: Board | undefined;

  function show(): void {
    board?.destroy();
    board = undefined;
    box.replaceChildren();
    if (i >= m.quiz.length) {
      store.update((s) => (s.masters.quiz[m.slug] = Math.max(s.masters.quiz[m.slug] ?? 0, right)));
      append(box, [
        h('h2', { id: 'quiz-h' }, 'Mini-quiz'),
        h('p', { class: 'feedback ok', role: 'status' }, `Você acertou ${right} de ${m.quiz.length}.`),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => ((i = 0), (right = 0), show()) }, icon('retry', 18), 'Refazer'),
      ]);
      return;
    }
    const q: QuizItem = m.quiz[i];
    const fb = h('div', { role: 'status' });
    let fen: string | undefined;
    if (q.type === 'position') {
      const g = m.games.find((x) => x.id === q.game)!;
      fen = quizPosition(g, q.moveNo, q.color).fen;
      board = new Board({ fen, orientation: q.color === 'w' ? 'white' : 'black', textInput: false, label: `Posição da partida ${g.white} x ${g.black}` });
    }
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
            if (fen && board) {
              const mv = new Chess(fen).move(q.options[q.answer]);
              board.showShapes([{ from: mv.from, to: mv.to, brush: 'green' }]);
            }
            fb.replaceChildren(h('p', { class: `feedback ${ok ? 'ok' : 'bad'}` }, ok ? 'Certo! ' : 'Não foi esse. ', q.explain), h('button', { type: 'button', class: 'btn', onclick: () => (i++, show()) }, i + 1 < m.quiz.length ? 'Próxima pergunta' : 'Ver resultado', icon('next', 18)));
            announce(`${ok ? 'Certo' : 'Errado'}. ${q.explain}`);
            (fb.querySelector('button.btn') as HTMLButtonElement | null)?.focus();
          },
        },
        q.type === 'position' ? sanToPt(opt) : opt,
      ),
    );
    append(box, [
      h('h2', { id: 'quiz-h' }, `Mini-quiz · ${i + 1} de ${m.quiz.length}`),
      h('p', { class: 'quiz-q' }, q.q),
      board ? h('div', { class: 'quiz-board' }, board.el) : null,
      h('div', { class: 'quiz-options', role: 'group', 'aria-label': 'Opções' }, ...buttons),
      fb,
    ]);
  }
  // O tabuleiro do quiz fica abaixo da dobra: só é montado quando o cartão se aproxima da tela
  // (deixa o carregamento da página mais leve).
  let io: IntersectionObserver | undefined;
  if (typeof IntersectionObserver === 'function') {
    box.append(h('h2', { id: 'quiz-h' }, 'Mini-quiz'), h('div', { class: 'skeleton-block skeleton-board quiz-board', 'aria-hidden': 'true' }));
    io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io?.disconnect();
        io = undefined;
        show();
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(box);
  } else show();
  return { el: box, destroy: () => (io?.disconnect(), board?.destroy()) };
}

export const masterView: View = (root, [slug]) => {
  const m = findMaster(slug);
  if (!m) {
    root.append(h('h1', {}, 'Mestre não encontrado'), h('a', { class: 'btn', href: '#/mestres' }, 'Voltar'));
    return;
  }
  const names = new Map(openingIndex().map((o) => [o.id, o.name]));
  const quiz = quizBlock(m);
  const embedded = new Set(m.games.map((g) => `${g.year}|${g.white.split(' ').pop()}|${g.black.split(' ').pop()}`));
  const collection = gamesOfMaster(m.slug, 8, m.name.split(' (')[0].split(' ').pop())
    .filter((g) => !embedded.has(`${g.year}|${g.white.split(' ').pop()}|${g.black.split(' ').pop()}`))
    .slice(0, Math.max(3, 5 - m.games.length));

  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: '#/mestres' }, icon('arrowLeft', 16), 'Grandes Mestres')),
    h(
      'header',
      { class: 'master-head' },
      avatar(m, true),
      h(
        'div',
        {},
        h('h1', {}, m.name),
        h('p', { class: 'muted' }, `${m.country} · ${lifespan(m)}`),
        h('p', { class: 'small' }, m.title),
        m.photo ? h('p', { class: 'muted small' }, `Foto: ${m.photo.credit} (${m.photo.license})`) : null,
      ),
    ),
    h(
      'div',
      { class: 'master-grid' },
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'about-h' },
        h('h2', { id: 'about-h' }, 'Resumo'),
        h('ul', { class: 'summary' }, ...m.summary.map((x) => h('li', {}, x))),
        h('p', {}, h('span', { class: 'muted small' }, 'Estilo: '), styleBadge(m.style)),
        h('ul', { class: 'tags', 'aria-label': 'Características' }, ...m.traits.map((x) => h('li', { class: 'tag' }, x))),
      ),
      h(
        'section',
        { class: 'card golden-card', 'aria-labelledby': 'lesson-h' },
        h('p', { class: 'eyebrow' }, icon('trophy', 18), 'Lição do mestre'),
        h('h2', { id: 'lesson-h' }, m.lesson.title),
        h('p', {}, m.lesson.text),
        h(
          'div',
          { class: 'actions' },
          h('a', { class: 'btn', href: `#/taticas/mix/${m.themes.join(',')}?mestre=${encodeURIComponent(m.name)}` }, icon('target', 18), `Treinar no estilo de ${m.name.split(' (')[0].split(' ').slice(-1)[0]}`),
        ),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'ops-h' },
        h('h2', { id: 'ops-h' }, m.openingsNote === 'favoritas' ? 'Aberturas favoritas' : 'Aberturas para treinar neste estilo'),
        h(
          'ul',
          { class: 'plain' },
          ...m.openings.map((o) =>
            h('li', {}, h('a', { href: `#/aberturas/${o.id}/aprender`, class: 'op-link' }, icon('openings', 18), names.get(o.id) ?? o.id), ' ', h('span', { class: 'tag' }, o.side === 'white' ? 'brancas' : 'pretas')),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'games-h' },
        h('h2', { id: 'games-h' }, m.games.length ? 'Partidas famosas' : 'Partidas'),
        m.games.length
          ? h(
              'ul',
              { class: 'plain' },
              ...m.games.map((g) =>
                h(
                  'li',
                  { class: 'game-item' },
                  h('p', {}, h('strong', {}, `${g.white} x ${g.black}`), h('span', { class: 'muted' }, ` · ${g.event}, ${g.year} · ${g.result}`)),
                  h('p', { class: 'small' }, g.why),
                  h('a', { class: 'btn btn-ghost btn-sm', href: `#/mestres/${m.slug}/partida/${g.id}` }, icon('play', 16), 'Reproduzir'),
                ),
              ),
            )
          : null,
        ...(collection.length ? [] : m.famous.map((f) => h('p', { class: 'small muted' }, f))),
        collection.length
          ? h(
              'div',
              {},
              h('h3', { class: 'small-h' }, m.games.length ? 'Mais partidas comentadas' : 'Partidas comentadas'),
              h(
                'ul',
                { class: 'plain' },
                ...collection.map((g) =>
                  h(
                    'li',
                    { class: 'game-item' },
                    h('p', {}, h('a', { href: `#/partidas/${g.id}` }, `${g.white} x ${g.black}`), h('span', { class: 'muted' }, ` · ${g.year} · ${g.result}`)),
                    h('p', { class: 'small' }, g.why),
                  ),
                ),
              ),
              h('a', { class: 'btn btn-ghost btn-sm', href: `#/partidas?mestre=${m.slug}` }, icon('games', 16), 'Ver todas na coleção'),
            )
          : null,
      ),
      quiz.el,
    ),
    h('p', { class: 'muted small' }, 'Textos próprios do Sofía. Datas e títulos estão listados para conferência em docs/fontes.md.'),
  );
  return () => quiz.destroy();
};

// ——— Reproduzir partida ———

export const gameView: View = (root, [slug, gameId]) => {
  const m = findMaster(slug);
  const g = m?.games.find((x) => x.id === gameId);
  if (!m || !g) {
    root.append(h('h1', {}, 'Partida não encontrada'), h('a', { class: 'btn', href: '#/mestres' }, 'Voltar'));
    return;
  }
  const myColor = g.black.includes(m.name.split(' (')[0]) ? 'black' : 'white';
  const r = replay({ steps: playLine(g.pgn, g.id), orientation: myColor, label: `${g.white} x ${g.black}`, intro: g.why });
  root.append(
    h('p', { class: 'crumbs' }, h('a', { href: `#/mestres/${m.slug}` }, icon('arrowLeft', 16), m.name)),
    h('h1', {}, `${g.white} x ${g.black}`),
    h('p', { class: 'muted' }, `${g.event}, ${g.year} · ${g.result}`),
    r.el,
  );
  return r.destroy;
};

// ——— Descubra seu estilo ———

export const styleQuizView: View = (root) => {
  const questions = (styleQuiz as { questions: StyleQuestion[] }).questions;
  const answers: number[] = [];
  let i = 0;
  const box = h('div', { class: 'style-quiz' });

  function show(): void {
    box.replaceChildren();
    if (i >= questions.length) return result();
    const q = questions[i];
    const pct = Math.round((i / questions.length) * 100);
    const name = `q${i}`;
    const next = h('button', { type: 'submit', class: 'btn', disabled: answers[i] === undefined }, i + 1 < questions.length ? 'Próxima' : 'Ver meu estilo', icon('next', 18));
    append(box, [
      h('div', { class: 'progress-line' }, h('span', {}, `Pergunta ${i + 1} de ${questions.length}`)),
      h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Progresso do quiz', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('span', { style: `width:${pct}%` })),
      h(
        'form',
        {
          class: 'panel-card',
          onsubmit: (e: Event) => {
            e.preventDefault();
            if (answers[i] === undefined) return;
            i++;
            show();
            box.querySelector<HTMLElement>('legend')?.focus();
          },
        },
        h(
          'fieldset',
          { class: 'field' },
          h('legend', { tabindex: '-1', class: 'quiz-q' }, q.q),
          h(
            'div',
            { class: 'choice-list' },
            ...q.options.map((o, k) =>
              h(
                'label',
                { class: 'choice', for: `${name}-${k}` },
                h('input', {
                  type: 'radio',
                  name,
                  id: `${name}-${k}`,
                  checked: answers[i] === k,
                  onchange: () => {
                    answers[i] = k;
                    next.disabled = false;
                  },
                }),
                h('span', {}, o.text),
              ),
            ),
          ),
        ),
        h('div', { class: 'btn-row' }, i > 0 ? h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => (i--, show()) }, icon('prev', 18), 'Voltar') : null, next),
      ),
    ]);
  }

  function result(): void {
    const p = scoreAnswers(questions, answers);
    const style = styleOf(p);
    store.update((s) => (s.masters.style = style));
    const top = closestMasters(p, allMasters(), 3);
    const names = new Map(openingIndex().map((o) => [o.id, o.name]));
    const ops = [...new Map(top.flatMap((m) => m.openings).map((o) => [o.id, o])).values()].slice(0, 4);
    const themes = [...new Set(top.flatMap((m) => m.themes))].slice(0, 5);
    const tr = suggestTrail(style, store.state.settings.level);
    const trail = [tr.id, tr.name];
    const total = Object.values(p).reduce((a, b) => a + b, 0) || 1;
    append(box, [
      h(
        'section',
        { class: 'card hero-card', 'aria-labelledby': 'res-h' },
        h('p', { class: 'eyebrow' }, 'Seu estilo'),
        h('h2', { id: 'res-h', class: 'result-style' }, style),
        h('p', {}, STYLE_TEXT[style]),
        h(
          'dl',
          { class: 'profile-bars' },
          ...(
            [
              ['tatico', 'Tático'],
              ['posicional', 'Posicional'],
              ['dinamico', 'Dinâmico'],
              ['pratico', 'Prático'],
            ] as const
          ).map(([k, l]) => h('div', {}, h('dt', {}, l), h('dd', {}, h('span', { class: 'meter' }, h('span', { style: `width:${Math.round((p[k] / total) * 100)}%` })), `${Math.round((p[k] / total) * 100)}%`))),
        ),
      ),
      h('h2', {}, 'Mestres parecidos com você'),
      h(
        'ul',
        { class: 'grid', role: 'list' },
        ...top.map((m) =>
          h(
            'li',
            { class: 'card card-link' },
            h('div', { class: 'person' }, avatar(m), h('div', {}, h('h3', {}, h('a', { href: `#/mestres/${m.slug}`, class: 'stretched' }, m.name)), h('p', {}, styleBadge(m.style)))),
            h('p', { class: 'small' }, m.lesson.title),
          ),
        ),
      ),
      h(
        'div',
        { class: 'grid' },
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Aberturas recomendadas'),
          h('ul', { class: 'plain' }, ...ops.map((o) => h('li', {}, h('a', { href: `#/aberturas/${o.id}/aprender`, class: 'op-link' }, icon('openings', 18), names.get(o.id) ?? o.id), ' ', h('span', { class: 'tag' }, o.side === 'white' ? 'brancas' : 'pretas')))),
        ),
        h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Trilha de estudo'),
          h('p', {}, `Comece pela trilha "${trail[1]}" e treine os temas do seu estilo.`),
          h(
            'div',
            { class: 'actions btn-row' },
            h('a', { class: 'btn', href: `#/trilhas/${trail[0]}` }, icon('trail', 18), 'Abrir trilha'),
            h('a', { class: 'btn btn-ghost', href: `#/taticas/mix/${themes.join(',')}?mestre=${encodeURIComponent(top[0].name)}` }, icon('target', 18), 'Treinar no meu estilo'),
          ),
        ),
      ),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => ((i = 0), (answers.length = 0), show()) }, icon('retry', 18), 'Refazer o quiz'),
    ]);
    announce(`Seu estilo: ${style}. Mestre mais parecido: ${top[0].name}.`);
    box.querySelector<HTMLElement>('#res-h')?.setAttribute('tabindex', '-1');
    box.querySelector<HTMLElement>('#res-h')?.focus();
  }

  root.append(h('p', { class: 'crumbs' }, h('a', { href: '#/mestres' }, icon('arrowLeft', 16), 'Grandes Mestres')), h('h1', {}, 'Descubra seu estilo'), h('p', { class: 'lead' }, 'Não há resposta certa: escolha o que mais combina com você.'), box);
  show();
};
