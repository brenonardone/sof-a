import { t } from '../i18n';
import { h } from './dom';
import { icon } from './icons';
import { openDialog } from './dialog';
import { buildIndex, KIND_LABEL, search, type SearchEntry, type SearchIndex } from '../core/search';

let index: SearchIndex | undefined;

/** Monta o índice na primeira busca: os dados entram por import dinâmico, fora do carregamento inicial. */
async function loadIndex(): Promise<SearchIndex> {
  if (index) return index;
  const [{ openingIndex }, { allMasters }, { gameIndex }, { THEMES }, { allEndgames }, trails, glossary] = await Promise.all([
    import('../core/openings'),
    import('../core/masters'),
    import('../core/games'),
    import('../core/puzzles'),
    import('../core/endgames'),
    import('../../data/trails.json'),
    import('../../data/glossary.json'),
  ]);
  const side = (s: string) => (s === 'white' ? 'brancas' : 'pretas');
  const entries: SearchEntry[] = [];
  for (const o of openingIndex()) {
    entries.push({ kind: 'abertura', title: o.name, sub: [o.eco, side(o.side)].filter(Boolean).join(' · '), href: `#/aberturas/${o.id}/aprender`, extra: o.idea });
    for (const l of o.lines) entries.push({ kind: 'variante', title: l.name, sub: o.name, href: `#/aberturas/${o.id}/aprender?linha=${encodeURIComponent(l.name)}` });
  }
  for (const m of allMasters()) entries.push({ kind: 'mestre', title: m.name, sub: `${m.country} · ${m.style}`, href: `#/mestres/${m.slug}`, extra: m.traits.join(' ') });
  for (const g of gameIndex())
    entries.push({ kind: 'partida', title: `${g.white} x ${g.black}`, sub: `${g.year} · ${g.event}`, href: `#/partidas/${g.id}`, extra: [g.opening.family, g.opening.name, g.why].filter(Boolean).join(' ') });
  for (const th of THEMES) entries.push({ kind: 'tema', title: t(`theme.${th}`), sub: 'Mini-aula e puzzles', href: `#/taticas/${th}/aula` });
  for (const e of allEndgames()) entries.push({ kind: 'final', title: e.name, sub: 'Finais essenciais', href: `#/finais/${e.id}`, extra: e.idea });
  for (const tr of (trails.default as { trails: { id: string; name: string; description: string }[] }).trails)
    entries.push({ kind: 'trilha', title: tr.name, sub: 'Trilha guiada', href: `#/trilhas/${tr.id}`, extra: tr.description });
  for (const g of glossary.default as { term: string; def: string }[]) entries.push({ kind: 'termo', title: g.term, sub: g.def, href: '' });
  index = buildIndex(entries);
  return index;
}

/** Diálogo de busca global (atalho "/"). */
export async function openSearch(): Promise<void> {
  const input = h('input', { type: 'search', id: 'global-q', autocomplete: 'off', placeholder: 'Ex.: Najdorf, Tal, garfo, zugzwang', 'aria-describedby': 'global-status' });
  const status = h('p', { id: 'global-status', role: 'status', class: 'muted small' }, 'Carregando…');
  const list = h('ul', { class: 'search-results', 'aria-label': 'Resultados' });
  let idx: SearchIndex | undefined;

  const pick = (e: SearchEntry) => {
    dlg.close();
    if (e.href) location.hash = e.href.slice(1);
    else void import('./glossary').then((m) => m.openGlossary(e.title));
  };
  const render = () => {
    if (!idx) return;
    const found = search(idx, input.value, 30);
    list.replaceChildren(
      ...found.map((e) =>
        h(
          'li',
          {},
          h(
            'a',
            {
              href: e.href || '#',
              class: 'search-hit',
              onclick: (ev: Event) => {
                ev.preventDefault();
                pick(e);
              },
            },
            h('span', { class: 'tag' }, KIND_LABEL[e.kind]),
            h('span', { class: 'hit-text' }, h('strong', {}, e.title), e.sub ? h('span', { class: 'muted small' }, e.sub) : null),
          ),
        ),
      ),
    );
    const q = input.value.trim();
    status.textContent = q.length < 2 ? 'Digite pelo menos 2 letras.' : found.length ? `${found.length}${found.length === 30 ? '+' : ''} resultado(s).` : 'Nada encontrado. Tente outra palavra.';
  };
  const links = () => [...list.querySelectorAll<HTMLAnchorElement>('a')];
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      links()[0]?.click();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      links()[0]?.focus();
    }
  });
  list.addEventListener('keydown', (e) => {
    const all = links();
    const i = all.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' && i < all.length - 1) {
      e.preventDefault();
      all[i + 1].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      (i > 0 ? all[i - 1] : input).focus();
    }
  });

  const dlg = openDialog(
    t('search.title'),
    h('div', { class: 'global-search' }, h('label', { for: 'global-q', class: 'sr-only' }, t('search.label')), h('div', { class: 'search' }, icon('search', 18), input), status, list),
  );
  input.focus();
  try {
    idx = await loadIndex();
    render();
  } catch {
    status.textContent = 'Não foi possível carregar a busca. Verifique a conexão e tente de novo.';
  }
}
